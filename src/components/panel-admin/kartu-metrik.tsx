import Link from "next/link";
import { cn } from "@/lib/utils";

// Satu kartu angka di Ringkasan admin: label, angka, dan satu keterangan yang dihitung dari
// data (bukan tren). Bila "href" diisi, kartu menjadi tautan ke daftar yang perlu ditindak.
export function KartuMetrik({
  label,
  nilai,
  keterangan,
  href,
  sorot = false,
}: {
  label: string;
  nilai: number;
  keterangan: string;
  href?: string;
  // Kartu yang menuntut tindakan admin (mis. pendaftaran menunggu). Selama masih ada yang
  // menunggu, kartu ini diisi navy dengan angka emas: titik fokus halaman Ringkasan.
  sorot?: boolean;
}) {
  const fokus = sorot && nilai > 0;
  const isi = (
    <>
      <span
        className={cn(
          "block text-sm font-medium",
          fokus ? "text-header-foreground/85" : "text-muted-foreground",
        )}
      >
        {label}
      </span>
      <span
        className={cn(
          "mt-1 block font-heading text-5xl font-semibold tabular-nums",
          fokus ? "text-accent" : "text-primary",
        )}
      >
        {nilai}
      </span>
      <span
        className={cn(
          "mt-2 block text-sm",
          fokus ? "text-header-foreground/85" : "text-muted-foreground",
        )}
      >
        {keterangan}
      </span>
    </>
  );
  const gaya = cn(
    "block h-full rounded-2xl border p-4 sm:p-5",
    fokus ? "border-header bg-header text-header-foreground" : "bg-card",
  );
  return href ? (
    <Link href={href} className={cn(gaya, "kartu-angkat")}>
      {isi}
      <span
        className={cn(
          "mt-3 block text-sm font-semibold underline underline-offset-4",
          fokus ? "text-header-foreground decoration-accent" : "text-primary",
        )}
      >
        Lihat daftar
      </span>
    </Link>
  ) : (
    <div className={gaya}>{isi}</div>
  );
}
