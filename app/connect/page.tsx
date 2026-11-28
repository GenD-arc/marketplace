import type { Metadata } from "next";
import Link from "next/link";
import { BadgeDollarSign, ShieldCheck, Zap } from "lucide-react";
import { Field } from "@/components/field";
import { Input } from "@/components/ui/input";
import { Notice } from "@/components/notice";
import { StripeButton } from "@/components/stripe-button";
import { PLATFORM_FEE_PERCENT } from "@/lib/stripe";

export const metadata: Metadata = { title: "Connect with Stripe" };

const ERRORS: Record<string, string> = {
  email: "Enter a valid email, like name@example.com.",
  config: "Payments aren’t set up on this site yet. STRIPE_SECRET_KEY or SUPABASE_SECRET_KEY is missing in Vercel.",
  stripe: "Stripe couldn’t start onboarding. Try again in a moment.",
};

type SearchParams = Promise<{ error?: string; email?: string }>;

export default async function ConnectPage({ searchParams }: { searchParams: SearchParams }) {
  const { error, email } = await searchParams;

  return (
    <main className="mx-auto max-w-lg px-4 py-6">
      <div className="rounded-lg bg-surface p-5 shadow-fb">
        <h1 className="text-[24px] font-bold">Get paid with Stripe</h1>
        <p className="mt-1 text-ink-2">
          Connect a Stripe account to turn on <b className="text-ink">Buy Now</b> for your listings. Buyers pay by card
          and the money goes to you.
        </p>

        <ul className="my-4 space-y-2 text-[15px]">
          <li className="flex gap-2.5">
            <Zap className="mt-0.5 size-5 shrink-0 text-fb-link" aria-hidden />
            Every listing you post with this email gets a Buy Now button.
          </li>
          <li className="flex gap-2.5">
            <BadgeDollarSign className="mt-0.5 size-5 shrink-0 text-fb-link" aria-hidden />
            You keep {100 - PLATFORM_FEE_PERCENT}% of each sale. Marketplace keeps a {PLATFORM_FEE_PERCENT}% fee.
          </li>
          <li className="flex gap-2.5">
            <ShieldCheck className="mt-0.5 size-5 shrink-0 text-fb-link" aria-hidden />
            Stripe handles your personal and bank details. We only store your email and Stripe account ID.
          </li>
        </ul>

        {error ? <Notice title="Couldn’t connect to Stripe" className="mb-3">{ERRORS[error] ?? ERRORS.stripe}</Notice> : null}

        <form action="/api/stripe/connect" method="post" className="space-y-3">
          <Field label="The email on your listings" htmlFor="email">
            <Input id="email" name="email" type="email" autoComplete="email" required defaultValue={email ?? ""} />
          </Field>
          <StripeButton type="submit">Connect with Stripe</StripeButton>
        </form>
      </div>

      <details className="mt-4 rounded-lg bg-surface p-4 shadow-fb">
        <summary className="cursor-pointer font-semibold">Test mode: what to enter on Stripe</summary>
        <p className="mt-2 text-[15px] text-ink-2">No real money moves. Stripe accepts these test values:</p>
        <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[15px]">
          <dt className="text-ink-2">Phone</dt><dd>000 000 0000, then code 000000</dd>
          <dt className="text-ink-2">Date of birth</dt><dd>01/01/1901</dd>
          <dt className="text-ink-2">SSN (last 4)</dt><dd>0000</dd>
          <dt className="text-ink-2">Address</dt><dd>address_full_match (line 1), any US city and ZIP</dd>
          <dt className="text-ink-2">Bank routing</dt><dd>110000000</dd>
          <dt className="text-ink-2">Bank account</dt><dd>000123456789</dd>
        </dl>
        <p className="mt-2 text-[13px] text-ink-2">If Stripe shows a “Use test data” or “Skip” option, you can use that instead.</p>
      </details>

      <p className="mt-4 text-center text-[13px] text-ink-2">
        <Link href="/" className="text-fb-link hover:underline">Back to Marketplace</Link>
      </p>
    </main>
  );
}
