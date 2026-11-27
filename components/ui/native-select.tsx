import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

// shadcn/ui NativeSelect (borderless; the Field wrapper draws the box).
function NativeSelect({ className, children, ...props }: React.ComponentProps<"select">) {
  return (
    <div className="relative">
      <select
        data-slot="native-select"
        className={cn(
          "w-full appearance-none bg-transparent pr-7 text-[16px] text-ink outline-none sm:text-[15px] [&>option]:bg-surface",
          className
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown aria-hidden className="pointer-events-none absolute right-0 top-1/2 size-5 -translate-y-1/2 text-ink-2" />
    </div>
  );
}

export { NativeSelect };
