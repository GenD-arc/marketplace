# Marketplace

A Facebook-style Marketplace built with React 19, Next.js 16, Supabase (Postgres + Storage), Tailwind CSS, shadcn/ui and Stripe Connect.

- **Create listing:** photo, title, description, price, category, seller email, location
- **Browse:** grid of listings with category tabs (Facebook's category list)
- **Search:** keyword search across titles and descriptions
- **Listing page:** photo, full details, and **Message Seller**
- **Messages** are saved in Supabase; the seller also gets a real email (Gmail) when configured
- No login. Seller and buyer emails are never shown or readable by visitors.
- Light and dark mode, responsive down to phones

## Setup

1. In Supabase, open **SQL Editor**, paste `supabase/setup.sql`, and click **Run**.
   It creates the tables, image bucket, security rules and permissions (safe to run again).
   `supabase/seed.sql` adds optional sample listings.
2. Set these environment variables (locally in `.env.local`, or in Vercel):

| Name | Where to find it |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase publishable (or anon) key |
| `SUPABASE_SECRET_KEY` | Supabase secret (or service_role) key; server only, for seller emails |
| `GMAIL_USER` | Gmail address that sends seller emails |
| `GMAIL_APP_PASSWORD` | Google App Password (needs 2-Step Verification) |

The last three are only needed for the email bonus; messages are saved without them.

3. `npm install` then `npm run dev`.

## Payments (Stripe Connect, Test 4)

- **Connect with Stripe** (`/connect`): a seller enters the email on their listings and completes Stripe's hosted onboarding. The connected account ID is saved in `stripe_accounts`.
- **Buy Now**: only on listings whose seller has finished onboarding. Opens Stripe Checkout as a **direct charge** on the seller's connected account with a **10% application fee** (`PLATFORM_FEE_PERCENT`).
- **Webhook** (`/api/stripe/webhook`, Connect endpoint): verifies the signature, handles `checkout.session.completed` (saves the order in `orders`, marks the listing Sold) and `account.updated` (keeps onboarding status in sync). Events from other accounts in the shared sandbox are ignored with a 200.
- **Success page** (`/orders/success`): shows the payment, seller payout and fee. If the webhook hasn't recorded the order yet, it verifies the Checkout Session with Stripe and records it itself (same idempotent code, keyed on the session ID). This backup exists because the shared sandbox hit Stripe's 16-webhook-endpoint limit.

Setup:

1. Run `supabase/setup-payments.sql` after `setup.sql`.
2. Add `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` and `STRIPE_SECRET_KEY`, and deploy.
3. Register the webhook: run `node --env-file=.env.local scripts/create-webhook.mjs` with your production URL, or open `/setup/webhook` on the live site (asks for the Stripe secret key, then shows the signing secret once).
4. Add the `whsec_...` value as `STRIPE_WEBHOOK_SECRET` and redeploy.
