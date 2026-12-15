import {
  labelStatusPendaftaran,
  type StatusPendaftaran,
} from "@/lib/pendaftaran";
import { cn } from "@/lib/utils";

// Warna dipasangkan dengan simbol agar status tetap terbaca tanpa membedakan warna.
const gaya: Record<StatusPendaftaran, { kelas: string; simbol: string }> = {
  disetujui: { kelas: "bg-primary text-primary-foreground", simbol: "✓" },
  menunggu: { kelas: "bg-accent text-accent-foreground", simbol: "…" },
  ditolak: {
    kelas: "bg-destructive/10 text-destructive ring-1 ring-destructive/30",
    simbol: "✕",
  },
  selesai: {
    kelas: "bg-muted text-muted-foreground ring-1 ring-border",
    simbol: "■",
  },
};

export const keteranganStatus: Record<StatusPendaftaran, string> = {
  menunggu: "Pendaftaran sudah masuk dan sedang diperiksa admin atau ustad.",
  disetujui:
    "Anda resmi terdaftar. Jadwal dan tautan meeting tampil di kartu kelas.",
  ditolak:
    "Pendaftaran tidak bisa diterima; alasannya tertulis di kartu kelas.",
  selesai: "Kelas sudah berlangsung dan tersimpan sebagai riwayat.",
};

export function LabelStatus({
  status,
  className,
}: {
  status: StatusPendaftaran;
  className?: string;
}) {
  const { kelas, simbol } = gaya[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-sm font-semibold whitespace-nowrap",
        kelas,
        className,
      )}
    >
      <span aria-hidden>{simbol}</span>
      {labelStatusPendaftaran[status]}
    </span>
  );
}
