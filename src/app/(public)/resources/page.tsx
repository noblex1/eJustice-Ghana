import { listApprovedResources } from "@/lib/queries";
import { ArrowUpRight } from "lucide-react";import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/page-header";
import { DemoNotice } from "@/components/ui/demo-notice";

export const metadata = { title: "Legal resources" };

const CATEGORY_LABELS: Record<string, string> = {
  law: "Law & courts",
  form: "Forms",
  guide: "Guides",
};

export default async function ResourcesPage() {
  const resources = listApprovedResources();
  const groups = ["law", "form", "guide"] as const;

  return (
    <>
      {/* Hero Banner */}
      <section className="relative overflow-hidden bg-gradient-to-br from-bronze via-bronze-deep to-ink-deep pt-28 md:pt-32">
        <div className="relative z-10 mx-auto max-w-3xl px-5 py-10 text-center md:px-8 md:py-12">
          <h1 className="font-display text-[42px] font-medium leading-tight tracking-tight text-white md:text-5xl lg:text-6xl">
            Legal Resources
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-[17px] leading-relaxed text-white/75">
            Approved resources for the public: official sources, forms and plain-language guides. Links open external sites — verify the source before relying on it.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-3xl px-5 py-12 md:px-8 md:py-16">
      <DemoNotice className="mb-8" />
      <div className="flex flex-col gap-10">
        {groups.map((cat) => {
          const items = resources.filter((r) => r.category === cat);
          if (items.length === 0) return null;
          return (
            <section key={cat} aria-labelledby={`cat-${cat}`}>
              <div className="mb-4 flex items-center justify-between border-b border-line pb-3">
                <h2 id={`cat-${cat}`} className="font-label text-[13px] font-medium uppercase tracking-[0.12em] text-ink">
                  {CATEGORY_LABELS[cat]}
                </h2>
                <Badge tone="warning">Demo listing</Badge>
              </div>
              <ul className="flex flex-col divide-y divide-line rounded-xl border border-line bg-white shadow-sm">
                {items.map((r) => (
                  <li key={r.id} className="py-5 px-7 first:pt-6 last:pb-6 transition-colors hover:bg-paper/40">
                    <a href={r.url} target="_blank" rel="noopener noreferrer nofollow" className="group flex items-start justify-between gap-4">
                      <span>
                        <span className="block text-[17px] font-medium leading-snug text-ink transition-colors group-hover:text-gold">
                          {r.title}
                        </span>
                        <span className="mt-2 block text-[14.5px] leading-relaxed text-muted">{r.description}</span>
                      </span>
                      <ArrowUpRight className="mt-1 size-5 shrink-0 text-muted transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-gold" aria-hidden />
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
    </>
  );
}
