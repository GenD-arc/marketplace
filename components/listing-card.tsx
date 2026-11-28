import Link from "next/link";
import type { Listing } from "@/lib/types";
import { categoryIcon } from "@/lib/categories";
import { formatPrice } from "@/lib/format";

export function ListingImage({ listing, className }: { listing: Pick<Listing, "image_url" | "title" | "category">; className?: string }) {
  if (listing.image_url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={listing.image_url} alt={listing.title} loading="lazy" className={className} />;
  }
  const Icon = categoryIcon(listing.category);
  return (
    <div className={`grid place-items-center text-ink-2 ${className ?? ""}`}>
      <Icon className="size-10" aria-hidden />
    </div>
  );
}

export function ListingCard({ listing }: { listing: Listing }) {
  return (
    <Link href={`/listing/${listing.id}`} className="group block rounded-lg">
      <div className="relative aspect-square overflow-hidden rounded-lg bg-media">
        <ListingImage
          listing={listing}
          className={`size-full object-cover transition-transform duration-300 group-hover:scale-[1.03] ${listing.status === "sold" ? "opacity-60" : ""}`}
        />
        {listing.status === "sold" ? (
          <span className="absolute left-2 top-2 rounded-md bg-black/75 px-2 py-0.5 text-[13px] font-bold uppercase tracking-wide text-white">
            Sold
          </span>
        ) : null}
      </div>
      <p className="mt-1.5 text-[17px] font-semibold leading-tight">
        {listing.status === "sold" ? <span className="text-ink-2">Sold</span> : formatPrice(listing.price)}
      </p>
      <p className="line-clamp-2 text-[15px] leading-snug">{listing.title}</p>
      {listing.location ? <p className="truncate text-[13px] text-ink-2">{listing.location}</p> : null}
    </Link>
  );
}
