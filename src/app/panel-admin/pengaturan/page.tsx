import { KepalaHalaman } from "@/components/kepala-halaman";
import type { Metadata } from "next";
import { Suspense } from "react";
import {
  AksesAdminDitolak,
  MemuatPanelAdmin,
} from "@/components/panel-admin/akses-admin-ditolak";
import { FormTarifTransport } from "@/components/panel-admin/form-tarif-transport";
import { TarifRiwayat } from "@/components/panel-admin/tarif-riwayat";
import { aksesPanelAdmin } from "@/lib/akses-admin";
import {
  riwayatTarifAdminDb,
  tarifTransportAdminDb,
} from "@/lib/data/admin-pengaturan";

export const metadata: Metadata = {
  title: "Tarif Transport · Panel Admin",
};

export default function HalamanPengaturan() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
      <Suspense fallback={<MemuatPanelAdmin />}>
        <IsiPengaturan />
      </Suspense>
    </main>
  );
}

async function IsiPengaturan() {
  const akses = await aksesPanelAdmin();
  if (!akses.boleh) return <AksesAdminDitolak alasan={akses.alasan} />;
  const [tarif, riwayat] = await Promise.all([
    tarifTransportAdminDb(),
    riwayatTarifAdminDb(),
  ]);
  return (
    <>
      <KepalaHalaman
        label="Panel Admin"
        judul="Tarif transport"
        deskripsi="Biaya perjalanan ustad ke rumah murid untuk kelas privat di rumah. Dibayar murid di luar tarif sesi."
      />
      <FormTarifTransport tarif={tarif} />
      <TarifRiwayat riwayat={riwayat} />
    </>
  );
}
