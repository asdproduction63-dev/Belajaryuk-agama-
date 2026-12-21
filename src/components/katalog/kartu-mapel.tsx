import type { Mapel } from "@/lib/tipe-katalog";
import { cn } from "@/lib/utils";

export type RingkasanMapel = {
  mapel: Mapel;
  subMapel: Mapel[];
  jumlahUstad: number;
  adaOnline: boolean;
  adaDatangKeRumah: boolean;
};

function teksCaraBelajar(r: RingkasanMapel) {
  if (r.adaOnline && r.adaDatangKeRumah) return "Online & datang ke rumah";
  if (r.adaDatangKeRumah) return "Datang ke rumah";
  if (r.adaOnline) return "Online";
  return null;
}

// Kelompok mapel menentukan warna kepala kartu, supaya mapel yang serumpun terbaca
// berdekatan. Ketiga warna adalah versi muda dari palet logo (emas, biru langit, navy).
// Nama kelompok juga ditulis di kartu, jadi warna bukan satu-satunya penanda.
type Kelompok = { nama: string; kelas: string };

const kelompokQuran: Kelompok = {
  nama: "Al-Qur'an",
  kelas: "bg-[#fbefcc] border-[#f0dca4]",
};
const kelompokBahasa: Kelompok = {
  nama: "Bahasa",
  kelas: "bg-[#ddeefa] border-[#c3def2]",
};
const kelompokIlmu: Kelompok = {
  nama: "Ilmu agama",
  kelas: "bg-[#e3e8f2] border-[#cdd5e5]",
};
// Mapel baru dari admin yang belum masuk daftar di bawah memakai warna netral.
const kelompokLain: Kelompok = {
  nama: "Mapel lain",
  kelas: "bg-muted border-border",
};

const kelompokPerMapel: Record<string, Kelompok> = {
  tajwid: kelompokQuran,
  tahsin: kelompokQuran,
  tahfidz: kelompokQuran,
  "bahasa-arab": kelompokBahasa,
  nahwu: kelompokBahasa,
  shorof: kelompokBahasa,
  fiqh: kelompokIlmu,
  aqidah: kelompokIlmu,
  sirah: kelompokIlmu,
  "hadits-arbain": kelompokIlmu,
};

export function kelompokMapel(mapel: Mapel): Kelompok {
  return (
    kelompokPerMapel[mapel.id] ??
    (mapel.indukId ? kelompokPerMapel[mapel.indukId] : undefined) ??
    kelompokLain
  );
}

// Seluruh kartu bisa diklik lewat tombol utama yang membentang (after:inset-0);
// tombol sub-mapel ditaruh di atasnya (z-10) agar tetap bisa dipilih langsung.
// Nama Arab mapel menjadi wajah kartu, karena itu yang membedakan satu mapel dari lainnya.
// Saat disentuh, kepala kartu berubah navy dan nama Arab menjadi emas: tanda kartu aktif.
export function KartuMapel({
  ringkasan,
  onPilih,
}: {
  ringkasan: RingkasanMapel;
  onPilih: (mapelId: string) => void;
}) {
  const { mapel, subMapel, jumlahUstad } = ringkasan;
  const cara = teksCaraBelajar(ringkasan);
  const kelompok = kelompokMapel(mapel);

  return (
    <article className="kartu-angkat group relative flex h-full flex-col overflow-hidden rounded-2xl border bg-card has-[h3>button:focus-visible]:ring-3 has-[h3>button:focus-visible]:ring-ring/50">
      <div
        className={cn(
          "border-b px-5 pt-4 pb-4 transition-colors duration-300 group-hover:border-header group-hover:bg-header group-has-[h3>button:focus-visible]:border-header group-has-[h3>button:focus-visible]:bg-header",
          kelompok.kelas,
        )}
      >
        <p className="text-sm font-semibold text-primary/80 transition-colors duration-300 group-hover:text-accent group-has-[h3>button:focus-visible]:text-accent">
          {kelompok.nama}
        </p>
        <div className="mt-1 flex items-end justify-between gap-3">
          <h3 className="text-2xl font-semibold text-primary transition-colors duration-300 group-hover:text-header-foreground group-has-[h3>button:focus-visible]:text-header-foreground">
            <button
              type="button"
              onClick={() => onPilih(mapel.id)}
              className="text-left outline-none after:absolute after:inset-0 after:rounded-2xl"
            >
              {mapel.nama}
            </button>
          </h3>
          <span
            lang="ar"
            dir="rtl"
            aria-hidden
            className="font-arabic text-4xl leading-none text-primary transition-[color,scale] duration-300 group-hover:scale-110 group-hover:text-accent group-has-[h3>button:focus-visible]:text-accent motion-reduce:group-hover:scale-100 sm:text-[2.6rem]"
          >
            {mapel.ikon}
          </span>
        </div>
      </div>
      <div className="flex flex-1 flex-col px-5 pt-4 pb-5">
        <p className="text-muted-foreground">{mapel.deskripsi}</p>
        {subMapel.length > 0 && (
          <div className="relative z-10 mt-3 flex flex-wrap items-center gap-2 text-sm">
            <span>Pilih bagian:</span>
            {subMapel.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => onPilih(s.id)}
                className="min-h-11 rounded-lg border bg-background px-3 font-medium hover:border-primary hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                {s.nama}
              </button>
            ))}
          </div>
        )}
        <p className="mt-auto flex items-baseline justify-between gap-3 pt-5 text-sm">
          {jumlahUstad === 0 ? (
            <span className="text-muted-foreground">
              Belum ada ustad pengampu
            </span>
          ) : (
            <span className="text-muted-foreground">{cara}</span>
          )}
          {/* Panah menandai bahwa kartu membawa ke daftar ustad di bawah. */}
          <span
            aria-hidden
            className="font-semibold text-primary transition-transform duration-200 group-hover:translate-x-1"
          >
            →
          </span>
        </p>
      </div>
    </article>
  );
}
