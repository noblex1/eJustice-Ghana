import { cn } from "@/lib/utils";
import { Badge } from "./badge";

/** Prominent notice that a section contains clearly-labelled demo data. */
export function DemoNotice({
  children = "Demo data — illustrative records for the prototype, never production cases.",
  className,
}: {
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <aside
      className={cn(
        "flex flex-wrap items-center gap-2 rounded-md border border-warning/30 bg-warning/10 px-4 py-2.5 text-[13px] leading-snug text-warning",
        className,
      )}
    >
      <Badge tone="warning">Demo</Badge>
      <span>{children}</span>
    </aside>
  );
}
