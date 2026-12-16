import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  // Only the image build sets it: ci typechecks the same files beside it,
  // and no image is promoted unless that passed.
  typescript: { ignoreBuildErrors: process.env.SKIP_TYPECHECK === "1" },
  // Every response: no Referer, so a query-string token never leaves the site.
  // No page is meant to be framed.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
        ],
      },
      // Pages that carry or act on a ?token= are never stored.
      ...["/invite", "/confirm", "/status/:path*"].map((source) => ({
        source,
        headers: [{ key: "Cache-Control", value: "no-store" }],
      })),
    ]
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
}

export default nextConfig
