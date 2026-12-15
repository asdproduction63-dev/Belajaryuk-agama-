import { formatRupiah } from "@/lib/format";
import {
  labelJenisTagihan,
  labelStatusBayar,
  type StatusBayar,
  type StatusPendaftaran,
  type Tagihan,
} from "@/lib/pendaftaran";
import { cn } from "@/lib/utils";

// Warna dipasangkan dengan simbol agar status tetap terbaca tanpa membedakan warna.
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

const tanggal = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Asia/Jakarta",
});

export function LabelStatusBayar({ status }: { status: StatusBayar }) {
  const { kelas, simbol } = gaya[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-sm font-semibold whitespace-nowrap",
        kelas,
      )}
    >
      <span aria-hidden>{simbol}</span>
      {labelStatusBayar[status]}
    </span>
  );
}

export function StatusPembayaran({
  tagihan,
  statusPendaftaran,
}: {
  tagihan?: Tagihan[];
  statusPendaftaran: StatusPendaftaran;
}) {
  if (statusPendaftaran === "ditolak") return null;

  if (statusPendaftaran === "menunggu") {
    return (
      <p className="mt-3 text-sm text-muted-foreground">
        Tagihan dibuat admin setelah pendaftaran disetujui.
      </p>
    );
  }

  const daftar = tagihan ?? [];
  const sisa = daftar
    .filter((t) => t.status === "belum_bayar")
    .reduce((n, t) => n + t.jumlah, 0);
  const diperiksa = daftar.some((t) => t.status === "menunggu_verifikasi");

  return (
    <section
      aria-label="Status pembayaran"
      className="mt-4 rounded-lg border p-4"
    >
      <p className="font-semibold">Pembayaran</p>
      {daftar.length === 0 ? (
        <p className="mt-1 text-sm text-muted-foreground">
          Admin belum membuat tagihan untuk kelas ini.
        </p>
      ) : (
        <>
          <ul className="mt-2 divide-y">
            {daftar.map((t) => (
              <li
                key={t.jenis}
                className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2"
              >
                <span>
                  <span className="block text-sm">
                    {labelJenisTagihan[t.jenis]}
                  </span>
                  <span className="block font-semibold tabular-nums">
                    {formatRupiah(t.jumlah)}
                  </span>
                </span>
                <span className="flex flex-col items-end gap-0.5">
                  <LabelStatusBayar status={t.status} />
                  {t.tanggalBayar && t.status !== "belum_bayar" && (
                    <span className="text-xs text-muted-foreground">
                      Dibayar {tanggal.format(new Date(t.tanggalBayar))}
                    </span>
                  )}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-2 border-t pt-2 text-sm">
            {sisa > 0 ? (
              <>
                Belum dibayar:{" "}
                <span className="font-semibold tabular-nums">
                  {formatRupiah(sisa)}
                </span>
                . Cara pembayaran dikirim admin lewat kontak Anda.
              </>
            ) : diperiksa ? (
              "Bukti bayar sedang diperiksa admin."
            ) : (
              "Semua tagihan lunas."
            )}
          </p>
        </>
      )}
    </section>
  );
}
