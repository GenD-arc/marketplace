import { NextResponse, type NextRequest } from "next/server";
import { adminClient } from "@/lib/supabase-admin";
import { MIN_CHARGE_CENTS, payableAccountFor, platformFee, stripe, toCents } from "@/lib/stripe";
import { UUID_RE } from "@/lib/format";

export const runtime = "nodejs";

// "Buy Now": open Stripe Checkout as a direct charge on the seller's
// connected account, keeping the platform fee as an application fee.
export async function POST(req: NextRequest) {
  const origin = req.nextUrl.origin;
  const form = await req.formData();
  const listingId = String(form.get("listingId") ?? "");
  if (!UUID_RE.test(listingId)) return NextResponse.redirect(`${origin}/`, 303);
  const back = (error: string) => NextResponse.redirect(`${origin}/listing/${listingId}?error=${error}`, 303);

  const s = stripe();
  const db = adminClient();
  if (!s || !db) return back("config");

  const { data: listing } = await db
    .from("listings")
    .select("id, title, description, price, image_url, seller_email, status")
    .eq("id", listingId)
    .maybeSingle();
  if (!listing) return NextResponse.redirect(`${origin}/`, 303);
  if (listing.status === "sold") return back("sold");

  const seller = await payableAccountFor(db, listing.seller_email);
  if (!seller) return back("not-payable");

  const amount = toCents(listing.price);
  if (amount < MIN_CHARGE_CENTS) return back("not-payable");
  const fee = platformFee(amount);

  try {
    const session = await s.checkout.sessions.create(
      {
        mode: "payment",
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: "usd",
              unit_amount: amount,
              product_data: {
                name: listing.title,
                ...(listing.description ? { description: String(listing.description).slice(0, 500) } : {}),
                ...(listing.image_url ? { images: [listing.image_url] } : {}),
              },
            },
          },
        ],
        payment_intent_data: {
          application_fee_amount: fee,
          metadata: { listing_id: listing.id },
        },
        metadata: { listing_id: listing.id, application_fee_amount: String(fee) },
        success_url: `${origin}/orders/success?session_id={CHECKOUT_SESSION_ID}&listing=${listing.id}`,
        cancel_url: `${origin}/listing/${listing.id}?canceled=1`,
      },
      { stripeAccount: seller.account_id }
    );
    return NextResponse.redirect(session.url!, 303);
  } catch (err) {
    console.error("Creating Checkout failed:", err);
    return back("stripe");
  }
}
