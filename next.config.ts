import type { NextConfig } from "next";

/**
 * OutbreakLens is a static export (`out/`). All data comes from CDC open data in the browser,
 * or from the weekly JSON snapshots in public/data. There is no OutbreakLens server.
 */
const nextConfig: NextConfig = {
  output: "export",
  // Emit `route/index.html` so every static host serves clean URLs without rewrite rules.
  trailingSlash: true,
  images: { unoptimized: true },
  reactStrictMode: true,
  poweredByHeader: false,
};

export default nextConfig;
