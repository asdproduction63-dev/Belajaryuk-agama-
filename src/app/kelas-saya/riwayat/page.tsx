import type { Metadata } from "next";
import { Suspense } from "react";
import { IsiKelasSaya } from "@/components/kelas-saya/isi-kelas-saya";

export const metadata: Metadata = {
  title: "Riwayat Kelas",
};

export default function HalamanRiwayatKelas() {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-semibold text-primary sm:text-4xl">
          Riwayat Kelas
        </h1>
        <p className="mt-3 text-lg text-muted-foreground">
          Kelas yang sudah selesai dan pendaftaran yang ditolak.
        </p>
      </div>

      <Suspense
        fallback={
          <p role="status" className="mt-8 text-muted-foreground">
            Memuat riwayat Anda…
          </p>
        }
      >
        <IsiKelasSaya tampilan="riwayat" />
      </Suspense>
    </main>
  );
}
