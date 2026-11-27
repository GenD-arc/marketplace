import { NextResponse, type NextRequest } from "next/server";
import { supabase } from "@/lib/supabase";
import { adminClient } from "@/lib/supabase-admin";
import { emailConfigured, emailSeller } from "@/lib/email";
import { EMAIL_RE, formatPrice, UUID_RE } from "@/lib/format";

export const runtime = "nodejs";

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function POST(req: NextRequest) {
  let body: { listingId?: unknown; buyerEmail?: unknown; message?: unknown };
  try {
    body = await req.json();
  } catch {
    return fail("The request wasn’t valid. Refresh the page and try again.", 400);
  }

  const listingId = typeof body.listingId === "string" ? body.listingId : "";
  const buyerEmail = typeof body.buyerEmail === "string" ? body.buyerEmail.trim().toLowerCase() : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";

  if (!UUID_RE.test(listingId)) return fail("This listing link isn’t valid.", 400);
  if (!EMAIL_RE.test(buyerEmail) || buyerEmail.length > 255) return fail("Enter a valid email, like name@example.com.", 400);
  if (!message || message.length > 1000) return fail("Write a message of up to 1,000 characters.", 400);
  if (!supabase) return fail("Marketplace isn’t connected to Supabase yet.", 500);

  // 1) Save the message. The database fills in the seller's email itself.
  const { error } = await supabase
    .from("messages")
    .insert({ listing_id: listingId, buyer_email: buyerEmail, message });
  if (error) {
    if (/listing not found/i.test(error.message)) return fail("This listing isn’t available anymore.", 404);
    console.error("messages insert failed:", error);
    return fail(`Your message couldn’t be saved. Supabase said: ${error.message}`, 500);
  }

  // 2) Bonus: email the seller. Saving already succeeded, so failures here are only logged.
  let emailed = false;
  const admin = adminClient();
  if (admin && emailConfigured()) {
    try {
      const { data: listing, error: lookupError } = await admin
        .from("listings")
        .select("title, price, seller_email")
        .eq("id", listingId)
        .single();
      if (lookupError) throw lookupError;
      await emailSeller({
        to: listing.seller_email,
        buyerEmail,
        message,
        listingTitle: listing.title,
        listingPrice: formatPrice(listing.price),
        listingUrl: `${req.nextUrl.origin}/listing/${listingId}`,
      });
      emailed = true;
    } catch (err) {
      console.error("Seller email failed:", err);
    }
  }

  return NextResponse.json({ ok: true, emailed });
}
