import type { Mapel } from "@/lib/mock/katalog";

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

// Seluruh kartu bisa diklik lewat tombol utama yang membentang (after:inset-0);
// tombol sub-mapel ditaruh di atasnya (z-10) agar tetap bisa dipilih langsung.
export function KartuMapel({
  ringkasan,
  onPilih,
}: {
  ringkasan: RingkasanMapel;
  onPilih: (mapelId: string) => void;
}) {
  const { mapel, subMapel, jumlahUstad } = ringkasan;
  const cara = teksCaraBelajar(ringkasan);

  return (
    <article className="group relative flex h-full flex-col rounded-xl border bg-card p-5 transition-colors has-[h3>button:hover]:border-primary has-[h3>button:focus-visible]:ring-3 has-[h3>button:focus-visible]:ring-ring/50">
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-xl font-semibold">
          <button
            type="button"
            onClick={() => onPilih(mapel.id)}
            className="text-left outline-none after:absolute after:inset-0 after:rounded-xl hover:text-primary"
          >
            {mapel.nama}
          </button>
        </h3>
        <span
          lang="ar"
          dir="rtl"
          aria-hidden
          className="font-arabic text-2xl leading-tight text-primary/80 sm:text-3xl"
        >
          {mapel.ikon}
        </span>
      </div>
      <p className="mt-1 text-muted-foreground">{mapel.deskripsi}</p>
      {subMapel.length > 0 && (
        <div className="relative z-10 mt-3 flex flex-wrap items-center gap-2 text-sm">
          <span>Pilih bagian:</span>
          {subMapel.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => onPilih(s.id)}
              className="min-h-11 rounded-md border bg-background px-3 font-medium hover:border-primary hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              {s.nama}
            </button>
          ))}
        </div>
      )}
      <p className="mt-auto pt-4 text-sm">
        {jumlahUstad === 0 ? (
          <span className="text-muted-foreground">
            Belum ada ustad pengampu
          </span>
        ) : (
          <>
            <span className="font-semibold text-primary">
              {jumlahUstad} ustad
            </span>
            {cara && <span className="text-muted-foreground"> · {cara}</span>}
          </>
        )}
      </p>
    </article>
  );
}
