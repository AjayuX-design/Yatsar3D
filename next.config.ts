import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Product photos are served from Shopify's CDN.
  // Fewer image widths keep the page HTML small. Shopify image links carry a version (?v=), so a long cache is safe.
  images: {
    remotePatterns: [{ protocol: "https", hostname: "cdn.shopify.com" }],
    deviceSizes: [640, 828, 1200, 1920],
    imageSizes: [64, 128, 256, 384],
    minimumCacheTTL: 2592000,
  },
  /* config options here */
  cacheComponents: true,
  // Custom order photos travel with the form, so actions need room. Vercel allows 4.5 MB per request.
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  partialPrefetching: true,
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
