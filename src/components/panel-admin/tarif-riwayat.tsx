import type { RiwayatTarifAdmin } from "@/lib/data/admin-pengaturan";
import { formatRupiah } from "@/lib/format";

const tanggal = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Jakarta",
});

const tgl = (iso: string) => tanggal.format(new Date(iso));

// Riwayat perubahan tarif transport, terbaru di atas, dengan periode berlaku dan jumlah
// perhitungan transport yang dibuat selama periode itu.
export function TarifRiwayat({ riwayat }: { riwayat: RiwayatTarifAdmin[] }) {
  return (
    <section
      aria-labelledby="judul-riwayat"
      className="mt-6 rounded-xl border bg-card p-4 sm:p-6"
    >
      <h2 id="judul-riwayat" className="font-sans text-lg font-semibold">
        Riwayat tarif
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Perhitungan lama tetap memakai tarif yang berlaku saat dihitung.
      </p>
      {riwayat.length === 0 ? (
        <p className="mt-4 rounded-lg border border-dashed p-4 text-muted-foreground">
          Belum ada perubahan tarif. Riwayat mulai tercatat setelah tarif
          pertama kali disimpan di atas.
        </p>
      ) : (
        <ol className="mt-4 divide-y">
          {riwayat.map((r) => (
            <li
              key={r.id}
              className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3"
            >
              <div className="min-w-0">
                <p className="font-semibold">
                  {formatRupiah(r.tarifPerKm)}
                  <span className="font-normal text-muted-foreground">
                    {" "}
                    per km
                  </span>
                  {r.berlakuSampai === null && (
                    <span className="ms-2 rounded-md border border-primary/40 bg-secondary px-2 py-0.5 text-sm font-medium text-primary">
                      Berlaku sekarang
                    </span>
                  )}
                </p>
                <p className="text-sm text-muted-foreground">
                  {tgl(r.berlakuMulai)} –{" "}
                  {r.berlakuSampai === null ? "sekarang" : tgl(r.berlakuSampai)}
                  {r.diubahOleh && ` · oleh ${r.diubahOleh.nama}`}
                </p>
              </div>
              <p className="text-sm text-muted-foreground tabular-nums">
                {r.jumlahPerhitungan} perhitungan
              </p>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
