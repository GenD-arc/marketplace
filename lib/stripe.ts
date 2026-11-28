// Server-only Stripe helpers. Never import from a client component.
import Stripe from "stripe";
import type { SupabaseClient } from "@supabase/supabase-js";

export const PLATFORM_FEE_PERCENT = Number(process.env.PLATFORM_FEE_PERCENT ?? 10);
export const MIN_CHARGE_CENTS = 50; // Stripe's minimum for USD

let client: Stripe | null = null;
export function stripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  client ??= new Stripe(key);
  return client;
}

export const toCents = (price: number) => Math.round(Number(price) * 100);
export const platformFee = (cents: number) => Math.round((cents * PLATFORM_FEE_PERCENT) / 100);

export type StripeAccountRow = {
  email: string;
  account_id: string;
  charges_enabled: boolean;
  details_submitted: boolean;
};

// Save Stripe's latest view of a connected account (only accounts we created).
export async function syncAccount(db: SupabaseClient, account: Stripe.Account) {
  const { data } = await db
    .from("stripe_accounts")
    .update({
      charges_enabled: Boolean(account.charges_enabled),
      details_submitted: Boolean(account.details_submitted),
      updated_at: new Date().toISOString(),
    })
    .eq("account_id", account.id)
    .select("email, account_id, charges_enabled, details_submitted")
    .maybeSingle();
  return data as StripeAccountRow | null;
}

// The seller's Stripe account, if they've finished onboarding.
export async function payableAccountFor(db: SupabaseClient, sellerEmail: string) {
  const { data } = await db
    .from("stripe_accounts")
    .select("email, account_id, charges_enabled, details_submitted")
    .eq("email", sellerEmail.toLowerCase())
    .maybeSingle();
  const row = data as StripeAccountRow | null;
  return row?.charges_enabled ? row : null;
}

// Create a connected account. Express gives the quickest test onboarding;
// Standard is the fallback if the platform isn't set up for Express.
export async function createConnectedAccount(s: Stripe, email: string) {
  const metadata = { marketplace_email: email };
  try {
    return await s.accounts.create({
      type: "express",
      email,
      metadata,
      capabilities: { card_payments: { requested: true }, transfers: { requested: true } },
      business_type: "individual",
    });
  } catch (err) {
    console.warn("Express account creation failed, trying Standard:", err);
    return await s.accounts.create({ type: "standard", email, metadata });
  }
}

export async function onboardingLink(s: Stripe, accountId: string, origin: string) {
  const link = await s.accountLinks.create({
    account: accountId,
    type: "account_onboarding",
    refresh_url: `${origin}/api/stripe/connect/refresh?account=${accountId}`,
    return_url: `${origin}/connect/return?account=${accountId}`,
  });
  return link.url;
}

// Record a paid Checkout Session as an order and mark the listing Sold.
// Returns false for sessions that don't belong to this marketplace.
export async function recordOrder(db: SupabaseClient, session: Stripe.Checkout.Session, accountId: string) {
  const listingId = session.metadata?.listing_id;
  if (!listingId || session.payment_status !== "paid") return false;

  const { data: listing } = await db.from("listings").select("id, seller_email").eq("id", listingId).maybeSingle();
  if (!listing) return false;
  const seller = await payableAccountFor(db, listing.seller_email);
  if (!seller || seller.account_id !== accountId) return false;

  const fee = Number(session.metadata?.application_fee_amount ?? 0);
  const { error: orderError } = await db.from("orders").upsert(
    {
      listing_id: listingId,
      stripe_session_id: session.id,
      stripe_payment_intent_id: typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id ?? null,
      stripe_account_id: accountId,
      amount_total: session.amount_total ?? 0,
      application_fee_amount: fee,
      currency: session.currency ?? "usd",
      buyer_email: session.customer_details?.email ?? null,
      status: "paid",
    },
    { onConflict: "stripe_session_id", ignoreDuplicates: true }
  );
  if (orderError) throw orderError;

  const { error: listingError } = await db
    .from("listings")
    .update({ status: "sold", sold_at: new Date().toISOString() })
    .eq("id", listingId)
    .neq("status", "sold");
  if (listingError) throw listingError;
  return true;
}

export function webhookUrl(fallbackOrigin: string) {
  const prod = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return `${prod ? `https://${prod}` : fallbackOrigin}/api/stripe/webhook`;
}
