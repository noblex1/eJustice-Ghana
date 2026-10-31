import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-5 text-center">
      <p className="font-label text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">
        Not found
      </p>
      <h1 className="font-display text-4xl font-medium tracking-tight text-ink">
        This page does not exist
      </h1>
      <p className="max-w-md text-[15px] leading-relaxed text-muted">
        The page you were looking for may have been moved, or you may not have access
        to it. Confidential case pages are only visible to authorised users.
      </p>
      <Link
        href="/"
        className="mt-2 inline-flex h-10 items-center rounded-md bg-ink px-5 font-label text-[12px] font-semibold uppercase tracking-[0.08em] text-white hover:bg-ink-raise"
      >
        Return to the public portal
      </Link>
    </div>
  );
}
