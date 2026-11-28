import { NextResponse, type NextRequest } from "next/server";
import { adminClient } from "@/lib/supabase-admin";
import { createConnectedAccount, onboardingLink, stripe, syncAccount } from "@/lib/stripe";
import { EMAIL_RE } from "@/lib/format";

export const runtime = "nodejs";

// "Connect with Stripe": find or create the seller's connected account,
// then send them to Stripe's hosted onboarding.
export async function POST(req: NextRequest) {
  const origin = req.nextUrl.origin;
  const form = await req.formData();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const back = (error: string) =>
    NextResponse.redirect(`${origin}/connect?error=${error}&email=${encodeURIComponent(email)}`, 303);

  if (!EMAIL_RE.test(email) || email.length > 255) return back("email");
  const s = stripe();
  const db = adminClient();
  if (!s || !db) return back("config");

  try {
    const { data: existing } = await db.from("stripe_accounts").select("account_id").eq("email", email).maybeSingle();
    let accountId = existing?.account_id as string | undefined;

    if (accountId) {
      const account = await s.accounts.retrieve(accountId);
      const row = await syncAccount(db, account);
      if (row?.charges_enabled) return NextResponse.redirect(`${origin}/connect/return?account=${accountId}`, 303);
    } else {
      const account = await createConnectedAccount(s, email);
      accountId = account.id;
      const { error } = await db.from("stripe_accounts").insert({ email, account_id: accountId });
      if (error) throw error;
    }

    return NextResponse.redirect(await onboardingLink(s, accountId, origin), 303);
  } catch (err) {
    console.error("Connect with Stripe failed:", err);
    return back("stripe");
  }
}
