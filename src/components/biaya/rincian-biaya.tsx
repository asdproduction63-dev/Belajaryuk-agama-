import { formatRupiah } from "@/lib/format";
import { formatKm, type RincianTransport } from "@/lib/transport";
import { cn } from "@/lib/utils";

// Rincian biaya satu pertemuan untuk semua cara belajar: tarif kelas per sesi, ditambah biaya
// transport (jarak × tarif per km) untuk kelas di rumah, lalu totalnya. Semua angka dalam
// Rupiah. Bila salah satu angka belum ada, total tidak ditebak: baris itu diberi keterangan
// dan totalnya ditulis "belum lengkap".
// Dipakai Kelas Saya (murid) dan kartu pendaftaran Panel Admin. Peta transport dan formulir
// pendaftaran memakai RincianTransport karena di sana yang dihitung baru perkiraan transport.
export function RincianBiaya({
  tarifKelas,
  keRumah,
  transport,
  ukuran = "biasa",
  className,
}: {
  // null bila tarif ustad untuk mapel ini belum ditetapkan admin.
  tarifKelas: number | null;
  keRumah: boolean;
  // Hanya untuk kelas di rumah; null bila titik rumah murid atau ustad belum ada.
  transport?: RincianTransport | null;
  // "ringkas" untuk kartu yang padat (Panel Admin).
  ukuran?: "biasa" | "ringkas";
  className?: string;
}) {
  const ringkas = ukuran === "ringkas";
  const transportKosong = keRumah && !transport;
  const lengkap = tarifKelas !== null && !transportKosong;
  const total = (tarifKelas ?? 0) + (keRumah ? (transport?.biaya ?? 0) : 0);
  const baris = cn(
    "flex items-baseline justify-between gap-4",
    ringkas && "text-sm",
  );

  // Nominal tidak boleh terpotong ke baris baru; keterangan panjang boleh.
  const nilai = (adaAngka: boolean, ...kelas: string[]) =>
    cn("text-right", adaAngka && "shrink-0 whitespace-nowrap", ...kelas);

  return (
    <dl className={cn("space-y-2 tabular-nums", className)}>
      <div className={baris}>
        <dt className="text-muted-foreground">Tarif kelas per sesi</dt>
        <dd className={nilai(tarifKelas !== null, "font-medium")}>
          {tarifKelas !== null ? (
            formatRupiah(tarifKelas)
          ) : (
            <span className="font-normal text-muted-foreground">
              Belum ditetapkan admin
            </span>
          )}
        </dd>
      </div>

      {keRumah && (
        <div className={baris}>
          <dt className="text-muted-foreground">
            Biaya transport
            {transport && (
              <span className="block text-sm">
                {formatKm(transport.jarakKm)} ×{" "}
                {formatRupiah(transport.tarifPerKm)}/km
              </span>
            )}
          </dt>
          <dd className={nilai(Boolean(transport), "font-medium")}>
            {transport ? (
              formatRupiah(transport.biaya)
            ) : (
              <span className="font-normal text-destructive">
                Belum dihitung: titik rumah belum ditandai
              </span>
            )}
          </dd>
        </div>
      )}

      <div className={cn(baris, "border-t pt-2", !ringkas && "pt-3 text-lg")}>
        <dt className="font-semibold">Total per pertemuan</dt>
        <dd className={nilai(lengkap, "font-semibold text-primary")}>
          {lengkap ? (
            formatRupiah(total)
          ) : (
            <span className="text-base font-normal text-muted-foreground">
              Belum lengkap
            </span>
          )}
        </dd>
      </div>
    </dl>
  );
}
