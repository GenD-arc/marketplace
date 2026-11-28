import { cn } from "@/lib/utils";

// Stripe-purple submit button used for "Connect with Stripe".
export function StripeButton({ className, children, ...props }: React.ComponentProps<"button">) {
  return (
    <button
      {...props}
      className={cn(
        "inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-[#635bff] px-4 text-[15px] font-semibold text-white transition-colors hover:bg-[#5146e5] disabled:opacity-50",
        className
      )}
    >
      {children}
    </button>
  );
}
