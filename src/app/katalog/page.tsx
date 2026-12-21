import type { Metadata } from "next";
import { Suspense } from "react";
import { KatalogView } from "@/components/katalog/katalog-view";
import { KepalaHalaman } from "@/components/kepala-halaman";
import { kelasTersedia, semuaMapel, semuaUstad } from "@/lib/katalog";

export const metadata: Metadata = {
  title: "Katalog Mapel & Ustad",
};

const judul = "Pilih mapel, kenali ustadnya";
const deskripsi =
  "Lihat siapa yang mengajar setiap mapel, cara belajarnya (online atau ustad datang ke rumah), tarif per sesi, dan jadwal kelas yang sedang dibuka.";

export default async function KatalogPage() {
  const [mapel, ustad, kelas] = await Promise.all([
    semuaMapel(),
    semuaUstad(),
    kelasTersedia(),
  ]);

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
      {/* KatalogView membaca filter dari URL, jadi dirender di browser di dalam Suspense.
          Kepala halaman ikut di dalamnya karena kotak pencarian ada di sana. */}
      <Suspense
        fallback={
          <>
            <KepalaHalaman judul={judul} deskripsi={deskripsi} />
            <p role="status" className="text-muted-foreground">
              Memuat daftar mapel dan ustad…
            </p>
          </>
        }
      >
        <KatalogView
          mapel={mapel}
          ustad={ustad}
          kelas={kelas}
          judul={judul}
          deskripsi={deskripsi}
        />
      </Suspense>
    </main>
  );
}
