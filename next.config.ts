import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  /* News article images arrive from arbitrary news outlets and pass
     through the Next image optimiser. The news API key stays server-side
     (NEWS_API_KEY) — never NEXT_PUBLIC_. */
  images: {
    remotePatterns: [{ protocol: "https", hostname: "**" }],
  },
  /* Set as part of the Next.js 16.4.3 → 16.4.6 security upgrade. */
  experimental: {
    agentUpgrade: "security",
    /* Server Actions default to a 1 MB request body, which rejected filings
       with an attachment (HTTP 413). 4.4 MB leaves headroom under Vercel's
       4.5 MB function request-body limit while MAX_UPLOAD_BYTES (4 MB)
       caps the actual file and multipart overhead stays small. */
    serverActions: {
      bodySizeLimit: "4400kb",
    },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
