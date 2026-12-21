import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // Hanya untuk dev server: host lain (mis. IP jaringan lokal untuk uji di HP) yang boleh
  // memuat berkas dev Next.js. Dipisah koma, contoh: ALLOWED_DEV_ORIGINS=192.168.1.66
  allowedDevOrigins: (process.env.ALLOWED_DEV_ORIGINS ?? "")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean),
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
