import type { Metadata } from "next";
import { Suspense } from "react";
import { KatalogView } from "@/components/katalog/katalog-view";
import { kelasTersedia, semuaMapel, semuaUstad } from "@/lib/katalog";

export const metadata: Metadata = {
  title: "Katalog Mapel & Ustad",
};

export default async function KatalogPage() {
  const [mapel, ustad, kelas] = await Promise.all([
    semuaMapel(),
    semuaUstad(),
    kelasTersedia(),
  ]);

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-semibold text-primary sm:text-4xl">
          Pilih mapel, kenali ustadnya
        </h1>
        <p className="mt-3 text-lg text-muted-foreground">
          Lihat siapa yang mengajar setiap mapel, cara belajarnya (online atau
          ustad datang ke rumah), tarif per sesi, dan jadwal kelas yang sedang
          dibuka.
        </p>
        <p className="mt-4 rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground">
          Nama ustad, tarif, dan jadwal di halaman ini masih data contoh.
        </p>
      </div>

      {/* KatalogView membaca filter dari URL, jadi dirender di browser di dalam Suspense. */}
      <Suspense
        fallback={
          <p role="status" className="mt-8 text-muted-foreground">
            Memuat daftar mapel dan ustad…
          </p>
        }
      >
        <KatalogView mapel={mapel} ustad={ustad} kelas={kelas} />
      </Suspense>
    </main>
  );
}
