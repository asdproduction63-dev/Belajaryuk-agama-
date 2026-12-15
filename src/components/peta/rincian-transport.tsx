import { formatRupiah } from "@/lib/format";
import { formatKm, type RincianTransport as Rincian } from "@/lib/transport";
import { cn } from "@/lib/utils";

// Rincian biaya transport kelas di rumah: jarak, tarif per km, rumus, dan total (Rupiah).
// Dipakai halaman peta transport (perkiraan), formulir pendaftaran, dan Kelas Saya (final).
// Bila tarifKelas diisi, ditambah baris tarif kelas dan total yang dibayar per pertemuan.
export function RincianTransport({
  rincian,
  sifat = "perkiraan",
  tarifKelas,
  className,
}: {
  rincian: Rincian;
  sifat?: "perkiraan" | "final";
  tarifKelas?: { label: string; nilai: number };
  className?: string;
}) {
  const baris = "flex items-baseline justify-between gap-4";
  return (
    <div className={className}>
      <dl className="space-y-2 tabular-nums">
        <div className={baris}>
          <dt className="text-muted-foreground">Jarak garis lurus</dt>
          <dd className="font-medium">{formatKm(rincian.jarakKm)}</dd>
        </div>
        <div className={baris}>
          <dt className="text-muted-foreground">Tarif per km</dt>
          <dd className="font-medium">{formatRupiah(rincian.tarifPerKm)}</dd>
        </div>
        <div className={cn(baris, "border-t pt-3", !tarifKelas && "text-lg")}>
          <dt className="font-semibold">
            Biaya transport per pertemuan
            <span className="block text-sm font-normal text-muted-foreground">
              {formatKm(rincian.jarakKm)} × {formatRupiah(rincian.tarifPerKm)}
            </span>
          </dt>
          <dd className={cn("font-semibold", !tarifKelas && "text-primary")}>
            {formatRupiah(rincian.biaya)}
          </dd>
        </div>
        {tarifKelas && (
          <>
            <div className={baris}>
              <dt className="text-muted-foreground">{tarifKelas.label}</dt>
              <dd className="font-medium">{formatRupiah(tarifKelas.nilai)}</dd>
            </div>
            <div className={cn(baris, "border-t pt-3 text-lg")}>
              <dt className="font-semibold">Total per pertemuan</dt>
              <dd className="font-semibold text-primary">
                {formatRupiah(rincian.biaya + tarifKelas.nilai)}
              </dd>
            </div>
          </>
        )}
      </dl>
      <p className="mt-4 text-sm text-muted-foreground">
        {sifat === "perkiraan"
          ? "Perkiraan dari jarak garis lurus. Biaya final dihitung ulang saat pendaftaran dan tampil di Kelas Saya."
          : "Biaya final, dihitung saat pendaftaran dengan tarif yang berlaku waktu itu."}
      </p>
    </div>
  );
}
