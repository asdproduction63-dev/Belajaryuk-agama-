import { KepalaHalaman } from "@/components/kepala-halaman";
import type { Metadata } from "next";
import { Suspense } from "react";
import {
  AksesAdminDitolak,
  MemuatPanelAdmin,
} from "@/components/panel-admin/akses-admin-ditolak";
import { FormUstad } from "@/components/panel-admin/form-ustad";
import { aksesPanelAdmin } from "@/lib/akses-admin";
import { daftarMapelAdminDb } from "@/lib/data/admin-mapel";

export const metadata: Metadata = {
  title: "Tambah Ustad · Panel Admin",
};

export default function HalamanTambahUstad() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
      <Suspense fallback={<MemuatPanelAdmin />}>
        <IsiTambahUstad />
      </Suspense>
    </main>
  );
}

async function IsiTambahUstad() {
  const akses = await aksesPanelAdmin();
  if (!akses.boleh) return <AksesAdminDitolak alasan={akses.alasan} />;
  const mapel = (await daftarMapelAdminDb()).map(({ id, nama, indukId }) => ({
    id,
    nama,
    indukId,
  }));
  return (
    <>
      <KepalaHalaman
        jejak={[{ href: "/panel-admin/ustad", label: "Daftar ustad" }]}
        halamanIni="Tambah ustad"
        judul="Tambah ustad"
        deskripsi="Isi profil, mapel yang diampu beserta tarifnya, dan titik berangkat bila ustad mengajar di rumah murid."
      />
      <FormUstad mode="tambah" mapel={mapel} />
    </>
  );
}
