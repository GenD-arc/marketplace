import { NextResponse, type NextRequest } from "next/server";
import type Stripe from "stripe";
import { adminClient } from "@/lib/supabase-admin";
import { recordOrder, stripe, syncAccount } from "@/lib/stripe";

export const runtime = "nodejs";

// Stripe webhook (Connect endpoint). The sandbox is shared with other
// candidates, so events we don't recognize are acknowledged and ignored.
export async function POST(req: NextRequest) {
  const s = stripe();
  const db = adminClient();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!s || !db || !secret) {
    return NextResponse.json({ error: "Webhook isn't configured" }, { status: 500 });
  }

  let event: Stripe.Event;
  try {
    const body = await req.text();
    event = s.webhooks.constructEvent(body, req.headers.get("stripe-signature") ?? "", secret);
  } catch (err) {
    console.warn("Webhook signature check failed:", err);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        if (!event.account) break; // only direct charges on connected accounts
        const recorded = await recordOrder(db, event.data.object, event.account);
        if (recorded) console.log("Order recorded for session", event.data.object.id);
        break;
      }
      case "account.updated": {
        await syncAccount(db, event.data.object);
        break;
      }
    }
  } catch (err) {
    console.error(`Handling ${event.type} failed:`, err);
    // 500 makes Stripe retry later.
    return NextResponse.json({ error: "Handler failed" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
