import Link from "next/link";
import Image from "next/image";
import { APP_NAME, APP_TAGLINE } from "@/lib/constants";

const PUBLIC_LINKS = [
  { href: "/courts", label: "Court directory" },
  { href: "/lawyers", label: "Lawyers directory" },
  { href: "/hearings", label: "Public hearings" },
  { href: "/news", label: "Legal news" },
  { href: "/resources", label: "Legal resources" },
  { href: "/contact", label: "Contact us" },
];

const LIBRARY_LINKS = [
  { href: "/library/judgments", label: "Judgments" },
  { href: "/library/case-reports", label: "Case reports" },
  { href: "/library/laws-of-ghana", label: "Laws of Ghana" },
  { href: "/library/practice-direction", label: "Practice directions" },
  { href: "/library/case-cards", label: "Case cards" },
  { href: "/resources/fees", label: "Court fees (C.I. 86)" },
  { href: "/resources/e-forms", label: "Judicial Service e-forms" },
  { href: "/courts/codes", label: "Regional court codes" },
];

const PLATFORM_LINKS = [
  { href: "/signin", label: "Sign in" },
  { href: "/portal", label: "Secure portal" },
  { href: "/portal/cases/new", label: "File a case" },
  { href: "/hearings", label: "Track hearings" },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-ink-deep text-white/70">
      {/* Brand masthead */}
      <div className="mx-auto max-w-7xl border-b border-white/10 px-5 py-14 md:px-12">
        <div className="flex items-start justify-between gap-10 max-w-3xl">
          <div>
            <p className="flex items-center gap-3">
              <Image
                src="/images/logo.jpeg"
                alt="eJustice Ghana Logo"
                width={40}
                height={40}
                className="h-10 w-10 rounded-md object-cover ring-1 ring-white/15"
              />
              <span className="leading-tight">
                <span className="block font-display text-xl font-medium text-white">
                  eJustice <span className="text-gold-bright">Ghana</span>
                </span>
                <span className="block font-label text-[9.5px] font-medium uppercase tracking-[0.28em] text-white/50">
                  {APP_TAGLINE}
                </span>
              </span>
            </p>
            <p className="mt-5 max-w-md text-sm leading-relaxed text-white/60">
              {APP_NAME} — a comprehensive digital justice platform connecting
              courts, legal professionals, and citizens across Ghana.
              Enterprise-grade security and complete auditability throughout.
            </p>
          </div>
        </div>
      </div>

      {/* Link columns */}
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-12 sm:grid-cols-2 md:grid-cols-3 md:px-12 lg:grid-cols-4">
        <nav aria-label="Footer — public portal">
          <p className="font-label text-[11px] font-medium uppercase tracking-[0.18em] text-gold-bright">
            Public Portal
          </p>
          <ul className="mt-4 flex flex-col gap-2.5 text-sm">
            {PUBLIC_LINKS.map((l) => (
              <li key={l.href}>
                <Link className="text-white/65 transition-colors hover:text-white" href={l.href}>
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Footer — library">
          <p className="font-label text-[11px] font-medium uppercase tracking-[0.18em] text-gold-bright">
            Library
          </p>
          <ul className="mt-4 flex flex-col gap-2.5 text-sm">
            {LIBRARY_LINKS.map((l) => (
              <li key={l.href}>
                <Link className="text-white/65 transition-colors hover:text-white" href={l.href}>
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Footer — platform">
          <p className="font-label text-[11px] font-medium uppercase tracking-[0.18em] text-gold-bright">
            Platform
          </p>
          <ul className="mt-4 flex flex-col gap-2.5 text-sm">
            {PLATFORM_LINKS.map((l) => (
              <li key={l.href}>
                <Link className="text-white/65 transition-colors hover:text-white" href={l.href}>
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <p className="font-label text-[11px] font-medium uppercase tracking-[0.18em] text-gold-bright">
            Contact
          </p>
          <ul className="mt-4 flex flex-col gap-2.5 text-sm text-white/65">
            <li>
              <Link className="transition-colors hover:text-white" href="/contact">
                General enquiries
              </Link>
            </li>
            <li>
              <Link className="transition-colors hover:text-white" href="/signin">
                Professional support
              </Link>
            </li>
          </ul>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 border-t border-white/10 px-5 py-5 md:px-12">
        <p className="text-[12.5px] text-white/45">
          © {new Date().getFullYear()} {APP_NAME} — {APP_TAGLINE}
        </p>
        <p className="font-label text-[10.5px] uppercase tracking-[0.14em] text-white/35">
          Secure · Audited · Independent
        </p>
      </div>
    </footer>
  );
}
