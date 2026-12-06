import path from "node:path";

import type { NextConfig } from "next";

import { BASE_PATH as ADMIN_BASE_PATH } from "../admin/base-path";
import { deployUrlEnv } from "../../packages/core/lib/deploy-url";

type RemotePattern = NonNullable<NonNullable<NextConfig["images"]>["remotePatterns"]>[number];

// Images come from the backend's file storage: PocketBase files or Supabase Storage.
function imageHosts(): RemotePattern[] {
  const patterns: RemotePattern[] = [];
  const pocketbase = new URL(process.env.NEXT_PUBLIC_POCKETBASE_URL ?? "http://127.0.0.1:8090");
  // Object form (not new URL()) so any ?thumb= query string is allowed.
  patterns.push({
    protocol: pocketbase.protocol === "https:" ? "https" : "http",
    hostname: pocketbase.hostname,
    port: pocketbase.port,
    pathname: "/api/files/**",
  });
  if (process.env.NEXT_PUBLIC_SUPABASE_URL) {
    const supabase = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL);
    patterns.push({ protocol: "https", hostname: supabase.hostname, pathname: "/storage/v1/**" });
  }
  return patterns;
}

// The store's and the admin's public addresses (see deploy-url.ts).
const deploy_urls = deployUrlEnv(ADMIN_BASE_PATH);

const next_config: NextConfig = {
  env: deploy_urls,
  // cacheComponents stays off: auth guards in layouts read cookies before any Suspense
  // boundary (style guide §5, hard rule 16), which Cache Components rejects.
  reactCompiler: true,
  experimental: {
    // Product images (max 10 MB each) are uploaded one per action call.
    serverActions: { bodySizeLimit: "12mb" },
    proxyClientMaxBodySize: "12mb",
  },
  images: {
    // The Vercel Services deployment returns 404 for the image optimizer routes.
    unoptimized: process.env.VERCEL === "1",
    remotePatterns: imageHosts(),
    // Local PocketBase runs on 127.0.0.1, which next/image blocks by default.
    dangerouslyAllowLocalIP: process.env.NODE_ENV !== "production",
  },
  async headers() {
    // The theme editor shows the draft in an iframe: only the admin app may frame that page.
    const admin_origin = new URL(deploy_urls.NEXT_PUBLIC_ADMIN_URL ?? "http://localhost:3001").origin;
    return [
      {
        source: "/:lang/theme-preview/:token",
        headers: [
          { key: "Content-Security-Policy", value: `frame-ancestors 'self' ${admin_origin}` },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Cache-Control", value: "no-store" },
        ],
      },
    ];
  },
  turbopack: {
    // Monorepo root: the app imports shared code from packages/.
    root: path.join(import.meta.dirname, "../.."),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default next_config;
