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
      <div className="max-w-2xl">
        <h1 className="text-3xl font-semibold text-primary sm:text-4xl">
          Kelas Saya
        </h1>
        <p className="mt-3 text-lg text-muted-foreground">
          Jadwal kelas yang sudah disetujui, pendaftaran yang masih menunggu,
          tagihan, dan riwayat Anda.
        </p>
        <p className="mt-2">
          <Link
            href="/kelas-saya/lokasi-rumah"
            className="inline-flex min-h-11 items-center font-medium text-primary underline underline-offset-4"
          >
            Atur lokasi rumah untuk kelas di rumah
          </Link>
        </p>
      </div>

      <Suspense
        fallback={
          <p role="status" className="mt-8 text-muted-foreground">
            Memuat pendaftaran Anda…
          </p>
        }
      >
        <IsiKelasSaya tampilan="aktif" />
      </Suspense>
    </main>
  );
}
