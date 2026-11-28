import { cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { X } from "lucide-react";
import { supabase, SUPABASE_SETUP_MESSAGE } from "@/lib/supabase";
import { LISTING_COLUMNS, type Listing } from "@/lib/types";
import { categoryHref, categoryIcon } from "@/lib/categories";
import { formatPrice, timeAgo, UUID_RE } from "@/lib/format";
import { ListingImage } from "@/components/listing-card";
import { MessageSellerForm } from "@/components/message-seller-form";
import { BuyBox, SoldBadge } from "@/components/buy-box";
import { adminClient } from "@/lib/supabase-admin";
import { payableAccountFor } from "@/lib/stripe";
import { Notice } from "@/components/notice";

export const dynamic = "force-dynamic";

type Params = Promise<{ id: string }>;
type SearchParams = Promise<{ created?: string; canceled?: string; error?: string }>;

const CHECKOUT_ERRORS: Record<string, string> = {
  sold: "Sorry, this item was just sold.",
  "not-payable": "This seller hasn’t finished setting up Stripe yet.",
  config: "Payments aren’t set up on this site yet.",
  stripe: "Stripe couldn’t start checkout. Try again in a moment.",
};

// Whether the seller has finished Stripe onboarding (checked server-side,
// so the seller's email never reaches the browser).
async function sellerCanBePaid(listingId: string) {
  const db = adminClient();
  if (!db || !process.env.STRIPE_SECRET_KEY) return false;
  const { data } = await db.from("listings").select("seller_email").eq("id", listingId).maybeSingle();
  return data ? Boolean(await payableAccountFor(db, data.seller_email)) : false;
}

const getListing = cache(async (id: string) => {
  if (!supabase || !UUID_RE.test(id)) return { listing: null, error: null };
  const { data, error } = await supabase.from("listings").select(LISTING_COLUMNS).eq("id", id).maybeSingle();
  return { listing: (data as Listing | null) ?? null, error: error?.message ?? null };
});

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { listing } = await getListing((await params).id);
  return listing
    ? { title: listing.title, description: `${formatPrice(listing.price)} · ${listing.location ?? ""}` }
    : { title: "Listing not found" };
}

export default async function ListingPage({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const { id } = await params;
  const { created, canceled, error: checkoutError } = await searchParams;

  if (!supabase) {
    return (
      <div className="mx-auto max-w-xl p-4">
        <Notice title="Marketplace isn’t connected to Supabase yet">{SUPABASE_SETUP_MESSAGE}</Notice>
      </div>
    );
  }

  const { listing, error } = await getListing(id);
  if (error) {
    return (
      <div className="mx-auto max-w-xl p-4">
        <Notice title="This listing couldn’t be loaded">Refresh the page to try again. Details: {error}</Notice>
      </div>
    );
  }
  if (!listing) notFound();

  const Icon = categoryIcon(listing.category);
  const sold = listing.status === "sold";
  const payable = !sold && (await sellerCanBePaid(listing.id));

  return (
    <div className="lg:flex lg:h-[calc(100vh-3.5rem)]">
      {/* Photo stage */}
      <div className="relative flex aspect-square max-h-[70vh] w-full items-center justify-center overflow-hidden bg-black lg:aspect-auto lg:max-h-none lg:flex-1">
        {listing.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={listing.image_url}
            alt=""
            aria-hidden
            className="absolute inset-0 size-full scale-110 object-cover opacity-50 blur-2xl"
          />
        ) : null}
        <ListingImage listing={listing} className="relative size-full object-contain text-white/70" />
        <Link
          href="/"
          aria-label="Back to Marketplace"
          className="absolute left-3 top-3 grid size-10 place-items-center rounded-full bg-black/50 text-white hover:bg-black/70"
        >
          <X className="size-5" aria-hidden />
        </Link>
      </div>

      {/* Details */}
      <aside className="bg-surface lg:w-[380px] lg:shrink-0 lg:overflow-y-auto lg:shadow-fb">
        <div className="space-y-4 p-4">
          {created ? (
            <Notice tone="success" title="Your listing is published">
              It’s now on <Link href="/" className="font-semibold text-fb-link hover:underline">Marketplace</Link> for
              everyone to see.{" "}
              {payable ? null : (
                <>
                  To let buyers pay you online,{" "}
                  <Link href="/connect" className="font-semibold text-fb-link hover:underline">connect with Stripe</Link>.
                </>
              )}
            </Notice>
          ) : null}
          {canceled ? <Notice title="Checkout canceled">You weren’t charged.</Notice> : null}
          {checkoutError ? (
            <Notice title="Checkout didn’t start">{CHECKOUT_ERRORS[checkoutError] ?? CHECKOUT_ERRORS.stripe}</Notice>
          ) : null}

          <div>
            {sold ? <SoldBadge className="mb-1.5" /> : null}
            <h1 className="text-[24px] font-bold leading-tight break-words">{listing.title}</h1>
            <p className={`mt-1 text-[17px] ${sold ? "text-ink-2 line-through" : ""}`}>{formatPrice(listing.price)}</p>
            <p className="mt-1 text-[13px] text-ink-2">
              Listed{" "}
              <time dateTime={listing.created_at} title={new Date(listing.created_at).toLocaleString("en-US")}>
                {timeAgo(listing.created_at)}
              </time>
              {listing.location ? ` in ${listing.location}` : ""}
            </p>
          </div>

          <BuyBox listingId={listing.id} price={listing.price} sold={sold} payable={payable} />

          <hr className="border-divider" />

          <section aria-labelledby="details">
            <h2 id="details" className="text-[17px] font-semibold">
              Details
            </h2>
            <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-[15px]">
              <dt className="text-ink-2">Category</dt>
              <dd>
                <Link href={categoryHref(listing.category)} className="inline-flex items-center gap-1.5 font-medium text-fb-link hover:underline">
                  <Icon className="size-4" aria-hidden />
                  {listing.category}
                </Link>
              </dd>
              <dt className="text-ink-2">Location</dt>
              <dd>{listing.location ?? "Not given"}</dd>
            </dl>
            {listing.description ? (
              <p className="mt-3 whitespace-pre-wrap break-words">{listing.description}</p>
            ) : (
              <p className="mt-3 text-ink-2">The seller didn’t add a description.</p>
            )}
          </section>

          <hr className="border-divider" />

          <MessageSellerForm listingId={listing.id} />
        </div>
      </aside>
    </div>
  );
}
