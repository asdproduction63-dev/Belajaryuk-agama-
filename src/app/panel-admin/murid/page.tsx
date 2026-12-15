import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import {
  AksesAdminDitolak,
  MemuatPanelAdmin,
} from "@/components/panel-admin/akses-admin-ditolak";
import { DaftarMuridAdmin } from "@/components/panel-admin/daftar-murid-admin";
import { aksesPanelAdmin } from "@/lib/akses-admin";
import { daftarMuridAdminDb } from "@/lib/data/admin-murid";

export const metadata: Metadata = {
  title: "Daftar Murid · Panel Admin",
};

export default function HalamanMuridAdmin() {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
      <Suspense fallback={<MemuatPanelAdmin />}>
        <IsiMuridAdmin />
      </Suspense>
    </main>
  );
}

async function IsiMuridAdmin() {
  const akses = await aksesPanelAdmin();
  if (!akses.boleh) return <AksesAdminDitolak alasan={akses.alasan} />;
  const data = await daftarMuridAdminDb({ status: "semua" });
  return (
    <>
      <div className="max-w-2xl">
        <h1 className="text-3xl font-semibold text-primary sm:text-4xl">
          Daftar murid
        </h1>
        <p className="mt-3 text-lg text-muted-foreground">
          Semua murid beserta wilayah, status titik rumah, dan pendaftaran
          kelasnya.
        </p>
      </div>
      <Link
        href="/panel-admin/murid/baru"
        className="mt-6 inline-flex min-h-11 items-center rounded-lg bg-primary px-5 font-semibold text-primary-foreground hover:bg-primary/90"
      >
        Tambah murid
      </Link>
      <DaftarMuridAdmin data={data} />
    </>
  );
}
