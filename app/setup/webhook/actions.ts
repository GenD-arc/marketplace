"use server";

import { timingSafeEqual } from "node:crypto";
import { headers } from "next/headers";
import { stripe, webhookUrl } from "@/lib/stripe";

export type SetupState =
  | { status: "idle" }
  | { status: "error"; message: string }
  | { status: "exists"; url: string }
  | { status: "created"; url: string; secret: string };

const EVENTS = ["checkout.session.completed", "account.updated"] as const;

function sameSecret(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

// Registers this site's webhook with Stripe: the same call as
// scripts/create-webhook.mjs, for people without a terminal.
export async function registerWebhook(_prev: SetupState, form: FormData): Promise<SetupState> {
  const key = String(form.get("key") ?? "").trim();
  const replace = form.get("replace") === "1";
  const s = stripe();
  const expected = process.env.STRIPE_SECRET_KEY ?? "";
  if (!s) return { status: "error", message: "STRIPE_SECRET_KEY isn’t set in Vercel yet." };
  if (!key || !sameSecret(key, expected)) {
    return { status: "error", message: "That isn’t this site’s Stripe secret key." };
  }

  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("x-forwarded-host") ?? h.get("host")}`;
  const url = webhookUrl(origin);

  try {
    // The sandbox is shared, so page through every endpoint to find ours.
    const existing = [];
    for await (const e of s.webhookEndpoints.list({ limit: 100 })) if (e.url === url) existing.push(e);
    if (existing.length && !replace) return { status: "exists", url };
    // Only ever delete endpoints pointing at this exact site.
    for (const e of existing) await s.webhookEndpoints.del(e.id);

    const endpoint = await s.webhookEndpoints.create({
      url,
      connect: true,
      enabled_events: [...EVENTS],
      description: "Marketplace (Test 4)",
    });
    return { status: "created", url, secret: endpoint.secret ?? "" };
  } catch (err) {
    console.error("Registering webhook failed:", err);
    const msg = err instanceof Error ? err.message : String(err);
    if (/maximum of \d+ test webhook endpoints/i.test(msg)) {
      return {
        status: "error",
        message:
          "The shared Stripe sandbox is full (Stripe allows 16 webhook endpoints). Ask the organizers to free a slot, then try again. Orders are still confirmed on the success page in the meantime.",
      };
    }
    return { status: "error", message: `Stripe said: ${msg}` };
  }
}
