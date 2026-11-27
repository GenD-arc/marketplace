import Link from "next/link";
import { Plus, Store } from "lucide-react";
import { Button } from "@/components/ui/button";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 h-14 bg-surface shadow-fb">
      <div className="flex h-full items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2.5" aria-label="Marketplace home">
          <span className="grid size-10 place-items-center rounded-full bg-fb-blue text-white">
            <Store className="size-5" aria-hidden />
          </span>
          <span className="text-[20px] font-bold tracking-tight">Marketplace</span>
        </Link>
        <Button asChild variant="tint" className="rounded-full sm:rounded-md lg:hidden">
          <Link href="/create">
            <Plus aria-hidden />
            <span className="sm:hidden">Sell</span>
            <span className="hidden sm:inline">Create new listing</span>
          </Link>
        </Button>
      </div>
    </header>
  );
}
