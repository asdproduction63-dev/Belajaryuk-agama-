import { formatRupiah } from "@/lib/format";
import { BadgeStatusBayar } from "@/components/biaya/badge-status-bayar";
import { ModalBuktiBayar } from "./modal-bukti-bayar";
import {
  labelJenisTagihan,
  type StatusPendaftaran,
  type Tagihan,
} from "@/lib/pendaftaran";

const tanggal = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Asia/Jakarta",
});

export function StatusPembayaran({
  pendaftaranId,
  judulKelas,
  tagihan,
  statusPendaftaran,
}: {
  pendaftaranId: string;
  judulKelas: string;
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
      id={`pembayaran-${pendaftaranId}`}
      // Tujuan fokus setelah bukti bayar terkirim (tombol unggahnya hilang dari halaman).
      tabIndex={-1}
      aria-label="Status pembayaran"
      className="mt-4 rounded-lg border p-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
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
                <span className="flex flex-col items-end gap-1">
                  <BadgeStatusBayar status={t.status} />
                  {t.tanggalBayar && t.status !== "belum_bayar" && (
                    <span className="text-xs text-muted-foreground">
                      {t.status === "lunas" ? "Dibayar" : "Bukti dikirim"}{" "}
                      {tanggal.format(new Date(t.tanggalBayar))}
                    </span>
                  )}
                  {t.status === "belum_bayar" && (
                    <ModalBuktiBayar
                      pendaftaranId={pendaftaranId}
                      judulKelas={judulKelas}
                      tagihan={t}
                    />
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
                . Cara pembayaran dikirim admin lewat kontak Anda; setelah
                transfer, unggah buktinya di sini.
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
