import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";

type Jejak = { href: string; label: string };

// Kepala setiap halaman: pita navy yang menyambung dari header (lihat .kepala-halaman di
// globals.css). Dipasang sebagai anak pertama <main> yang memakai py-8 sm:py-10; margin
// negatif di atas menempelkannya ke header.
export function KepalaHalaman({
  judul,
  deskripsi,
  label,
  jejak,
  halamanIni,
  media,
  aksi,
  children,
  className,
}: {
  judul: ReactNode;
  deskripsi?: ReactNode;
  // Teks kecil di atas judul yang memberi konteks (mis. "Panel Admin"), bukan pengulang judul.
  label?: ReactNode;
  // Jejak halaman: tautan ke halaman induk, lalu nama halaman ini (halamanIni).
  jejak?: Jejak[];
  halamanIni?: string;
  // Di kiri judul, mis. inisial ustad.
  media?: ReactNode;
  // Di kanan judul pada layar lebar, mis. tombol tambah.
  aksi?: ReactNode;
  // Di bawah deskripsi, mis. kotak pencarian katalog.
  children?: ReactNode;
  className?: string;
}) {
  return (
    <header
      className={cn(
        "kepala-halaman -mt-8 mb-8 pt-7 pb-12 sm:-mt-10 sm:mb-10 sm:pt-10 sm:pb-16",
        className,
      )}
    >
      {jejak && jejak.length > 0 && (
        <nav aria-label="Jejak halaman" className="anim-naik mb-5 text-sm">
          <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-header-foreground/80">
            {jejak.map((j) => (
              <li key={j.href} className="flex items-center gap-2">
                <Link
                  href={j.href}
                  className="-mx-1 inline-flex min-h-8 items-center rounded px-1 underline decoration-header-foreground/40 underline-offset-4 hover:text-header-foreground hover:decoration-accent"
                >
                  {j.label}
                </Link>
                <span aria-hidden className="text-header-foreground/50">
                  /
                </span>
              </li>
            ))}
            {halamanIni && (
              <li aria-current="page" className="text-header-foreground">
                {halamanIni}
              </li>
            )}
          </ol>
        </nav>
      )}

      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div className="flex min-w-0 items-start gap-4 sm:gap-5">
          {media && (
            <div className="anim-naik shrink-0" style={{ "--urutan": 0 } as CSSProperties}>
              {media}
            </div>
          )}
          <div className="min-w-0 max-w-2xl">
            {label && (
              <p
                className="anim-naik mb-1 font-medium text-accent"
                style={{ "--urutan": 0 } as CSSProperties}
              >
                {label}
              </p>
            )}
            <h1
              className="anim-naik text-[2rem] leading-tight font-semibold break-words sm:text-5xl"
              style={{ "--urutan": 1 } as CSSProperties}
            >
              {judul}
            </h1>
            {deskripsi && (
              <div
                className="anim-naik mt-3 text-base text-header-foreground/85 sm:mt-4 sm:text-lg"
                style={{ "--urutan": 2 } as CSSProperties}
              >
                {deskripsi}
              </div>
            )}
          </div>
        </div>
        {aksi && (
          <div
            className="anim-naik shrink-0"
            style={{ "--urutan": 3 } as CSSProperties}
          >
            {aksi}
          </div>
        )}
      </div>

      {children && (
        <div
          className="anim-naik mt-7"
          style={{ "--urutan": 3 } as CSSProperties}
        >
          {children}
        </div>
      )}
    </header>
  );
}

// Tombol di atas pita navy: emas, satu-satunya aksen terang di kepala halaman.
export const kelasTombolKepala =
  "inline-flex min-h-11 items-center justify-center rounded-lg bg-accent px-5 font-semibold text-accent-foreground hover:bg-[#f2cf72] hover:shadow-[0_8px_20px_-10px_rgb(235_193_90/0.8)]";
