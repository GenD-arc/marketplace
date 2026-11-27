import { cn } from "@/lib/utils";

export function Notice({
  tone = "error",
  title,
  children,
  className,
}: {
  tone?: "error" | "success";
  title: string;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "rounded-lg border-l-4 bg-surface p-3 shadow-fb",
        tone === "error" ? "border-error" : "border-success",
        className
      )}
    >
      <p className="font-semibold">{title}</p>
      {children ? <div className="mt-0.5 text-[15px] text-ink-2">{children}</div> : null}
    </div>
  );
}
