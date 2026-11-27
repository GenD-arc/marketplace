import * as React from "react";
import { cn } from "@/lib/utils";

// shadcn/ui Input (borderless; the Field wrapper draws the box).
function Input({ className, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      data-slot="input"
      className={cn(
        "w-full min-w-0 bg-transparent text-[16px] text-ink outline-none placeholder:text-ink-2 sm:text-[15px]",
        className
      )}
      {...props}
    />
  );
}

export { Input };
