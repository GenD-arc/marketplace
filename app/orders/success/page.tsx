import type { Metadata } from "next";
import Link from "next/link";
import { CircleCheck, Loader } from "lucide-react";
import { adminClient } from "@/lib/supabase-admin";
import { recordOrder, stripe } from "@/lib/stripe";
import { formatPrice, UUID_RE } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/notice";
import { OrderRefresher } from "@/components/order-refresher";
import { ListingImage } from "@/components/listing-card";

export const metadata: Metadata = { title: "Order confirmation" };
export const dynamic = "force-dynamic";

type SearchParams = Promise<{ session_id?: string; listing?: string }>;

const money = (cents: number) => formatPrice(cents / 100);

export default async function SuccessPage({ searchParams }: { searchParams: SearchParams }) {
  const { session_id = "", listing: listingId = "" } = await searchParams;
  const s = stripe();
  const db = adminClient();

  const fail = (msg: string) => (
    <main className="mx-auto max-w-lg px-4 py-10">
      <Notice title="We couldn’t load this order">{msg}</Notice>
    </main>
  );

  if (!s || !db) return fail("Payments aren’t set up on this site yet.");
  if (!/^cs_\w+$/.test(session_id) || !UUID_RE.test(listingId)) return fail("This confirmation link isn’t valid.");

  const { data: listing } = await db
    .from("listings")
    .select("id, title, price, image_url, category, seller_email, status")
    .eq("id", listingId)
    .maybeSingle();
  if (!listing) return fail("The listing for this order wasn’t found.");
  const { data: seller } = await db
    .from("stripe_accounts")
    .select("account_id")
    .eq("email", String(listing.seller_email).toLowerCase())
    .maybeSingle();
  if (!seller) return fail("The seller’s Stripe account wasn’t found.");

  let session;
  try {
    session = await s.checkout.sessions.retrieve(session_id, {}, { stripeAccount: seller.account_id });
  } catch {
    return fail("Stripe couldn’t find this payment.");
  }
  if (session.metadata?.listing_id !== listing.id) return fail("This payment doesn’t match the listing.");
  if (session.payment_status !== "paid") return fail("This payment hasn’t gone through. You weren’t charged.");

  // The webhook normally writes the order. As a backup (the shared sandbox
  // may have no free webhook slots), confirm it here from the payment we
  // just verified with Stripe. Both paths are idempotent on the session ID.
  const findOrder = async () =>
    (
      await db
        .from("orders")
        .select("id, amount_total, application_fee_amount, created_at")
        .eq("stripe_session_id", session.id)
        .maybeSingle()
    ).data;
  let order = await findOrder();
  if (!order) {
    try {
      if (await recordOrder(db, session, seller.account_id)) order = await findOrder();
    } catch (err) {
      console.error("Backup order confirmation failed:", err);
    }
  }

  const total = session.amount_total ?? 0;
  const fee = Number(session.metadata?.application_fee_amount ?? 0);

  return (
    <main className="mx-auto max-w-lg px-4 py-8">
      {!order ? <OrderRefresher /> : null}
      <div className="rounded-lg bg-surface p-6 shadow-fb">
        <div className="text-center">
          {order ? (
            <CircleCheck className="mx-auto size-12 text-success" aria-hidden />
          ) : (
            <Loader className="mx-auto size-12 animate-spin text-ink-2 motion-reduce:animate-none" aria-hidden />
          )}
          <h1 className="mt-2 text-[24px] font-bold">{order ? "Payment successful" : "Payment received"}</h1>
          <p className="mt-1 text-ink-2" aria-live="polite">
            {order
              ? "Your order is confirmed and the item is marked as sold."
              : "Confirming your order with Stripe. This usually takes a few seconds."}
          </p>
        </div>

        <div className="mt-5 flex gap-3 rounded-lg border border-divider p-3">
          <div className="size-16 shrink-0 overflow-hidden rounded-md bg-media">
            <ListingImage listing={listing} className="size-full object-cover" />
          </div>
          <div className="min-w-0">
            <p className="truncate font-semibold">{listing.title}</p>
            <p className="text-ink-2">{listing.category}</p>
          </div>
        </div>

        <dl className="mt-4 grid grid-cols-[1fr_auto] gap-y-1.5 text-[15px]">
          <dt className="text-ink-2">Total paid</dt>
          <dd className="font-semibold">{money(total)}</dd>
          <dt className="text-ink-2">Seller receives</dt>
          <dd>{money(total - fee)}</dd>
          <dt className="text-ink-2">Marketplace fee</dt>
          <dd>{money(fee)}</dd>
          {session.customer_details?.email ? (
            <>
              <dt className="text-ink-2">Receipt sent to</dt>
              <dd className="truncate">{session.customer_details.email}</dd>
            </>
          ) : null}
          {order ? (
            <>
              <dt className="text-ink-2">Order number</dt>
              <dd className="font-mono text-[13px]">{order.id.slice(0, 8).toUpperCase()}</dd>
            </>
          ) : null}
        </dl>

        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Button asChild variant="secondary"><Link href={`/listing/${listing.id}`}>View listing</Link></Button>
          <Button asChild><Link href="/">Keep browsing</Link></Button>
        </div>
      </div>
      {!order ? (
        <p className="mt-3 text-center text-[13px] text-ink-2">
          Still waiting after a minute? The site’s Stripe webhook may not be set up yet.
        </p>
      ) : null}
    </main>
  );
}
