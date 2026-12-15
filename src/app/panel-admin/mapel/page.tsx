import type { Metadata } from "next";
import { Suspense } from "react";
import {
  AksesAdminDitolak,
  MemuatPanelAdmin,
} from "@/components/panel-admin/akses-admin-ditolak";
import { KelolaMapel } from "@/components/panel-admin/kelola-mapel";
import { aksesPanelAdmin } from "@/lib/akses-admin";
import { daftarMapelAdminDb } from "@/lib/data/admin-mapel";

export const metadata: Metadata = {
  title: "Kelola Mapel · Panel Admin",
};

export default function HalamanKelolaMapel() {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
      <Suspense fallback={<MemuatPanelAdmin />}>
        <IsiKelolaMapel />
      </Suspense>
    </main>
  );
}

async function IsiKelolaMapel() {
  const akses = await aksesPanelAdmin();
  if (!akses.boleh) return <AksesAdminDitolak alasan={akses.alasan} />;
  const mapel = await daftarMapelAdminDb();
  return (
    <>
      <h1 className="text-3xl font-semibold text-primary sm:text-4xl">
        Mapel dan sub-mapel
      </h1>
      <p className="mt-3 text-lg text-muted-foreground">
        Daftar mapel yang tampil di katalog, filter jadwal, dan pilihan mapel
        ustad. Mapel yang masih diampu ustad atau dipakai kelas tidak bisa
        dihapus.
      </p>
      <KelolaMapel mapel={mapel} />
    </>
  );
}
