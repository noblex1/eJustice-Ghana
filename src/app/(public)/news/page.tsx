import Image from "next/image";
import Link from "next/link";
import { getLawNewsFeed } from "@/lib/news";
import { fmtDateTime } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { SectionHeading } from "@/components/ui/page-header";
import { RefreshNewsButton } from "./refresh-button";

export const metadata = { title: "Legal news" };
/** Match the feed's self-refresh cadence. */
export const revalidate = 3600; // 1 hour

export default async function NewsPage() {
  const feed = await getLawNewsFeed();

  return (
    <>
      {/* Hero Banner */}
      <section className="relative overflow-hidden bg-gradient-to-br from-bronze via-bronze-deep to-ink-deep pt-28 md:pt-32">
        <div className="relative z-10 mx-auto max-w-6xl px-5 py-10 text-center md:px-8 md:py-12">
          <h1 className="font-display text-[42px] font-medium leading-tight tracking-tight text-white md:text-5xl lg:text-6xl">
            Legal News
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-[17px] leading-relaxed text-white/75">
            Curated coverage of Ghana's legal system, court proceedings, judicial developments, and the rule of law.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-5 py-12 md:px-8 md:py-16">
        <div className="flex flex-wrap items-end justify-end gap-6">
          <RefreshNewsButton />
        </div>

      {/* Source attribution */}
      <aside className="mt-8 rounded-xl border border-gold/20 bg-gradient-to-br from-paper via-white to-paper-shade p-6 shadow-sm">
        <p className="text-[14px] leading-relaxed text-text">
          News coverage sourced from leading Ghanaian and international outlets. 
          All content remains the property of the originating publishers.
        </p>
        {feed.fetchedAt && (
          <p className="mt-3 text-[14px]">
            <span className="font-medium text-ink">Live updates</span> · Last refreshed {fmtDateTime(feed.fetchedAt)}
          </p>
        )}
      </aside>

      <SectionHeading title="Latest law news" className="mt-10" />

      {feed.articles.length === 0 ? (
        <p className="text-muted" role="status">
          No law-related stories are available right now. The feed retries automatically.
        </p>
      ) : (
        <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {feed.articles.map((a, i) => (
            <li
              key={`${a.url}-${i}`}
              className="group flex flex-col overflow-hidden rounded-xl border border-line bg-white shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-gold/40 hover:shadow-lg hover:shadow-ink/5"
            >
              <a href={a.url} target="_blank" rel="noopener noreferrer" className="block overflow-hidden">
                {a.urlToImage ? (
                  <span className="relative block aspect-[16/9] bg-paper-shade overflow-hidden">
                    <Image
                      src={a.urlToImage}
                      alt={a.title || "News article image"}
                      fill
                      sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      unoptimized
                    />
                  </span>
                ) : (
                  <span className="block aspect-[16/9] bg-paper-shade" aria-hidden />
                )}
              </a>
              <div className="flex flex-1 flex-col gap-3 p-6">
                <p className="font-label text-[10.5px] font-medium uppercase tracking-[0.12em] text-gold">
                  {a.source}
                </p>
                <h2 className="font-display text-[18px] font-medium leading-snug text-ink">
                  <a href={a.url} target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-gold">
                    {a.title}
                  </a>
                </h2>
                {a.description && (
                  <p className="line-clamp-3 text-[14px] leading-relaxed text-muted">
                    {a.description}
                  </p>
                )}
                <div className="mt-auto flex items-center justify-between gap-3 pt-2">
                  <span className="text-[13px] text-muted">
                    {a.publishedAt ? `Published ${fmtDateTime(a.publishedAt)}` : ""}
                  </span>
                  <a
                    href={a.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-label text-[11px] font-medium uppercase tracking-[0.1em] text-gold transition-colors hover:text-ink"
                  >
                    Read ↗
                  </a>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <p className="mt-10 text-[14px] leading-relaxed text-muted">
        News content is provided for informational purposes and does not constitute legal advice or official court records.{" "}
        <Link href="/courts" className="underline decoration-gold underline-offset-2 transition-colors hover:text-ink">
          Browse the court directory
        </Link>{" "}
        for official information.
      </p>
    </div>
    </>
  );
}
