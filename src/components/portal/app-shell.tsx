"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Bell, ChevronDown, Menu, UserRound, X } from "lucide-react";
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
  user: { fullName: string; role: string; roleLabel?: string; courtName?: string };
  items: NavItem[];
  adminItems?: NavItem[];
  unread: number;
  signOut: React.ReactNode;
  /** Full-width banner above the content (e.g. forced password change). */
  banner?: { tone: "warn"; text: string };
  children: React.ReactNode;
}) {
  const [navPath, setNavPath] = useState<string | null>(null);
  const [accountPath, setAccountPath] = useState<string | null>(null);
  const accountRef = useRef<HTMLDivElement>(null);
  const accountButtonRef = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();

  /* Menus remember the route they were opened on, so navigating anywhere
   * closes them without an effect that would cascade renders. */
  const open = navPath === pathname;
  const accountOpen = accountPath === pathname;
  const closeAccount = () => setAccountPath(null);

  /* Account menu: dismiss on outside click or Escape (returning focus to
   * the trigger), the behaviour people expect from a profile menu. */
  useEffect(() => {
    if (!accountOpen) return;
    const dismiss = (event: MouseEvent | TouchEvent) => {
      if (accountRef.current && !accountRef.current.contains(event.target as Node)) {
        setAccountPath(null);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setAccountPath(null);
        accountButtonRef.current?.focus();
      }
    };
    document.addEventListener("mousedown", dismiss);
    document.addEventListener("touchstart", dismiss);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", dismiss);
      document.removeEventListener("touchstart", dismiss);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [accountOpen]);

  const initials = user.fullName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("");
  const roleLabel = user.roleLabel ?? ROLE_LABELS[user.role] ?? user.role;

  return (
    <div className="flex min-h-screen flex-col">
      {/* Top bar — brand left, notifications + account menu right. The
          sign-out action lives inside the account menu so the bar stays
          calm on small screens. */}
      <header className="sticky top-0 z-40 border-b border-gold/30 bg-ink">
        <div className="flex h-16 items-center justify-between gap-2 px-3 sm:px-4 md:px-6">
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-2.5">
            <button
              type="button"
              className="grid size-10 shrink-0 place-items-center rounded-md text-white/85 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/60 lg:hidden"
              aria-expanded={open}
              aria-controls="portal-nav"
              onClick={() => setNavPath(open ? null : pathname)}
            >
              {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
              <span className="sr-only">Toggle navigation</span>
            </button>
            <Link
              href="/portal"
              className="flex min-w-0 items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/60 sm:gap-2.5"
              aria-label="eJustice Ghana portal home"
            >
              <span className="grid size-8 shrink-0 place-items-center overflow-hidden rounded-md bg-white ring-1 ring-white/25 sm:size-9">
                <Image
                  src="/images/logo.jpeg"
                  alt=""
                  width={36}
                  height={36}
                  className="size-full object-contain"
                />
              </span>
              <span className="whitespace-nowrap font-display text-[15px] font-medium leading-none tracking-tight text-white sm:text-[17px]">
                eJustice <span className="text-gold-bright">Ghana</span>
              </span>
            </Link>
          </div>

          <div className="flex shrink-0 items-center gap-0 sm:gap-1">
            <Link
              href="/portal/notifications"
              className="relative grid size-10 place-items-center rounded-md text-white/85 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/60"
              aria-label={unread ? `Notifications — ${unread} unread` : "Notifications"}
            >
              <Bell className="size-[19px]" strokeWidth={1.75} aria-hidden />
              {unread > 0 && (
                <span className="absolute right-1 top-1 grid min-w-4 place-items-center rounded-full bg-gold px-1 text-[10px] font-medium leading-4 text-ink">
                  {unread > 9 ? "9+" : unread}
                </span>
              )}
            </Link>

            <div ref={accountRef} className="relative">
              <button
                ref={accountButtonRef}
                type="button"
                onClick={() => setAccountPath(accountOpen ? null : pathname)}
                aria-haspopup="menu"
                aria-expanded={accountOpen}
                aria-controls="portal-account-menu"
                className={cn(
                  "flex items-center gap-2 rounded-md p-1 transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/60 sm:pr-1.5",
                  accountOpen && "bg-white/10",
                )}
              >
                <span
                  aria-hidden
                  className="grid size-9 place-items-center rounded-full border border-gold/40 bg-ink-deep font-label text-[12px] font-medium text-gold-bright"
                >
                  {initials}
                </span>
                <span className="hidden text-right leading-tight md:block">
                  <span className="block max-w-40 truncate text-[13.5px] font-medium text-white">
                    {user.fullName}
                  </span>
                  <span className="block font-label text-[10px] uppercase tracking-[0.14em] text-white/55">
                    {roleLabel}
                  </span>
                  {user.courtName && (
                    <span className="mt-0.5 block max-w-44 truncate text-[11px] text-white/45">
                      {user.courtName}
                    </span>
                  )}
                </span>
                <ChevronDown
                  className={cn(
                    "size-4 shrink-0 text-white/60 transition-transform duration-150",
                    accountOpen && "rotate-180",
                  )}
                  aria-hidden
                />
                <span className="sr-only">Account menu</span>
              </button>

              {accountOpen && (
                <div
                  id="portal-account-menu"
                  role="menu"
                  aria-label="Account"
                  className="absolute right-0 top-full z-50 mt-2 w-64 max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-xl border border-line bg-white text-ink shadow-xl"
                >
                  <div className="border-b border-line bg-paper-shade/60 px-4 py-3">
                    <p className="truncate text-[13.5px] font-semibold">{user.fullName}</p>
                    <p className="mt-0.5 font-label text-[10px] uppercase tracking-[0.14em] text-muted">
                      {roleLabel}
                    </p>
                    {user.courtName && (
                      <p className="mt-1 truncate text-[12px] text-muted">{user.courtName}</p>
                    )}
                  </div>
                  <Link
                    role="menuitem"
                    href="/portal/profile"
                    onClick={closeAccount}
                    className="flex items-center gap-2.5 px-4 py-3 text-[13px] font-medium transition-colors hover:bg-paper focus-visible:bg-paper focus-visible:outline-none"
                  >
                    <UserRound className="size-4 text-muted" aria-hidden />
                    View profile
                  </Link>
                  <div role="none" className="border-t border-line">
                    {signOut}
                  </div>
                </div>
              )}
            </div>
          </div>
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
          <NavList list={items} onNavigate={() => setNavPath(null)} />
          {adminItems && adminItems.length > 0 && (
            <NavList
              list={adminItems}
              heading="Administration"
              onNavigate={() => setNavPath(null)}
            />
          )}
          <div className="mt-auto px-4 text-[11.5px] leading-relaxed text-white/40">
            Signed-in access only. All actions are authorised server-side.
          </div>
        </nav>
        {open && <div aria-hidden className="fixed inset-0 top-16 z-20 bg-ink/60 lg:hidden" onClick={() => setNavPath(null)} />}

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
