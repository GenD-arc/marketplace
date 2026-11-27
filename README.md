# Marketplace

A Facebook-style Marketplace built with React 19, Next.js 16, Supabase (Postgres + Storage), Tailwind CSS and shadcn/ui.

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
