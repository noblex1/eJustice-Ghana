/**
 * Canonical absolute URL of this deployment, used for links inside
 * transactional emails (welcome, invitations, court notices, reminders)
 * and payment callbacks.
 *
 * Resolution order:
 *   1. NEXT_PUBLIC_SITE_URL (explicit custom domain / production URL)
 *   2. VERCEL_PROJECT_PRODUCTION_URL (Vercel's stable production domain)
 *   3. VERCEL_URL (current deployment URL, e.g. previews)
 *   4. http://localhost:3000 (local development)
 */
function normalizeBase(value: string): string {
  const trimmed = value.trim().replace(/\/+$/, "");
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

export function siteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) return normalizeBase(configured);

  const production = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (production) return normalizeBase(production);

  const deployment = process.env.VERCEL_URL?.trim();
  if (deployment) return normalizeBase(deployment);

  return "http://localhost:3000";
}

/** Turn an app-relative path into a full URL; absolute URLs pass through. */
export function absoluteUrl(pathname: string): string {
  if (/^https?:\/\//i.test(pathname)) return pathname;
  const base = siteUrl();
  return pathname.startsWith("/") ? `${base}${pathname}` : `${base}/${pathname}`;
}
