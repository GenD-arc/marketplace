"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

// Re-checks the order every 2 seconds (up to ~40s) while the webhook lands.
export function OrderRefresher() {
  const router = useRouter();
  useEffect(() => {
    let n = 0;
    const id = setInterval(() => {
      if (++n > 20) return clearInterval(id);
      router.refresh();
    }, 2000);
    return () => clearInterval(id);
  }, [router]);
  return null;
}
