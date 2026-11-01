import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  /* News article images arrive from arbitrary news outlets and pass
     through the Next image optimiser. The news API key stays server-side
     (NEWS_API_KEY) — never NEXT_PUBLIC_. */
  images: {
    remotePatterns: [{ protocol: "https", hostname: "**" }],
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
