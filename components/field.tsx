import { cn } from "@/lib/utils";

// Facebook's boxed input: the label sits inside the box above the value.
export function Field({
  label,
  htmlFor,
  error,
  hint,
  className,
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      <div
        className={cn(
          "rounded-md border bg-surface px-3 pb-2 pt-1.5 transition-colors focus-within:border-fb-blue focus-within:ring-1 focus-within:ring-fb-blue",
          error ? "border-error" : "border-divider"
        )}
      >
        <label htmlFor={htmlFor} className="block text-[13px] text-ink-2">
          {label}
        </label>
        {children}
      </div>
      {error ? (
        <p id={`${htmlFor}-error`} className="mt-1 text-[13px] text-error">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1 text-[13px] text-ink-2">{hint}</p>
      ) : null}
    </div>
  );
}
