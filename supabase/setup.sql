-- Marketplace: one-time Supabase setup.
-- Paste this whole file into Supabase > SQL Editor and click Run. Safe to run again.
-- Based on the provided schema, with two privacy changes (marked PRIVACY):
-- seller and buyer emails can't be read by visitors.

-- Tables -------------------------------------------------------------------
create table if not exists public.listings (
  id uuid primary key default gen_random_uuid(),
  title varchar(255) not null,
  description text,
  price decimal(10,2) not null check (price >= 0),
  category varchar(100) not null,
  seller_email varchar(255) not null,
  image_url text,
  location varchar(255) default 'Palo Alto, CA',
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid references public.listings(id) on delete cascade,
  buyer_email varchar(255) not null,
  seller_email varchar(255) not null,
  message text not null,
  created_at timestamp with time zone default now()
);

-- Storage bucket for listing images (public, images up to 5 MB) ------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('listing-images', 'listing-images', true, 5242880,
        array['image/jpeg', 'image/png', 'image/gif', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists "Anyone can upload listing images" on storage.objects;
create policy "Anyone can upload listing images" on storage.objects
  for insert with check (bucket_id = 'listing-images');

drop policy if exists "Anyone can view listing images" on storage.objects;
create policy "Anyone can view listing images" on storage.objects
  for select using (bucket_id = 'listing-images');

-- Indexes ------------------------------------------------------------------
create index if not exists idx_listings_category on public.listings(category);
create index if not exists idx_listings_created_at on public.listings(created_at desc);
create index if not exists idx_messages_listing_id on public.messages(listing_id);

-- Row Level Security -------------------------------------------------------
alter table public.listings enable row level security;
alter table public.messages enable row level security;

drop policy if exists "Anyone can view listings" on public.listings;
create policy "Anyone can view listings" on public.listings for select using (true);

drop policy if exists "Anyone can create listings" on public.listings;
create policy "Anyone can create listings" on public.listings for insert with check (true);

drop policy if exists "Users can update their own listings" on public.listings;
create policy "Users can update their own listings" on public.listings for update
  using (seller_email = current_setting('request.jwt.claims', true)::json->>'email');

-- PRIVACY: buyers' messages and emails are not publicly readable
drop policy if exists "Anyone can view messages" on public.messages;

drop policy if exists "Anyone can create messages" on public.messages;
create policy "Anyone can create messages" on public.messages for insert with check (true);

-- Keep updated_at current --------------------------------------------------
create or replace function public.update_updated_at_column()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists update_listings_updated_at on public.listings;
create trigger update_listings_updated_at before update on public.listings
for each row execute function public.update_updated_at_column();

-- Fill in a message's seller_email from its listing, so buyers never need
-- (or see) the seller's address and can't spoof it.
create or replace function public.set_message_seller_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  select l.seller_email into new.seller_email
  from public.listings l where l.id = new.listing_id;
  if new.seller_email is null then
    raise exception 'Listing not found';
  end if;
  return new;
end;
$$;

drop trigger if exists set_message_seller_email on public.messages;
create trigger set_message_seller_email before insert on public.messages
for each row execute function public.set_message_seller_email();

-- Permissions --------------------------------------------------------------
grant usage on schema public to anon, authenticated, service_role;
grant all on public.listings, public.messages to service_role;

-- PRIVACY: visitors can read every listing column except seller_email
revoke all on public.listings from anon, authenticated;
grant select (id, title, description, price, category, image_url, location, created_at, updated_at)
  on public.listings to anon, authenticated;
grant insert on public.listings to anon, authenticated;

revoke all on public.messages from anon, authenticated;
grant insert on public.messages to anon, authenticated;

notify pgrst, 'reload schema';
