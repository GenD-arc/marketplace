// Registers the Stripe webhook (from the Test 4 instructions).
// Run once: node --env-file=.env.local scripts/create-webhook.mjs
// Without a terminal, open /setup/webhook on the live site instead.
import Stripe from "stripe";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

const endpoint = await stripe.webhookEndpoints.create({
  url: "https://YOUR-APP.vercel.app/api/stripe/webhook",
  connect: true,
  enabled_events: ["checkout.session.completed", "account.updated"],
});

console.log("Signing secret:", endpoint.secret);
