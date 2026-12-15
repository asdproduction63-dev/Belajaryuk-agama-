import type { Metadata } from "next";
import { Amiri, Fredoka, Plus_Jakarta_Sans } from "next/font/google";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";

// Plus Jakarta Sans: huruf lebar dan jelas di layar HP untuk teks antarmuka.
// Fredoka: huruf membulat untuk judul, senada dengan huruf logo Belajar Yuk.
const sans = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
});

const serif = Fredoka({
  variable: "--font-serif",
  subsets: ["latin"],
  weight: ["500", "600"],
});

// Amiri: naskh klasik untuk nama Arab mapel di kartu katalog.
const arabic = Amiri({
  variable: "--font-arabic",
  subsets: ["arabic"],
  weight: ["400", "700"],
});

export const metadata: Metadata = {
  title: {
    default: "Belajar Yuk",
    template: "%s · Belajar Yuk",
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
        <SiteFooter />
      </body>
    </html>
  );
}
