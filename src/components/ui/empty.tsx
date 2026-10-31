import Link from "next/link";
import { cn } from "@/lib/utils";

export function EmptyState({
  title,
  description,
  action,
  className,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center gap-3 rounded-lg border border-dashed border-line bg-white/60 px-8 py-12 text-center", className)}>
      <p className="font-display text-lg font-medium text-ink">{title}</p>
      {description && <p className="max-w-md text-sm leading-relaxed text-muted">{description}</p>}
      {action}
    </div>
  );
}

export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-1.5 font-label text-[12px] font-semibold uppercase tracking-[0.08em] text-muted hover:text-ink">
      ← {label}
    </Link>
  );
}
