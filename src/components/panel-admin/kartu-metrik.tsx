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
  // Kartu yang menuntut tindakan admin (mis. pendaftaran menunggu) diberi garis tepi utama.
  sorot?: boolean;
}) {
  const isi = (
    <>
      <span className="block text-sm font-medium text-muted-foreground">
        {label}
      </span>
      <span className="mt-1 block text-4xl font-semibold tabular-nums">
        {nilai}
      </span>
      <span className="mt-2 block text-sm text-muted-foreground">
        {keterangan}
      </span>
    </>
  );
  const gaya = cn(
    "block h-full rounded-xl border bg-card p-4 sm:p-5",
    sorot && nilai > 0 && "border-primary",
  );
  return href ? (
    <Link
      href={href}
      className={cn(gaya, "hover:border-primary hover:bg-secondary/40")}
    >
      {isi}
      <span className="mt-2 block text-sm font-medium text-primary underline underline-offset-4">
        Lihat daftar
      </span>
    </Link>
  ) : (
    <div className={gaya}>{isi}</div>
  );
}
