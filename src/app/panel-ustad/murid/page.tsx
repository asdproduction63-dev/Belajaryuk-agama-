import { KepalaHalaman } from "@/components/kepala-halaman";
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
      <KepalaHalaman
        label="Panel Ustad"
        judul="Daftar murid"
        deskripsi="Murid yang mendaftar ke kelas Anda, dikelompokkan per kelas. Saring menurut kelas, status, nama, atau wilayah."
      />

      {/* Filter kelas & status dibaca dari URL, jadi dirender di browser di dalam Suspense. */}
      <Suspense
        fallback={
          <p role="status" className="text-muted-foreground">
            Memuat daftar murid…
          </p>
        }
      >
        <DaftarMuridView data={data} />
      </Suspense>
    </>
  );
}
