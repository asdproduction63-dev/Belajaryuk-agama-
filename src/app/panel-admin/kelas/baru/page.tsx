import { KepalaHalaman } from "@/components/kepala-halaman";
import type { Metadata } from "next";
import { Suspense } from "react";
import {
  AksesAdminDitolak,
  MemuatPanelAdmin,
} from "@/components/panel-admin/akses-admin-ditolak";
import { FormKelas } from "@/components/panel-admin/kelas-form";
import {
  pilihanMapelKelas,
  pilihanUstadKelas,
} from "@/components/panel-admin/kelas-pilihan";
import { aksesPanelAdmin } from "@/lib/akses-admin";
import { daftarMapelAdminDb } from "@/lib/data/admin-mapel";
import { daftarUstadAdminDb } from "@/lib/data/admin-ustad";

export const metadata: Metadata = {
  title: "Buat Kelas · Panel Admin",
};

export default function HalamanBuatKelas() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
      <Suspense fallback={<MemuatPanelAdmin />}>
        <IsiBuatKelas />
      </Suspense>
    </main>
  );
}

async function IsiBuatKelas() {
  const akses = await aksesPanelAdmin();
  if (!akses.boleh) return <AksesAdminDitolak alasan={akses.alasan} />;
  const [mapel, ustad] = await Promise.all([
    daftarMapelAdminDb(),
    daftarUstadAdminDb({ status: "aktif" }),
  ]);
  return (
    <>
      <KepalaHalaman
        jejak={[{ href: "/panel-admin/kelas", label: "Daftar kelas" }]}
        halamanIni="Buat kelas"
        judul="Buat kelas"
        deskripsi="Kelas online (grup atau privat lewat Zoom atau Google Meet) atau kelas privat dengan ustad datang ke rumah murid. Kelas yang dibuat langsung tampil di jadwal dan bisa didaftari murid."
      />
      <FormKelas
        mapel={pilihanMapelKelas(mapel)}
        ustad={pilihanUstadKelas(ustad)}
      />
    </>
  );
}
