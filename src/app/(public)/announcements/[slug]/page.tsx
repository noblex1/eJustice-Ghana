import Link from "next/link";
import { notFound } from "next/navigation";
import { getAnnouncementBySlug, listPublishedAnnouncements } from "@/lib/queries";
import { fmtDate } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { DemoNotice } from "@/components/ui/demo-notice";
import { BackLink } from "@/components/ui/empty";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const announcement = getAnnouncementBySlug(slug);
  return { title: announcement ? announcement.title : "Announcement" };
}

export default async function AnnouncementPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const announcement = getAnnouncementBySlug(slug);
  if (!announcement) notFound();
  const others = listPublishedAnnouncements().filter((a) => a.slug !== slug).slice(0, 3);

  return (
    <div className="mx-auto max-w-2xl px-5 py-12 md:px-8 md:py-16">
      <BackLink href="/announcements" label="All announcements" />
      <article className="mt-6">
        <header className="border-b border-line pb-8">
          <p className="font-label text-[11px] font-semibold uppercase tracking-[0.18em] text-gold">
            {fmtDate(announcement.publishedAt ?? announcement.createdAt)}
          </p>
          <h1 className="mt-3 font-display text-[32px] font-medium leading-tight tracking-tight text-ink">
            {announcement.title}
          </h1>
          <Badge tone="warning" className="mt-4">Demo data</Badge>
        </header>
        <div className="mt-8 flex flex-col gap-6">
          <DemoNotice />
          <p className="whitespace-pre-wrap text-[16.5px] leading-[1.75] text-text">
            {announcement.body}
          </p>
        </div>
      </article>

      {others.length > 0 && (
        <section className="mt-14 border-t border-line pt-8">
          <h2 className="font-label text-[13px] font-semibold uppercase tracking-[0.12em] text-ink">
            Other announcements
          </h2>
          <ul className="mt-4 flex flex-col divide-y divide-line">
            {others.map((a) => (
              <li key={a.id} className="py-3.5">
                <Link href={`/announcements/${a.slug}`} className="group flex items-center justify-between gap-3">
                  <span className="text-[15px] font-medium text-ink group-hover:underline group-hover:decoration-gold group-hover:underline-offset-4">
                    {a.title}
                  </span>
                  <span className="shrink-0 text-[12.5px] text-muted">
                    {fmtDate(a.publishedAt ?? a.createdAt)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
