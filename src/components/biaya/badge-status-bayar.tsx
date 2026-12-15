import { labelStatusBayar, type StatusBayar } from "@/lib/pendaftaran";
import { cn } from "@/lib/utils";

// Badge status satu tagihan: Belum dibayar (merah), Menunggu verifikasi (kuning), Lunas
// (hijau). Warna selalu dipasangkan dengan simbol dan teks, jadi status tetap terbaca tanpa
// membedakan warna. Kontras teks: 5,2:1 / 7,8:1 / 7,8:1 terhadap latar badge (WCAG AA).
// Dipakai Kelas Saya (murid) dan nanti verifikasi pembayaran di Panel Admin.
const gaya: Record<StatusBayar, { kelas: string; simbol: string }> = {
  belum_bayar: {
    kelas: "bg-destructive/10 text-destructive ring-1 ring-destructive/30",
    simbol: "!",
  },
  menunggu_verifikasi: {
    kelas: "bg-accent text-accent-foreground",
    simbol: "…",
  },
  lunas: { kelas: "bg-primary text-primary-foreground", simbol: "✓" },
};

// Arti setiap status, untuk keterangan di halaman (mis. bagian "Arti setiap status").
export const keteranganStatusBayar: Record<StatusBayar, string> = {
  belum_bayar: "Tagihan sudah dibuat admin dan belum dibayar.",
  menunggu_verifikasi: "Pembayaran sudah dikirim dan sedang diperiksa admin.",
  lunas: "Pembayaran sudah diterima dan dicatat admin.",
};

export function BadgeStatusBayar({
  status,
  ukuran = "biasa",
  className,
}: {
  status: StatusBayar;
  // "ringkas" untuk tabel dan baris yang padat.
  ukuran?: "biasa" | "ringkas";
  className?: string;
}) {
  const { kelas, simbol } = gaya[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md font-semibold whitespace-nowrap",
        ukuran === "ringkas" ? "px-1.5 py-px text-xs" : "px-2 py-0.5 text-sm",
        kelas,
        className,
      )}
    >
      <span aria-hidden>{simbol}</span>
      {labelStatusBayar[status]}
    </span>
  );
}
