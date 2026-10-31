import { cn } from "@/lib/utils";

export function PageHeader({
  kicker,
  title,
  intro,
  actions,
  className,
}: {
  kicker?: string;
  title: string;
  intro?: string;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("flex flex-col gap-4 pb-8 md:flex-row md:items-end md:justify-between", className)}>
      <div className="max-w-2xl">
        {kicker && (
          <p className="font-label text-[11px] font-semibold uppercase tracking-[0.18em] text-gold">
            {kicker}
          </p>
        )}
        <h1 className="mt-2 font-display text-[28px] font-medium leading-tight tracking-tight text-ink md:text-[34px]">
          {title}
        </h1>
        {intro && <p className="mt-3 text-[15px] leading-relaxed text-muted">{intro}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
    </header>
  );
}

export function SectionHeading({
  title,
  action,
  className,
}: {
  title: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mb-5 flex items-end justify-between gap-4 border-b border-line pb-3", className)}>
      <h2 className="font-label text-[13px] font-semibold uppercase tracking-[0.12em] text-ink">
        {title}
      </h2>
      {action}
    </div>
  );
}
