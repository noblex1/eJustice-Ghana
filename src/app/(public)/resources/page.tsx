import Link from "next/link";
import { listApprovedResources } from "@/lib/queries";
import { ArrowUpRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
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
    <div className="mx-auto max-w-3xl px-5 py-12 md:px-8 md:py-16">
      <PageHeader
        kicker="Public portal"
        title="Legal resources"
        intro="Approved resources for the public: official sources, forms and plain-language guides. Links open external sites — verify the source before relying on it."
      />
      <DemoNotice className="mb-8" />
      <div className="flex flex-col gap-10">
        {groups.map((cat) => {
          const items = resources.filter((r) => r.category === cat);
          if (items.length === 0) return null;
          return (
            <section key={cat} aria-labelledby={`cat-${cat}`}>
              <div className="mb-4 flex items-center justify-between border-b border-line pb-3">
                <h2 id={`cat-${cat}`} className="font-label text-[13px] font-semibold uppercase tracking-[0.12em] text-ink">
                  {CATEGORY_LABELS[cat]}
                </h2>
                <Badge tone="warning">Demo listing</Badge>
              </div>
              <ul className="flex flex-col divide-y divide-line">
                {items.map((r) => (
                  <li key={r.id} className="py-4 first:pt-0">
                    <a href={r.url} target="_blank" rel="noopener noreferrer nofollow" className="group flex items-start justify-between gap-4">
                      <span>
                        <span className="block text-[16px] font-medium text-ink group-hover:underline group-hover:decoration-gold group-hover:underline-offset-4">
                          {r.title}
                        </span>
                        <span className="mt-1 block text-sm leading-relaxed text-muted">{r.description}</span>
                      </span>
                      <ArrowUpRight className="mt-1 size-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden />
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
