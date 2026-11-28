import type { Metadata } from "next";
import { SetupForm } from "./setup-form";

export const metadata: Metadata = { title: "Webhook setup", robots: { index: false } };
export const dynamic = "force-dynamic";

export default function WebhookSetupPage() {
  const configured = Boolean(process.env.STRIPE_WEBHOOK_SECRET);
  return (
    <main className="mx-auto max-w-lg px-4 py-6">
      <div className="space-y-3 rounded-lg bg-surface p-5 shadow-fb">
        <h1 className="text-[24px] font-bold">Stripe webhook setup</h1>
        <p className="text-ink-2">
          One-time setup: registers <code>/api/stripe/webhook</code> on this site’s production URL with Stripe, like{" "}
          <code>scripts/create-webhook.mjs</code> does.
        </p>
        <p className="text-[15px]">
          Status:{" "}
          <b className={configured ? "text-success" : "text-error"}>
            {configured ? "STRIPE_WEBHOOK_SECRET is set" : "STRIPE_WEBHOOK_SECRET is not set yet"}
          </b>
        </p>
        <SetupForm />
      </div>
    </main>
  );
}
