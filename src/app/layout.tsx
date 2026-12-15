import type { Metadata } from "next";
import { Amiri, Lora, Plus_Jakarta_Sans } from "next/font/google";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";

// Plus Jakarta Sans: huruf lebar dan jelas di layar HP untuk teks antarmuka.
// Lora: serif hangat untuk judul, memberi nuansa lembaga pengajian, bukan aplikasi teknologi.
const sans = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
});

const serif = Lora({
  variable: "--font-serif",
  subsets: ["latin"],
});

// Amiri: naskh klasik untuk nama Arab mapel di kartu katalog.
const arabic = Amiri({
  variable: "--font-arabic",
  subsets: ["arabic"],
  weight: ["400", "700"],
});

export const metadata: Metadata = {
  title: {
    default: "Akademi Islam",
    template: "%s · Akademi Islam",
  },
  description:
    "Daftar mapel agama, ustad pengampu, dan kelas online maupun privat di rumah.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${sans.variable} ${serif.variable} ${arabic.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <SiteHeader />
        {children}
      </body>
    </html>
  );
}
