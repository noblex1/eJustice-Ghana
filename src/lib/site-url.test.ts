import { afterEach, describe, expect, it, vi } from "vitest";
import { absoluteUrl, siteUrl } from "./site-url";

describe("siteUrl", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("prefers NEXT_PUBLIC_SITE_URL and strips trailing slashes", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://justice.example.gh/");
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "e-justice-ghana.vercel.app");
    expect(siteUrl()).toBe("https://justice.example.gh");
  });

  it("falls back to Vercel's production domain when no site URL is configured", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "e-justice-ghana.vercel.app");
    vi.stubEnv("VERCEL_URL", "e-justice-ghana-abc123-en-code.vercel.app");
    expect(siteUrl()).toBe("https://e-justice-ghana.vercel.app");
  });

  it("falls back to the deployment URL on previews", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "");
    vi.stubEnv("VERCEL_URL", "e-justice-ghana-abc123-en-code.vercel.app");
    expect(siteUrl()).toBe("https://e-justice-ghana-abc123-en-code.vercel.app");
  });

  it("uses localhost in local development", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "");
    vi.stubEnv("VERCEL_URL", "");
    expect(siteUrl()).toBe("http://localhost:3000");
  });

  it("builds absolute URLs for app paths and passes absolute URLs through", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://e-justice-ghana.vercel.app");
    expect(absoluteUrl("/signin")).toBe("https://e-justice-ghana.vercel.app/signin");
    expect(absoluteUrl("portal/hearings")).toBe(
      "https://e-justice-ghana.vercel.app/portal/hearings",
    );
    expect(absoluteUrl("https://example.com/x")).toBe("https://example.com/x");
  });
});
