import Link from "next/link";
import { Store } from "lucide-react";
import { CATEGORIES, categoryHref } from "@/lib/categories";
import { cn } from "@/lib/utils";

// Desktop: Facebook's sidebar list. Each entry filters the grid.
export function CategoryList({ active, q }: { active: string | null; q: string }) {
  const items = [{ name: null as string | null, label: "Browse all", icon: Store }].concat(
    CATEGORIES.map((c) => ({ name: c.name, label: c.name, icon: c.icon }))
  );
  return (
    <nav aria-label="Categories">
      <ul className="space-y-0.5">
        {items.map(({ name, label, icon: Icon }) => {
          const isActive = active === name;
          return (
            <li key={label}>
              <Link
                href={categoryHref(name, q)}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-2 py-1.5 text-[15px] font-medium hover:bg-surface-hover",
                  isActive && "bg-surface-hover"
                )}
              >
                <span
                  className={cn(
                    "grid size-9 shrink-0 place-items-center rounded-full",
                    isActive ? "bg-fb-blue text-white" : "bg-control text-ink"
                  )}
                >
                  <Icon className="size-[18px]" aria-hidden />
                </span>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
