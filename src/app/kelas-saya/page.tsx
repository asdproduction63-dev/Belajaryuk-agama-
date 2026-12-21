import { KepalaHalaman } from "@/components/kepala-halaman";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { IsiKelasSaya } from "@/components/kelas-saya/isi-kelas-saya";

export const metadata: Metadata = {
  title: "Kelas Saya",
};

export default function HalamanKelasSaya() {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
      <KepalaHalaman
        judul="Kelas Saya"
        deskripsi="Jadwal kelas yang sudah disetujui, pendaftaran yang masih menunggu, tagihan, dan riwayat Anda."
        aksi={
          <Link
            href="/kelas-saya/lokasi-rumah"
            className="inline-flex min-h-11 items-center rounded-lg border-2 border-white/30 px-4 font-semibold text-header-foreground hover:border-accent hover:bg-white/5"
          >
            Atur lokasi rumah
          </Link>
        }
      />

      <Suspense
        fallback={
          <p role="status" className="text-muted-foreground">
            Memuat pendaftaran Anda…
          </p>
        }
      >
        <IsiKelasSaya tampilan="aktif" />
      </Suspense>
    </main>
  );
}
