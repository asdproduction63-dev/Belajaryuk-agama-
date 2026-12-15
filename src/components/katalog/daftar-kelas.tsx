import Link from "next/link";
import { formatJadwal } from "@/lib/format";
import {
  labelModeKelas,
  labelPlatform,
  type KelasRingkas,
} from "@/lib/mock/katalog";

export function DaftarKelas({
  kelas,
  keterangan,
  kosong = "Belum ada jadwal kelas untuk pilihan ini.",
}: {
  kelas: KelasRingkas[];
  // Teks tambahan di bawah judul kelas, mis. nama ustad atau nama mapel.
  keterangan?: (k: KelasRingkas) => string | null;
  kosong?: string;
}) {
  if (kelas.length === 0) {
    return <p className="mt-1 text-sm text-muted-foreground">{kosong}</p>;
  }

  return (
    <ul className="mt-2 divide-y">
      {kelas.map((k) => {
        const sisa = k.kapasitas - k.terisi;
        const info = keterangan?.(k);
        return (
          <li
            key={k.id}
            className="flex flex-col gap-1 py-3 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4"
          >
            <div>
              <p className="font-medium">{k.judul}</p>
              {info && <p className="text-sm">{info}</p>}
              <p className="text-sm text-muted-foreground">
                {formatJadwal(k.mulaiPada)} · {k.durasiMenit} menit
              </p>
            </div>
            <p className="shrink-0 text-sm sm:text-right">
              {labelModeKelas[k.mode]}
              {k.platform && ` via ${labelPlatform[k.platform]}`}
              <br className="hidden sm:block" />
              <span className="sm:hidden"> · </span>
              <span
                className={
                  sisa === 0
                    ? "font-semibold text-destructive"
                    : "text-muted-foreground"
                }
              >
                {sisa === 0
                  ? "Penuh"
                  : k.kapasitas === 1
                    ? "Privat, 1 murid"
                    : `Sisa ${sisa} kursi`}
              </span>
              {sisa > 0 && (
                <>
                  <br />
                  <TautanDaftar kelasId={k.id} judul={k.judul} />
                </>
              )}
            </p>
          </li>
        );
      })}
    </ul>
  );
}

export function TautanDaftar({
  kelasId,
  judul,
}: {
  kelasId: string;
  judul: string;
}) {
  return (
    <Link
      href={`/kelas/${kelasId}/daftar`}
      aria-label={`Daftar kelas ${judul}`}
      className="mt-2 inline-flex min-h-11 items-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
    >
      Daftar
    </Link>
  );
}
