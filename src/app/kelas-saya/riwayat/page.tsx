import { KepalaHalaman } from "@/components/kepala-halaman";
import type { Metadata } from "next";
import { Suspense } from "react";
import { IsiKelasSaya } from "@/components/kelas-saya/isi-kelas-saya";

export const metadata: Metadata = {
  title: "Riwayat Kelas",
};

export default function HalamanRiwayatKelas() {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
      <KepalaHalaman
        judul="Riwayat Kelas"
        deskripsi="Kelas yang sudah selesai dan pendaftaran yang ditolak."
        jejak={[{ href: "/kelas-saya", label: "Kelas Saya" }]}
        halamanIni="Riwayat"
      />

      <Suspense
        fallback={
          <p role="status" className="text-muted-foreground">
            Memuat riwayat Anda…
          </p>
        }
      >
        <IsiKelasSaya tampilan="riwayat" />
      </Suspense>
    </main>
  );
}
