import { formatRupiah } from "@/lib/format";
import {
  labelJenisTagihan,
  type StatusPendaftaran,
  type Tagihan,
} from "@/lib/pendaftaran";
import { BadgeStatusBayar } from "@/components/biaya/badge-status-bayar";

export type BarisTagihan = {
  pendaftaran: { id: string; status: StatusPendaftaran; tagihan: Tagihan[] };
  judulKelas: string;
};

// Ringkasan semua tagihan yang belum lunas, di atas daftar kelas. Tiap baris menautkan ke
// kartu pendaftarannya (id "pendaftaran-<id>", di halaman Riwayat bila kelasnya selesai),
// tempat rincian biaya lengkap ditampilkan.
// Pendaftaran yang ditolak tidak punya tagihan; yang masih menunggu belum ditagih.
export function RingkasanTagihan({ daftar }: { daftar: BarisTagihan[] }) {
  const terbuka = daftar.flatMap(({ pendaftaran, judulKelas }) =>
    pendaftaran.status === "disetujui" || pendaftaran.status === "selesai"
      ? (pendaftaran.tagihan ?? [])
          .filter((t) => t.status !== "lunas")
          .map((t: Tagihan, i) => ({
            kunci: `${pendaftaran.id}-${t.jenis}-${i}`,
            // Kartu kelas yang sudah selesai ada di halaman Riwayat.
            href: `${pendaftaran.status === "selesai" ? "/kelas-saya/riwayat" : ""}#pendaftaran-${pendaftaran.id}`,
            judulKelas,
            tagihan: t,
          }))
      : [],
  );
  const adaTagihan = daftar.some(
    ({ pendaftaran }) => (pendaftaran.tagihan ?? []).length > 0,
  );
  if (!adaTagihan) return null;

  const belumBayar = terbuka.filter((b) => b.tagihan.status === "belum_bayar");
  const totalBelum = belumBayar.reduce((n, b) => n + b.tagihan.jumlah, 0);
  const diperiksa = terbuka.length - belumBayar.length;

  return (
    <section
      aria-labelledby="judul-tagihan"
      className="rounded-xl border bg-card p-5 sm:p-6"
    >
      <h2 id="judul-tagihan" className="text-2xl font-semibold">
        Tagihan
      </h2>
      {terbuka.length === 0 ? (
        <p className="mt-2 text-muted-foreground">
          Semua tagihan Anda sudah lunas. Rincian setiap pembayaran ada di kartu
          kelasnya.
        </p>
      ) : (
        <>
          <p className="mt-2">
            {belumBayar.length > 0 ? (
              <>
                Belum dibayar:{" "}
                <strong className="text-lg">{formatRupiah(totalBelum)}</strong>{" "}
                dari {belumBayar.length} tagihan.
              </>
            ) : (
              "Tidak ada tagihan yang belum dibayar."
            )}
            {diperiksa > 0 &&
              ` ${diperiksa} pembayaran sedang diperiksa admin.`}
          </p>
          <ul className="mt-4 divide-y border-t">
            {terbuka.map((b) => (
              <li
                key={b.kunci}
                className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
              >
                <a
                  href={b.href}
                  className="min-h-11 content-center font-medium underline-offset-4 hover:text-primary hover:underline sm:min-h-0"
                >
                  {b.judulKelas}
                  <span className="block text-sm font-normal text-muted-foreground">
                    {labelJenisTagihan[b.tagihan.jenis]}
                  </span>
                </a>
                <span className="flex items-center gap-3">
                  <span className="font-semibold tabular-nums">
                    {formatRupiah(b.tagihan.jumlah)}
                  </span>
                  <BadgeStatusBayar status={b.tagihan.status} />
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm text-muted-foreground">
            Bayar sesuai petunjuk admin lembaga, lalu unggah bukti transfer di
            kartu kelasnya. Status berubah menjadi Lunas setelah admin memeriksa
            pembayaran Anda.
          </p>
        </>
      )}
    </section>
  );
}
