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
      <div className="max-w-2xl">
        <h1 className="text-3xl font-semibold text-primary sm:text-4xl">
          Daftar ustad
        </h1>
        <p className="mt-3 text-lg text-muted-foreground">
          Semua ustad beserta mapel yang diampu, cara mengajar, tarif per sesi,
          dan jumlah kelasnya.
        </p>
      </div>
      <Link
        href="/panel-admin/ustad/baru"
        className="mt-6 inline-flex min-h-11 items-center rounded-lg bg-primary px-5 font-semibold text-primary-foreground hover:bg-primary/90"
      >
        Tambah ustad
      </Link>
      <DaftarUstadAdmin data={data} />
    </>
  );
}
