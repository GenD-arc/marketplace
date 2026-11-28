import type { Metadata } from "next";
import Link from "next/link";
import { CircleCheck, Clock } from "lucide-react";
import { adminClient } from "@/lib/supabase-admin";
import { stripe, syncAccount } from "@/lib/stripe";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/notice";

export const metadata: Metadata = { title: "Stripe onboarding" };
export const dynamic = "force-dynamic";

type SearchParams = Promise<{ account?: string }>;

// Stripe sends sellers back here after onboarding. Check their account
// right away (the account.updated webhook keeps it in sync later too).
export default async function ConnectReturnPage({ searchParams }: { searchParams: SearchParams }) {
  const { account = "" } = await searchParams;
  const s = stripe();
  const db = adminClient();

  let ready = false;
  let known = false;
  let failed = false;
  if (s && db && /^acct_\w+$/.test(account)) {
    try {
      const { data } = await db.from("stripe_accounts").select("account_id").eq("account_id", account).maybeSingle();
      known = Boolean(data);
      if (known) {
        const row = await syncAccount(db, await s.accounts.retrieve(account));
        ready = Boolean(row?.charges_enabled);
      }
    } catch (err) {
      console.error("Checking account failed:", err);
      failed = true;
    }
  }

  return (
    <main className="mx-auto max-w-lg px-4 py-10">
      {!known || failed ? (
        <Notice title="We couldn’t check your Stripe account">
          {failed ? "Stripe didn’t respond. Refresh this page to try again." : "This link isn’t valid."}{" "}
          <Link href="/connect" className="font-semibold text-fb-link hover:underline">Back to Connect with Stripe</Link>
        </Notice>
      ) : ready ? (
        <div className="rounded-lg bg-surface p-6 text-center shadow-fb">
          <CircleCheck className="mx-auto size-12 text-success" aria-hidden />
          <h1 className="mt-2 text-[24px] font-bold">You’re ready to get paid</h1>
          <p className="mt-1 text-ink-2">Your listings now show a Buy Now button. Payments go to your Stripe account.</p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Button asChild variant="secondary"><Link href="/">Browse Marketplace</Link></Button>
            <Button asChild><Link href="/create">Create new listing</Link></Button>
          </div>
        </div>
      ) : (
        <div className="rounded-lg bg-surface p-6 text-center shadow-fb">
          <Clock className="mx-auto size-12 text-ink-2" aria-hidden />
          <h1 className="mt-2 text-[24px] font-bold">Onboarding isn’t finished yet</h1>
          <p className="mt-1 text-ink-2">
            Stripe still needs a few details before you can accept payments. If you just finished, Stripe may need a
            moment: refresh this page.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Button asChild variant="secondary"><Link href={`/connect/return?account=${account}`}>Refresh</Link></Button>
            <Button asChild><a href={`/api/stripe/connect/refresh?account=${account}`}>Continue onboarding</a></Button>
          </div>
        </div>
      )}
    </main>
  );
}
