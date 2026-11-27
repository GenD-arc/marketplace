import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md px-4 py-16 text-center">
      <h1 className="text-[20px] font-bold">This listing isn’t available</h1>
      <p className="mt-1 text-ink-2">It may have been removed, or the link may be wrong.</p>
      <Button asChild className="mt-4">
        <Link href="/">Browse Marketplace</Link>
      </Button>
    </div>
  );
}
