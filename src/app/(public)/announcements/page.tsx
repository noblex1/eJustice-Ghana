import Link from "next/link";
import { listPublishedAnnouncements } from "@/lib/queries";
import { fmtDate } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { DemoNotice } from "@/components/ui/demo-notice";

export const metadata = { title: "Announcements" };

export default async function AnnouncementsPage() {
  const announcements = listPublishedAnnouncements();

  return (
    <div className="mx-auto max-w-3xl px-5 py-12 md:px-8 md:py-16">
      <header className="pb-10">
        <p className="font-label text-[11px] font-semibold uppercase tracking-[0.18em] text-gold">
          Public portal
        </p>
        <h1 className="mt-2 font-display text-[34px] font-medium tracking-tight text-ink">
          Announcements
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-muted">
          Approved announcements about the platform and its services. Only content
          reviewed by authorised staff appears here.
        </p>
      </header>
      <div className="space-y-6">
        <DemoNotice />
      </div>
      <ul className="flex flex-col divide-y divide-line border-y border-line">
        {announcements.map((a) => (
          <li key={a.id} className="py-6">
            <Link href={`/announcements/${a.slug}`} className="group block">
              <p className="font-label text-[11px] uppercase tracking-[0.1em] text-muted">
                {fmtDate(a.publishedAt ?? a.createdAt)}
              </p>
              <h2 className="mt-1.5 font-display text-[22px] font-medium text-ink group-hover:text-ink-raise">
                {a.title}
              </h2>
              <p className="mt-2 line-clamp-2 text-[15px] leading-relaxed text-muted">
                {a.body}
              </p>
              <Badge tone="gold" className="mt-3">Demo data</Badge>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
