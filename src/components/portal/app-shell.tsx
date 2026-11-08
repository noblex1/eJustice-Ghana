"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { Menu, X, Bell } from "lucide-react";
import { cn } from "@/lib/utils";
import { ROLE_LABELS } from "@/lib/constants";

export interface NavItem {
  href: string;
  label: string;
  badge?: number;
}

function NavList({
  list,
  heading,
  onNavigate,
}: {
  list: NavItem[];
  heading?: string;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const isActive = (href: string) =>
    href === "/portal" ? pathname === "/portal" : pathname.startsWith(href);
  return (
    <div>
      {heading && (
        <p className="px-4 pb-2 font-label text-[10px] font-medium uppercase tracking-[0.2em] text-white/40">
          {heading}
        </p>
      )}
      <ul className="flex flex-col gap-0.5">
        {list.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              onClick={onNavigate}
              className={cn(
                "flex items-center justify-between rounded-sm px-4 py-2.5 text-left font-label text-[12px] font-medium uppercase tracking-[0.08em] transition-colors",
                isActive(item.href)
                  ? "bg-white/10 text-gold-bright"
                  : "text-white/70 hover:bg-white/5 hover:text-white",
              )}
            >
              {item.label}
              {item.badge ? (
                <span className="ml-2 inline-flex min-w-5 justify-center rounded-full bg-gold px-1.5 text-[11px] font-medium text-ink">
                  {item.badge}
                </span>
              ) : null}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function AppShell({
  user,
  items,
  adminItems,
  unread,
  signOut,
  banner,
  children,
}: {
  user: { fullName: string; role: string };
  items: NavItem[];
  adminItems?: NavItem[];
  unread: number;
  signOut: React.ReactNode;
  /** Full-width banner above the content (e.g. forced password change). */
  banner?: { tone: "warn"; text: string };
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col">
      {/* Top bar */}
      <header className="sticky top-0 z-40 flex h-16 items-center justify-between gap-4 border-b border-gold/30 bg-ink px-4 md:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            className="grid size-9 place-items-center rounded-md text-white lg:hidden"
            aria-expanded={open}
            aria-controls="portal-nav"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
            <span className="sr-only">Toggle navigation</span>
          </button>
          <Link href="/portal" className="flex items-center gap-2.5" aria-label="eJustice Ghana portal">
            <Image
              src="/images/logo.jpeg"
              alt="eJustice Ghana Logo"
              width={20}
              height={20}
              className="h-5 w-5 rounded object-cover"
            />
            <span className="font-display text-[17px] font-medium tracking-tight text-white">
              eJustice <span className="text-gold-bright">Ghana</span>
            </span>
          </Link>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/portal/notifications"
            className="relative grid size-9 place-items-center rounded-md text-white/80 hover:bg-white/10 hover:text-white"
            aria-label={unread ? `Notifications — ${unread} unread` : "Notifications"}
          >
            <Bell className="size-[18px]" strokeWidth={1.75} aria-hidden />
            {unread > 0 && (
              <span className="absolute -right-0.5 -top-0.5 grid min-w-4 place-items-center rounded-full bg-gold px-1 text-[10px] font-medium text-ink">
                {unread}
              </span>
            )}
          </Link>
          <div className="hidden text-right leading-tight md:block">
            <p className="text-[13.5px] font-medium text-white">{user.fullName}</p>
            <p className="font-label text-[10px] uppercase tracking-[0.14em] text-white/55">
              {ROLE_LABELS[user.role] ?? user.role}
            </p>
          </div>
          <span aria-hidden className="grid size-9 place-items-center rounded-full border border-gold/40 bg-ink-deep font-label text-[12px] font-medium text-gold-bright">
            {user.fullName.split(/\s+/).slice(0, 2).map((p) => p[0]).join("")}
          </span>
          {signOut}
        </div>
      </header>

      <div className="flex flex-1">
        {/* Sidebar */}
        <nav
          id="portal-nav"
          aria-label="Portal"
          className={cn(
            "fixed inset-y-0 left-0 top-16 z-30 w-64 flex-col gap-6 overflow-y-auto bg-ink-deep px-2 py-6 lg:flex",
            open ? "flex" : "hidden",
          )}
        >
          <NavList list={items} onNavigate={() => setOpen(false)} />
          {adminItems && adminItems.length > 0 && (
            <NavList
              list={adminItems}
              heading="Administration"
              onNavigate={() => setOpen(false)}
            />
          )}
          <div className="mt-auto px-4 text-[11.5px] leading-relaxed text-white/40">
            Signed-in access only. All actions are authorised server-side.
          </div>
        </nav>
        {open && <div aria-hidden className="fixed inset-0 top-16 z-20 bg-ink/60 lg:hidden" onClick={() => setOpen(false)} />}

        {/* Content */}
        <main id="main-content" className="min-w-0 flex-1 bg-paper px-4 py-8 md:px-10 md:py-10">
          {banner && banner.tone === "warn" && (
            <div role="alert" className="mx-auto mb-6 max-w-4xl rounded-lg border border-gold/50 bg-gold/15 px-4 py-3 text-[13.5px] font-medium text-ink">
              {banner.text}
            </div>
          )}
          <div className="mx-auto max-w-4xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
