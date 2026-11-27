import { Search, X } from "lucide-react";
import Link from "next/link";
import { categoryHref } from "@/lib/categories";

export function SearchBox({ q, category }: { q: string; category: string | null }) {
  return (
    <form action="/" method="get" role="search" className="relative">
      <label htmlFor="q" className="sr-only">
        Search Marketplace
      </label>
      <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-2" />
      <input
        id="q"
        name="q"
        type="search"
        defaultValue={q}
        placeholder="Search Marketplace"
        enterKeyHint="search"
        className="h-10 w-full rounded-full bg-control pl-9 pr-9 text-[16px] text-ink outline-none placeholder:text-ink-2 focus:ring-2 focus:ring-fb-blue sm:text-[15px] [&::-webkit-search-cancel-button]:hidden"
      />
      {category ? <input type="hidden" name="category" value={category} /> : null}
      {q ? (
        <Link
          href={categoryHref(category)}
          aria-label="Clear search"
          className="absolute right-2 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-full text-ink-2 hover:bg-control-hover"
        >
          <X className="size-4" aria-hidden />
        </Link>
      ) : null}
    </form>
  );
}
