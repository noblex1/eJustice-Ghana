"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Scale, Menu, X, Bell } from "lucide-react";
import { cn } from "@/lib/utils";
import { ROLE_LABELS } from "@/lib/constants";

export interface NavItem {
  href: string;
  label: string;
  badge?: number;
}

function NavList({ list, heading }: { list: NavItem[]; heading?: string }) {
  const pathname = usePathname();
  const isActive = (href: string) =>
    href === "/portal" ? pathname === "/portal" : pathname.startsWith(href);
  return (
    <div>
      {heading && (
        <p className="px-4 pb-2 font-label text-[10px] font-semibold uppercase tracking-[0.2em] text-white/40">
          {heading}
        </p>
      )}
      <ul className="flex flex-col gap-0.5">
        {list.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              className={cn(
                "flex items-center justify-between rounded-sm px-4 py-2.5 text-left font-label text-[12px] font-medium uppercase tracking-[0.08em] transition-colors",
                isActive(item.href)
                  ? "bg-white/10 text-gold-bright"
                  : "text-white/70 hover:bg-white/5 hover:text-white",
              )}
            >
              {item.label}
              {item.badge ? (
                <span className="ml-2 inline-flex min-w-5 justify-center rounded-full bg-gold px-1.5 text-[11px] font-bold text-ink">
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
  children,
}: {
  user: { fullName: string; role: string };
  items: NavItem[];
  adminItems?: NavItem[];
  unread: number;
  signOut: React.ReactNode;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  const isActive = (href: string) =>
    href === "/portal" ? pathname === "/portal" : pathname.startsWith(href);

  const Nav = ({ list, heading }: { list: NavItem[]; heading?: string }) => (
    <div>
      {heading && (
        <p className="px-4 pb-2 font-label text-[10px] font-semibold uppercase tracking-[0.2em] text-white/40">
          {heading}
        </p>
      )}
      <ul className="flex flex-col gap-0.5">
        {list.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              onClick={() => setOpen(false)}
              className={cn(
                "flex items-center justify-between rounded-sm px-4 py-2.5 text-left font-label text-[12px] font-medium uppercase tracking-[0.08em] transition-colors",
                isActive(item.href)
                  ? "bg-white/10 text-gold-bright"
                  : "text-white/70 hover:bg-white/5 hover:text-white",
              )}
            >
              {item.label}
              {item.badge ? (
                <span className="ml-2 inline-flex min-w-5 justify-center rounded-full bg-gold px-1.5 text-[11px] font-bold text-ink">
                  {item.badge}
                </span>
              ) : null}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );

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
            <Scale className="size-5 text-gold-bright" strokeWidth={1.75} aria-hidden />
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
              <span className="absolute -right-0.5 -top-0.5 grid min-w-4 place-items-center rounded-full bg-gold px-1 text-[10px] font-bold text-ink">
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
          <span aria-hidden className="grid size-9 place-items-center rounded-full border border-gold/40 bg-ink-deep font-label text-[12px] font-bold text-gold-bright">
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
          <Nav list={items} />
          {adminItems && adminItems.length > 0 && (
            <Nav list={adminItems} heading="Administration" />
          )}
          <div className="mt-auto px-4 text-[11.5px] leading-relaxed text-white/40">
            Signed-in access only. All actions are authorised server-side.
          </div>
        </nav>
        {open && <div aria-hidden className="fixed inset-0 top-16 z-20 bg-ink/60 lg:hidden" onClick={() => setOpen(false)} />}

        {/* Content */}
        <main id="main-content" className="min-w-0 flex-1 bg-paper px-4 py-8 md:px-10 md:py-10">
          <div className="mx-auto max-w-4xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
