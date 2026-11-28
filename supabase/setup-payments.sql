-- Test 4: Stripe Connect. Run AFTER setup.sql. Safe to run again.

-- Sold status on listings
alter table public.listings add column if not exists status text not null default 'available';
alter table public.listings drop constraint if exists listings_status_check;
alter table public.listings add constraint listings_status_check check (status in ('available', 'sold'));
alter table public.listings add column if not exists sold_at timestamp with time zone;
grant select (status, sold_at) on public.listings to anon, authenticated;

-- Sellers' connected Stripe accounts, found by the email on their listings
create table if not exists public.stripe_accounts (
  email varchar(255) primary key,
  account_id text not null unique,
  charges_enabled boolean not null default false,
  details_submitted boolean not null default false,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- Paid orders, written by the Stripe webhook
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid references public.listings(id) on delete set null,
  stripe_session_id text not null unique,
  stripe_payment_intent_id text,
  stripe_account_id text not null,
  amount_total integer not null,          -- in cents
  application_fee_amount integer not null, -- platform fee, in cents
  currency text not null default 'usd',
  buyer_email text,
  status text not null default 'paid',
  created_at timestamp with time zone default now()
);
create index if not exists idx_orders_listing_id on public.orders(listing_id);

-- Only the server (secret key) can read or write these two tables
alter table public.stripe_accounts enable row level security;
alter table public.orders enable row level security;
revoke all on public.stripe_accounts, public.orders from anon, authenticated;
grant all on public.stripe_accounts, public.orders to service_role;

notify pgrst, 'reload schema';
