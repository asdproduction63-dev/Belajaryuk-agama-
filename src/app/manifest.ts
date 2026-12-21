import type { MetadataRoute } from "next";

// Manifest PWA: membuat Belajar Yuk bisa dipasang di layar utama HP dan terbuka tanpa
// bilah alamat browser. Ikon maskable berlatar penuh supaya tidak terpotong di Android.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Belajar Yuk",
    short_name: "Belajar Yuk",
    description:
      "Daftar mapel agama, ustad pengampu, dan kelas online maupun privat di rumah.",
    lang: "id",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#faf8f3",
    theme_color: "#12234a",
    icons: [
      { src: "/pwa/ikon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/pwa/ikon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/pwa/ikon-maskable-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/pwa/ikon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
