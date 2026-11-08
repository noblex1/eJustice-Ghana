"use client";

import Link from "next/link";
import Image from "next/image";
import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import { Menu, X, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/", label: "Home" },
  { href: "/courts", label: "Courts" },
  { href: "/news", label: "News" },
  { href: "/contact", label: "Contact" },
  { href: "/hearings", label: "Public hearings" },
];

const LIBRARY_ITEMS = [
  { href: "/library/judgments", label: "Judgments" },
  { href: "/library/case-reports", label: "Case Reports" },
  { href: "/library/laws-of-ghana", label: "Laws of Ghana" },
  { href: "/library/practice-direction", label: "Practice Direction" },
  { href: "/library/case-cards", label: "Case Cards" },
];

const DIRECTORY_ITEMS = [
  { href: "/lawyers", label: "Lawyers" },
  { href: "/judges", label: "Judges" },
  { href: "/law-firms", label: "Law Firms" },
];

export function SiteHeader({ signedIn }: { signedIn: boolean }) {
  const [open, setOpen] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [directoriesOpen, setDirectoriesOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  
  // Timers for delayed closing
  const [libraryCloseTimer, setLibraryCloseTimer] = useState<NodeJS.Timeout | null>(null);
  const [directoriesCloseTimer, setDirectoriesCloseTimer] = useState<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Close all menus when navigation happens (React-recommended
  // "adjust state on prop change" pattern instead of an effect setState).
  const [prevPathname, setPrevPathname] = useState(pathname);
  if (prevPathname !== pathname) {
    setPrevPathname(pathname);
    setOpen(false);
    setLibraryOpen(false);
    setDirectoriesOpen(false);
  }

  const isLibraryActive = pathname.startsWith("/library") || pathname.startsWith("/resources");
  const isDirectoriesActive = pathname.startsWith("/lawyers") || pathname.startsWith("/judges") || pathname.startsWith("/law-firms");

  const handleLibraryMouseEnter = () => {
    if (libraryCloseTimer) {
      clearTimeout(libraryCloseTimer);
      setLibraryCloseTimer(null);
    }
    setLibraryOpen(true);
  };

  const handleLibraryMouseLeave = () => {
    const timer = setTimeout(() => {
      setLibraryOpen(false);
    }, 150);
    setLibraryCloseTimer(timer);
  };

  const handleDirectoriesMouseEnter = () => {
    if (directoriesCloseTimer) {
      clearTimeout(directoriesCloseTimer);
      setDirectoriesCloseTimer(null);
    }
    setDirectoriesOpen(true);
  };

  const handleDirectoriesMouseLeave = () => {
    const timer = setTimeout(() => {
      setDirectoriesOpen(false);
    }, 150);
    setDirectoriesCloseTimer(timer);
  };

  return (
    <header
      className={cn(
        "left-0 right-0 z-40 px-5 py-3 transition-all duration-300 md:px-8",
        scrolled ? "fixed top-0" : "absolute top-0"
      )}
    >
      <div className="rounded-xl border border-gold/30 bg-ink/95 text-white shadow-lg backdrop-blur-sm">
        <div className="flex h-[56px] items-center justify-between px-5 md:px-8">
          {/* Logo - Far Left */}
          <Link href="/" className="flex items-center gap-3" aria-label="eJustice Ghana home">
            <Image
              src="/images/logo.jpeg"
              alt="eJustice Ghana Logo"
              width={40}
              height={40}
              className="h-10 w-10 rounded-md object-cover"
            />
            <span className="leading-tight">
              <span className="block font-display text-[19px] font-medium tracking-tight">
                eJustice <span className="text-gold-bright">Ghana</span>
              </span>
              <span className="block font-label text-[9.5px] font-medium uppercase tracking-[0.28em] text-white/60">
                A connected justice system
              </span>
            </span>
          </Link>

          {/* Desktop nav - Far Right */}
          <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
            {NAV.map((item) => {
              const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "rounded-sm px-3 py-2 font-label text-[12px] font-medium uppercase tracking-[0.1em] text-white/75 transition-colors hover:bg-white/10 hover:text-white",
                    active && "bg-white/10 text-gold-bright",
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
            
            {/* Directories Dropdown */}
            <div 
              className="relative"
              onMouseEnter={handleDirectoriesMouseEnter}
              onMouseLeave={handleDirectoriesMouseLeave}
            >
              <button
                className={cn(
                  "flex items-center gap-1 rounded-sm px-3 py-2 font-label text-[12px] font-medium uppercase tracking-[0.1em] text-white/75 transition-colors hover:bg-white/10 hover:text-white",
                  isDirectoriesActive && "bg-white/10 text-gold-bright",
                )}
              >
                Directories
                <ChevronDown className={cn("size-3 transition-transform duration-200", directoriesOpen && "rotate-180")} aria-hidden />
              </button>
              
              {directoriesOpen && (
                <div 
                  className="absolute right-0 top-full pt-1 w-48"
                  onMouseEnter={handleDirectoriesMouseEnter}
                  onMouseLeave={handleDirectoriesMouseLeave}
                >
                  <div className="rounded-lg border border-gold/30 bg-ink/98 shadow-xl backdrop-blur-sm">
                    <div className="py-2">
                      {DIRECTORY_ITEMS.map((item) => (
                        <Link
                          key={item.href}
                          href={item.href}
                          className="block px-4 py-2.5 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-white/75 transition-colors hover:bg-white/10 hover:text-gold-bright"
                        >
                          {item.label}
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
            
            {/* Library Dropdown */}
            <div 
              className="relative"
              onMouseEnter={handleLibraryMouseEnter}
              onMouseLeave={handleLibraryMouseLeave}
            >
              <button
                className={cn(
                  "flex items-center gap-1 rounded-sm px-3 py-2 font-label text-[12px] font-medium uppercase tracking-[0.1em] text-white/75 transition-colors hover:bg-white/10 hover:text-white",
                  isLibraryActive && "bg-white/10 text-gold-bright",
                )}
              >
                Library
                <ChevronDown className={cn("size-3 transition-transform duration-200", libraryOpen && "rotate-180")} aria-hidden />
              </button>
              
              {libraryOpen && (
                <div 
                  className="absolute right-0 top-full pt-1 w-56"
                  onMouseEnter={handleLibraryMouseEnter}
                  onMouseLeave={handleLibraryMouseLeave}
                >
                  <div className="rounded-lg border border-gold/30 bg-ink/98 shadow-xl backdrop-blur-sm">
                    <div className="py-2">
                      {LIBRARY_ITEMS.map((item) => (
                        <Link
                          key={item.href}
                          href={item.href}
                          className="block px-4 py-2.5 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-white/75 transition-colors hover:bg-white/10 hover:text-gold-bright"
                        >
                          {item.label}
                        </Link>
                      ))}
                      <div className="mx-4 my-2 border-t border-white/10" />
                      <span className="block px-4 py-2 font-label text-[10px] uppercase tracking-[0.12em] text-white/40">
                        More coming soon
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
            
            <span aria-hidden className="mx-2 h-6 w-px bg-white/20" />
            {signedIn ? (
              <Link
                href="/portal"
                className="rounded-md bg-gold px-4 py-2 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-ink shadow-sm transition-all hover:bg-gold-bright hover:shadow-md"
              >
                My account
              </Link>
            ) : (
              <Link
                href="/signin"
                className="rounded-md bg-gold px-4 py-2 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-ink shadow-sm transition-all hover:bg-gold-bright hover:shadow-md"
              >
                Sign in
              </Link>
            )}
          </nav>

          {/* Mobile toggle */}
          <button
            type="button"
            className="grid size-10 place-items-center rounded-md text-white lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
            <span className="sr-only">Toggle menu</span>
          </button>
        </div>

        {/* Mobile nav */}
        {open && (
          <nav id="mobile-nav" aria-label="Mobile" className="border-t border-white/10 px-5 pb-5 pt-3 lg:hidden">
            <ul className="flex flex-col gap-1">
              {NAV.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className="block rounded-sm px-3 py-2.5 font-label text-[13px] font-medium uppercase tracking-[0.1em] text-white/80 hover:bg-white/10 hover:text-white"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
              
              {/* Directories Section */}
              <li>
                <button
                  onClick={() => setDirectoriesOpen(!directoriesOpen)}
                  className="flex w-full items-center justify-between rounded-sm px-3 py-2.5 font-label text-[13px] font-medium uppercase tracking-[0.1em] text-white/80 hover:bg-white/10 hover:text-white"
                >
                  Directories
                  <ChevronDown className={cn("size-4 transition-transform", directoriesOpen && "rotate-180")} aria-hidden />
                </button>
                {directoriesOpen && (
                  <ul className="ml-4 mt-1 space-y-1 border-l border-white/10 pl-3">
                    {DIRECTORY_ITEMS.map((item) => (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          onClick={() => setOpen(false)}
                          className="block rounded-sm px-3 py-2 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-white/60 hover:text-gold-bright"
                        >
                          {item.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
              
              {/* Library Section */}
              <li>
                <button
                  onClick={() => setLibraryOpen(!libraryOpen)}
                  className="flex w-full items-center justify-between rounded-sm px-3 py-2.5 font-label text-[13px] font-medium uppercase tracking-[0.1em] text-white/80 hover:bg-white/10 hover:text-white"
                >
                  Library
                  <ChevronDown className={cn("size-4 transition-transform", libraryOpen && "rotate-180")} aria-hidden />
                </button>
                {libraryOpen && (
                  <ul className="ml-4 mt-1 space-y-1 border-l border-white/10 pl-3">
                    {LIBRARY_ITEMS.map((item) => (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          onClick={() => setOpen(false)}
                          className="block rounded-sm px-3 py-2 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-white/60 hover:text-gold-bright"
                        >
                          {item.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
              
              <li>
                <Link
                  href={signedIn ? "/portal" : "/signin"}
                  onClick={() => setOpen(false)}
                  className="mt-2 block rounded-md bg-gold px-3 py-2.5 text-center font-label text-[12px] font-medium uppercase tracking-[0.08em] text-ink shadow-sm"
                >
                  {signedIn ? "My account" : "Sign in"}
                </Link>
              </li>
            </ul>
          </nav>
        )}
      </div>
    </header>
  );
}
