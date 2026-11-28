import { NextResponse, type NextRequest } from "next/server";
import { adminClient } from "@/lib/supabase-admin";
import { onboardingLink, stripe } from "@/lib/stripe";

export const runtime = "nodejs";

// Stripe sends sellers here when an onboarding link expires: make a fresh one.
export async function GET(req: NextRequest) {
  const origin = req.nextUrl.origin;
  const accountId = req.nextUrl.searchParams.get("account") ?? "";
  const s = stripe();
  const db = adminClient();
  if (!s || !db || !/^acct_\w+$/.test(accountId)) return NextResponse.redirect(`${origin}/connect`, 303);

  const { data } = await db.from("stripe_accounts").select("account_id").eq("account_id", accountId).maybeSingle();
  if (!data) return NextResponse.redirect(`${origin}/connect`, 303);
  try {
    return NextResponse.redirect(await onboardingLink(s, accountId, origin), 303);
  } catch (err) {
    console.error("Refreshing onboarding link failed:", err);
    return NextResponse.redirect(`${origin}/connect?error=stripe`, 303);
  }
}
