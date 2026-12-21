import Link from "next/link";
import { formatRupiah } from "@/lib/format";
import {
  labelModeMengajar,
  type KelasRingkas,
  type Ustad,
  type UstadMapel,
} from "@/lib/tipe-katalog";
import { DaftarKelas } from "./daftar-kelas";
import { InisialUstad } from "./inisial-ustad";

// Kelas yang langsung tampil di kartu; sisanya dibuka di halaman profil.
const BATAS_KELAS = 2;

export function KartuUstad({
  ustad,
  ampuan,
  kelas,
  namaMapel,
}: {
  ustad: Ustad;
  // Mapel yang sudah disaring sesuai filter katalog yang aktif.
  ampuan: UstadMapel[];
  kelas: KelasRingkas[];
  namaMapel: (id: string) => string;
}) {
  const tarifTermurah = Math.min(...ampuan.map((a) => a.tarifPerSesi));
  const bisaKeRumah = ampuan.some((a) => a.mode !== "online");
  const kelasTampil = kelas.slice(0, BATAS_KELAS);
  const kelasLain = kelas.length - kelasTampil.length;
  const hrefProfil = `/katalog/ustad/${ustad.id}`;

  return (
    <article className="overflow-hidden rounded-2xl border bg-card">
      <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between sm:p-6">
        <div className="flex items-start gap-4">
          <InisialUstad nama={ustad.nama} />
          <div className="min-w-0">
            <h3 className="text-xl font-semibold">
              <Link
                href={hrefProfil}
                className="hover:text-primary hover:underline hover:underline-offset-4"
              >
                {ustad.nama}
              </Link>
            </h3>
            <p className="text-sm text-muted-foreground">{ustad.wilayah}</p>
            <p className="mt-2">{ustad.bio}</p>
          </div>
        </div>
        <p className="shrink-0 sm:text-right">
          <span className="block text-sm text-muted-foreground">
            Mulai dari
          </span>
          <span className="font-heading text-3xl font-semibold text-primary">
            {formatRupiah(tarifTermurah)}
          </span>
          <span className="text-sm text-muted-foreground"> /sesi</span>
        </p>
      </div>

      <div className="border-t px-5 sm:px-6">
        <table className="w-full text-left">
          <caption className="sr-only">Mapel dan tarif {ustad.nama}</caption>
          <thead className="sr-only">
            <tr>
              <th scope="col">Mapel</th>
              <th scope="col">Cara belajar</th>
              <th scope="col">Tarif per sesi</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {ampuan.map((a) => (
              <tr key={a.mapelId} className="align-baseline">
                <th scope="row" className="py-3 pr-3 font-semibold">
                  {namaMapel(a.mapelId)}
                  <span className="block text-sm font-normal text-muted-foreground sm:hidden">
                    {labelModeMengajar[a.mode]}
                  </span>
                </th>
                <td className="hidden py-3 pr-3 text-muted-foreground sm:table-cell">
                  {labelModeMengajar[a.mode]}
                </td>
                <td className="py-3 text-right whitespace-nowrap">
                  {formatRupiah(a.tarifPerSesi)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {bisaKeRumah && (
          <p className="pb-3 text-sm text-muted-foreground">
            Jika ustad datang ke rumah, ada biaya transport sesuai jarak dari
            lokasi ustad. Rinciannya tampil saat Anda mendaftar.
          </p>
        )}
      </div>

      <div className="border-t bg-muted/40 px-5 pt-4 pb-5 sm:px-6">
        <h4 className="text-sm font-semibold text-muted-foreground">
          Kelas yang dibuka
        </h4>
        <DaftarKelas kelas={kelasTampil} />
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
          <Link
            href={hrefProfil}
            className="inline-flex min-h-11 items-center rounded-lg border-2 border-primary px-4 text-sm font-semibold text-primary hover:bg-primary hover:text-primary-foreground"
          >
            Lihat profil lengkap
          </Link>
          {kelasLain > 0 && (
            <span className="text-sm text-muted-foreground">
              {kelasLain} kelas lain ada di halaman profil
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
