"use client";

import { useActionState, useState } from "react";
import { Copy, Check } from "lucide-react";
import { registerWebhook, type SetupState } from "./actions";
import { Field } from "@/components/field";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/notice";

export function SetupForm() {
  const [state, action, pending] = useActionState<SetupState, FormData>(registerWebhook, { status: "idle" });
  const [copied, setCopied] = useState(false);

  if (state.status === "created") {
    return (
      <div className="space-y-3">
        <Notice tone="success" title="Webhook registered">
          Stripe will send events to <span className="break-all font-medium text-ink">{state.url}</span>
        </Notice>
        <p className="font-semibold">Your signing secret (shown only once):</p>
        <div className="flex gap-2">
          <input
            readOnly
            value={state.secret}
            onFocus={(e) => e.target.select()}
            aria-label="Webhook signing secret"
            className="h-10 min-w-0 flex-1 rounded-md border border-divider bg-page px-3 font-mono text-[13px]"
          />
          <Button
            type="button"
            variant="secondary"
            onClick={async () => {
              await navigator.clipboard.writeText(state.secret);
              setCopied(true);
            }}
          >
            {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
            {copied ? "Copied" : "Copy"}
          </Button>
        </div>
        <ol className="list-decimal space-y-1 pl-5 text-[15px]">
          <li>In Vercel, add it as <b>STRIPE_WEBHOOK_SECRET</b> (Settings, Environment Variables).</li>
          <li>Redeploy: Deployments, ⋮ on the latest one, Redeploy.</li>
        </ol>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-3">
      {state.status === "error" ? <Notice title="Not registered">{state.message}</Notice> : null}
      {state.status === "exists" ? (
        <Notice tone="success" title="A webhook for this site already exists">
          Stripe only shows its secret once. If you’ve lost it, tap <b>Replace</b> to create a new one (the old one stops
          working).
        </Notice>
      ) : null}
      <Field label="Stripe secret key (sk_test_…)" htmlFor="key" hint="Proves you run this site. It isn’t stored.">
        <Input id="key" name="key" type="password" autoComplete="off" required />
      </Field>
      {state.status === "exists" ? <input type="hidden" name="replace" value="1" /> : null}
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending ? "Registering…" : state.status === "exists" ? "Replace webhook" : "Register webhook"}
      </Button>
    </form>
  );
}
