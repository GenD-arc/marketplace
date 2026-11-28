import Link from "next/link";
import { BadgeDollarSign, MapPin, Plus } from "lucide-react";
import { supabase, SUPABASE_SETUP_MESSAGE } from "@/lib/supabase";
import { CATEGORY_NAMES, categoryHref } from "@/lib/categories";
import { LISTING_COLUMNS, type Listing } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { SearchBox } from "@/components/search-box";
import { CategoryList } from "@/components/category-nav";
import { CategoryTabs } from "@/components/category-tabs";
import { ListingCard } from "@/components/listing-card";
import { Notice } from "@/components/notice";

export const dynamic = "force-dynamic";

type SearchParams = Promise<{ category?: string; q?: string }>;

async function getListings(category: string | null, q: string) {
  if (!supabase) return { listings: [] as Listing[], error: null };
  let query = supabase
    .from("listings")
    .select(LISTING_COLUMNS)
    .order("created_at", { ascending: false })
    .limit(120);
  if (category) query = query.eq("category", category);
  // Characters that would break the filter syntax are dropped.
  const term = q.replace(/[,()%*\\"]/g, " ").trim();
  if (term) query = query.or(`title.ilike.%${term}%,description.ilike.%${term}%`);
  const { data, error } = await query;
  return { listings: (data ?? []) as Listing[], error: error?.message ?? null };
}

export default async function Home({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const category = sp.category && CATEGORY_NAMES.includes(sp.category) ? sp.category : null;
  const q = (sp.q ?? "").slice(0, 100).trim();
  const { listings, error } = await getListings(category, q);

  const heading = q ? `Results for “${q}”` : category ?? "Today’s picks";
  const filtered = Boolean(q || category);

  return (
    <div className="lg:flex">
      <aside className="hidden lg:sticky lg:top-14 lg:block lg:h-[calc(100vh-3.5rem)] lg:w-[360px] lg:shrink-0 lg:overflow-y-auto lg:bg-surface lg:px-2 lg:pb-6 lg:shadow-fb">
        <div className="space-y-3 px-2 pt-4">
          <h1 className="text-[24px] font-bold">Marketplace</h1>
          <SearchBox q={q} category={category} />
          <Button asChild variant="tint" className="w-full">
            <Link href="/create">
              <Plus aria-hidden />
              Create new listing
            </Link>
          </Button>
          <Button asChild variant="secondary" className="w-full">
            <Link href="/connect">
              <BadgeDollarSign aria-hidden />
              Get paid with Stripe
            </Link>
          </Button>
        </div>
        <hr className="mx-2 my-3 border-divider" />
        <h2 className="mb-1 px-2 text-[17px] font-semibold">Categories</h2>
        <CategoryList active={category} q={q} />
      </aside>

      <main className="min-w-0 flex-1 px-4 pb-10 pt-4 lg:px-6 lg:pt-5">
        <div className="space-y-3 lg:hidden">
          <SearchBox q={q} category={category} />
          <CategoryTabs active={category} q={q} />
          <Link href="/connect" className="flex items-center gap-1.5 text-[15px] font-semibold text-fb-link">
            <BadgeDollarSign className="size-4" aria-hidden />
            Selling? Connect with Stripe to get paid
          </Link>
        </div>

        <div className="mb-3 mt-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 lg:mt-0">
          <h2 className="text-[20px] font-bold">
            {heading}
            {q && category ? <span className="font-normal text-ink-2"> in {category}</span> : null}
          </h2>
          <p className="flex items-center gap-1 text-[15px] font-medium text-fb-link">
            <MapPin className="size-4" aria-hidden />
            Palo Alto, CA
          </p>
        </div>

        {!supabase ? (
          <Notice title="Marketplace isn’t connected to Supabase yet">{SUPABASE_SETUP_MESSAGE}</Notice>
        ) : error ? (
          <Notice title="Listings couldn’t be loaded">
            Refresh the page to try again. If this keeps happening, run supabase/setup.sql in Supabase. Details: {error}
          </Notice>
        ) : listings.length === 0 ? (
          <div className="rounded-lg bg-surface px-6 py-12 text-center shadow-fb">
            <p className="text-[17px] font-semibold">
              {filtered ? "No listings match" : "No listings yet"}
            </p>
            <p className="mt-1 text-ink-2">
              {filtered
                ? "Try another category or search, or list something yourself."
                : "Be the first to sell something in Palo Alto."}
            </p>
            <div className="mt-4 flex justify-center gap-2">
              {filtered ? (
                <Button asChild variant="secondary">
                  <Link href={categoryHref(null)}>See all listings</Link>
                </Button>
              ) : null}
              <Button asChild>
                <Link href="/create">Create new listing</Link>
              </Button>
            </div>
          </div>
        ) : (
          <>
            <p className="sr-only" aria-live="polite">
              {listings.length} listings
            </p>
            <ul className="grid grid-cols-2 gap-x-2 gap-y-5 sm:grid-cols-3 sm:gap-x-3 xl:grid-cols-4 2xl:grid-cols-5">
              {listings.map((l) => (
                <li key={l.id}>
                  <ListingCard listing={l} />
                </li>
              ))}
            </ul>
          </>
        )}
      </main>
    </div>
  );
}
