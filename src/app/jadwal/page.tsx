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
      <div className="max-w-2xl">
        <h1 className="text-3xl font-semibold text-primary sm:text-4xl">
          Jadwal kelas
        </h1>
        <p className="mt-3 text-lg text-muted-foreground">
          Semua kelas yang sedang dibuka, diurutkan dari yang paling dekat.
          Waktu dalam WIB.
        </p>
        <p className="mt-4 rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground">
          Jadwal di halaman ini masih data contoh.
        </p>
      </div>

      {/* JadwalView membaca filter dari URL, jadi dirender di browser di dalam Suspense. */}
      <Suspense
        fallback={
          <p role="status" className="mt-8 text-muted-foreground">
            Memuat jadwal kelas…
          </p>
        }
      >
        <JadwalView kelas={kelas} mapel={mapel} ustad={ustad} />
      </Suspense>
    </main>
  );
}
