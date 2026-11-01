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
    <div className="mx-auto max-w-6xl px-5 py-12 md:px-8 md:py-16">
      <header className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="font-label text-[11px] font-semibold uppercase tracking-[0.18em] text-gold">
            Public portal
          </p>
          <h1 className="mt-2 font-display text-[34px] font-medium tracking-tight text-ink">
            Legal News
          </h1>
          <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-muted">
            Curated coverage of Ghana's legal system, court proceedings, judicial developments, and the rule of law.
          </p>
        </div>
        <RefreshNewsButton />
      </header>

      {/* Source attribution */}
      <aside className="mt-8 rounded-md border border-line bg-paper px-4 py-3 text-[13px] leading-relaxed text-muted">
        <p>
          News coverage sourced from leading Ghanaian and international outlets. 
          All content remains the property of the originating publishers.
        </p>
        {feed.fetchedAt && (
          <p className="mt-2">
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
        <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {feed.articles.map((a, i) => (
            <li
              key={`${a.url}-${i}`}
              className="group flex flex-col overflow-hidden rounded-lg border border-line bg-white"
            >
              <a href={a.url} target="_blank" rel="noopener noreferrer" className="block overflow-hidden border-b border-line">
                {a.urlToImage ? (
                  <span className="relative block aspect-[16/9] bg-paper-shade">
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
              <div className="flex flex-1 flex-col gap-3 p-5">
                <p className="font-label text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted">
                  {a.source}
                </p>
                <h2 className="font-display text-[18px] font-medium leading-snug text-ink">
                  <a href={a.url} target="_blank" rel="noopener noreferrer" className="hover:text-ink-raise">
                    {a.title}
                  </a>
                </h2>
                {a.description && (
                  <p className="line-clamp-3 text-[13.5px] leading-relaxed text-muted">
                    {a.description}
                  </p>
                )}
                <div className="mt-auto flex items-center justify-between gap-3 pt-1">
                  <span className="text-[12.5px] text-muted">
                    {a.publishedAt ? `Published ${fmtDateTime(a.publishedAt)}` : ""}
                  </span>
                  <a
                    href={a.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-label text-[11px] font-semibold uppercase tracking-[0.1em] text-gold-bright hover:text-ink"
                  >
                    Read more &amp; source ↗
                  </a>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <p className="mt-10 text-[13px] leading-relaxed text-muted">
        News content is provided for informational purposes and does not constitute legal advice or official court records.{" "}
        <Link href="/courts" className="underline underline-offset-2 hover:text-ink">
          Browse the court directory
        </Link>{" "}
        for official information.
      </p>
    </div>
  );
}
