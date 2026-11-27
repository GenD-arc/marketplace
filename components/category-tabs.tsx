"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { CATEGORIES, categoryHref } from "@/lib/categories";
import { cn } from "@/lib/utils";

// Mobile: scrollable category tabs.
export function CategoryTabs({ active, q }: { active: string | null; q: string }) {
  const activeRef = useRef<HTMLAnchorElement>(null);
  // Bring the selected tab into view when it starts off-screen.
  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [active]);
  const items: (string | null)[] = [null, ...CATEGORIES.map((c) => c.name)];
  return (
    <nav aria-label="Categories" className="no-scrollbar -mx-4 overflow-x-auto px-4">
      <ul className="flex w-max gap-2">
        {items.map((name) => {
          const isActive = active === name;
          return (
            <li key={name ?? "all"}>
              <Link
                ref={isActive ? activeRef : undefined}
                href={categoryHref(name, q)}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex h-9 items-center rounded-full px-3.5 text-[15px] font-semibold",
                  isActive ? "bg-fb-tint text-fb-link" : "bg-control text-ink"
                )}
              >
                {name ?? "All"}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
