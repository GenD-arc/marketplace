import * as React from "react";
import { cn } from "@/lib/utils";

// shadcn/ui Textarea (borderless; the Field wrapper draws the box).
function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "w-full resize-none bg-transparent text-[16px] leading-snug text-ink outline-none placeholder:text-ink-2 sm:text-[15px]",
        className
      )}
      {...props}
    />
  );
}

export { Textarea };
