import Link from "next/link";
import { Lock, Store } from "lucide-react";
import { formatPrice } from "@/lib/format";
import { PLATFORM_FEE_PERCENT } from "@/lib/stripe";

export function SoldBadge({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center rounded-md bg-ink px-2 py-0.5 text-[13px] font-bold uppercase tracking-wide text-surface ${className}`}>
      Sold
    </span>
  );
}

// Buy Now (Stripe Checkout) when the seller has connected Stripe.
export function BuyBox({
  listingId,
  price,
  sold,
  payable,
}: {
  listingId: string;
  price: number;
  sold: boolean;
  payable: boolean;
}) {
  if (sold) {
    return (
      <div className="rounded-lg bg-page p-3">
        <p className="font-semibold">This item has been sold</p>
        <p className="mt-1 text-[15px] text-ink-2">It’s no longer available to buy.</p>
      </div>
    );
  }
  if (Number(price) === 0) {
    return (
      <p className="rounded-lg bg-page p-3 text-[15px] text-ink-2">
        This item is free. Message the seller to arrange pickup.
      </p>
    );
  }
  if (!payable) {
    return (
      <div className="rounded-lg bg-page p-3">
        <p className="font-semibold">Buy Now isn’t available yet</p>
        <p className="mt-1 text-[15px] text-ink-2">
          The seller hasn’t connected Stripe, so this listing can’t be paid for online. You can still message them.
        </p>
        <Link href="/connect" className="mt-2 inline-flex items-center gap-1.5 text-[15px] font-semibold text-fb-link hover:underline">
          <Store className="size-4" aria-hidden />
          Are you the seller? Connect with Stripe
        </Link>
      </div>
    );
  }
  return (
    <form action="/api/stripe/checkout" method="post">
      <input type="hidden" name="listingId" value={listingId} />
      <button
        type="submit"
        className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-fb-blue px-4 text-[17px] font-semibold text-white transition-colors hover:bg-fb-blue-hover"
      >
        Buy Now · {formatPrice(price)}
      </button>
      <p className="mt-2 flex items-start gap-1.5 text-[13px] text-ink-2">
        <Lock className="mt-0.5 size-3.5 shrink-0" aria-hidden />
        <span>
          Secure checkout by Stripe. Test mode: pay with card 4242 4242 4242 4242, any future date and any CVC. The
          seller receives the price minus a {PLATFORM_FEE_PERCENT}% marketplace fee.
        </span>
      </p>
    </form>
  );
}
