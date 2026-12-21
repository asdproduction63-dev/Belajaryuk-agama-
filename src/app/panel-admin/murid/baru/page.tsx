import { KepalaHalaman } from "@/components/kepala-halaman";
import type { Metadata } from "next";
import { Suspense } from "react";
import {
  AksesAdminDitolak,
  MemuatPanelAdmin,
} from "@/components/panel-admin/akses-admin-ditolak";
import { FormMurid } from "@/components/panel-admin/form-murid";
import { aksesPanelAdmin } from "@/lib/akses-admin";

export const metadata: Metadata = {
  title: "Tambah Murid · Panel Admin",
};

export default function HalamanTambahMurid() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
      <Suspense fallback={<MemuatPanelAdmin />}>
        <IsiTambahMurid />
      </Suspense>
    </main>
  );
}

async function IsiTambahMurid() {
  const akses = await aksesPanelAdmin();
  if (!akses.boleh) return <AksesAdminDitolak alasan={akses.alasan} />;
  return (
    <>
      <KepalaHalaman
        jejak={[{ href: "/panel-admin/murid", label: "Daftar murid" }]}
        halamanIni="Tambah murid"
        judul="Tambah murid"
        deskripsi="Untuk murid yang didaftarkan admin, mis. lewat telepon. Murid juga bisa mendaftar sendiri dari halaman jadwal."
      />
      <FormMurid mode="tambah" />
    </>
  );
}
