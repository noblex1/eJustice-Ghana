import Link from "next/link";
import Image from "next/image";
import { APP_NAME, APP_TAGLINE } from "@/lib/constants";

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t-4 border-gold bg-ink-deep text-white/75">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 md:grid-cols-[1.4fr_1fr_1fr] md:px-8">
        <div>
          <p className="flex items-center gap-2.5">
            <Image 
              src="/images/logo.jpeg" 
              alt="eJustice Ghana Logo" 
              width={20}
              height={20}
              className="h-5 w-5 rounded object-cover"
            />
            <span className="font-display text-lg font-medium text-white">
              eJustice <span className="text-gold-bright">Ghana</span>
            </span>
          </p>
          <p className="mt-3 max-w-sm text-sm leading-relaxed">
            {APP_TAGLINE}. A digital justice and court-management platform for approved public
            legal information and authorised court workflows.
          </p>
          <p className="mt-4 text-[13px] leading-relaxed text-white/50">
            This platform provides information and filing tools. It does not provide legal advice
            and does not replace official court processes.
          </p>
        </div>
        <nav aria-label="Footer — public">
          <p className="font-label text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-bright">Public portal</p>
          <ul className="mt-4 flex flex-col gap-2.5 text-sm">
            <li><Link className="hover:text-white" href="/courts">Court directory</Link></li>
            <li><Link className="hover:text-white" href="/announcements">Announcements</Link></li>
            <li><Link className="hover:text-white" href="/resources">Legal resources</Link></li>
            <li><Link className="hover:text-white" href="/hearings">Public hearings</Link></li>
            <li><Link className="hover:text-white" href="/signin">Sign in</Link></li>
          </ul>
        </nav>
        <div>
          <p className="font-label text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-bright">Status</p>
          <ul className="mt-4 flex flex-col gap-2.5 text-sm">
            <li>Prototype build — MVP</li>
            <li>Seed/demo data is clearly labelled</li>
            <li>Official court data pending</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-5 text-center text-[12.5px] text-white/45">
        © {new Date().getFullYear()} {APP_NAME} — {APP_TAGLINE}. Not an official Judicial Service of Ghana service.
      </div>
    </footer>
  );
}
