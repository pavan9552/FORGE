import type { NextConfig } from "next";

// PWA: the offline service worker is hand-written in public/sw.js and
// registered by <ServiceWorkerRegister /> (production only). The previous
// next-pwa wrapper never produced a worker because it is a webpack plugin and
// this project builds with Turbopack.
const nextConfig: NextConfig = {
  cacheComponents: true,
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
