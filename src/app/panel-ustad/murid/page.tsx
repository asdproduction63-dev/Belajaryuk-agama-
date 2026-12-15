import type { Metadata } from "next";
import { Suspense } from "react";
import {
  AksesDitolak,
  MemuatPanel,
} from "@/components/panel-ustad/akses-ditolak";
import { aksesPanelUstad } from "@/lib/akses-ustad";
import { DaftarMuridView } from "@/components/panel-ustad/daftar-murid-view";
import { muridPerKelas } from "@/lib/panel-ustad";

export const metadata: Metadata = {
  title: "Daftar Murid · Panel Ustad",
};

export default function HalamanDaftarMurid() {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
      <Suspense fallback={<MemuatPanel />}>
        <IsiDaftarMurid />
      </Suspense>
    </main>
  );
}

// Akses diperiksa sebelum data panel dibaca; pengguna selain ustad tidak menerima datanya.
async function IsiDaftarMurid() {
  const akses = await aksesPanelUstad();
  if (!akses.boleh) return <AksesDitolak alasan={akses.alasan} />;
  const data = await muridPerKelas(akses.ustadId);

  return (
    <>
      <div className="max-w-2xl">
        <h1 className="text-3xl font-semibold text-primary sm:text-4xl">
          Daftar murid
        </h1>
        <p className="mt-3 text-lg text-muted-foreground">
          Murid yang mendaftar ke kelas Anda, dikelompokkan per kelas. Saring
          menurut kelas, status, nama, atau wilayah.
        </p>
        <p className="mt-4 rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground">
          Halaman ini masih menampilkan data contoh.
        </p>
      </div>

      {/* Filter kelas & status dibaca dari URL, jadi dirender di browser di dalam Suspense. */}
      <Suspense
        fallback={
          <p role="status" className="mt-8 text-muted-foreground">
            Memuat daftar murid…
          </p>
        }
      >
        <DaftarMuridView data={data} />
      </Suspense>
    </>
  );
}
