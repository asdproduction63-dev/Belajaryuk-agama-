import {
  KepalaHalaman,
  kelasTombolKepala,
} from "@/components/kepala-halaman";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import {
  AksesAdminDitolak,
  MemuatPanelAdmin,
} from "@/components/panel-admin/akses-admin-ditolak";
import { DaftarUstadAdmin } from "@/components/panel-admin/daftar-ustad-admin";
import { aksesPanelAdmin } from "@/lib/akses-admin";
import { daftarUstadAdminDb } from "@/lib/data/admin-ustad";

export const metadata: Metadata = {
  title: "Daftar Ustad · Panel Admin",
};

export default function HalamanUstadAdmin() {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
      <Suspense fallback={<MemuatPanelAdmin />}>
        <IsiUstadAdmin />
      </Suspense>
    </main>
  );
}

async function IsiUstadAdmin() {
  const akses = await aksesPanelAdmin();
  if (!akses.boleh) return <AksesAdminDitolak alasan={akses.alasan} />;
  const data = await daftarUstadAdminDb({ status: "semua" });
  return (
    <>
      <KepalaHalaman
        label="Panel Admin"
        judul="Daftar ustad"
        deskripsi="Semua ustad beserta mapel yang diampu, cara mengajar, tarif per sesi, dan jumlah kelasnya."
        aksi={
          <Link href="/panel-admin/ustad/baru" className={kelasTombolKepala}>
            Tambah ustad
          </Link>
        }
      />
      <DaftarUstadAdmin data={data} />
    </>
  );
}
