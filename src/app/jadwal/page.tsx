import { KepalaHalaman } from "@/components/kepala-halaman";
import type { Metadata } from "next";
import { Suspense } from "react";
import { JadwalView } from "@/components/jadwal/jadwal-view";
import { kelasTersedia, semuaMapel, semuaUstad } from "@/lib/katalog";

export const metadata: Metadata = {
  title: "Jadwal Kelas",
};

export default async function HalamanJadwal() {
  const [kelas, mapel, ustad] = await Promise.all([
    kelasTersedia(),
    semuaMapel(),
    semuaUstad(),
  ]);

  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
      <KepalaHalaman
        judul="Jadwal kelas"
        deskripsi="Semua kelas yang sedang dibuka, diurutkan dari yang paling dekat. Waktu dalam WIB."
      />

      {/* JadwalView membaca filter dari URL, jadi dirender di browser di dalam Suspense. */}
      <Suspense
        fallback={
          <p role="status" className="text-muted-foreground">
            Memuat jadwal kelas…
          </p>
        }
      >
        <JadwalView kelas={kelas} mapel={mapel} ustad={ustad} />
      </Suspense>
    </main>
  );
}
