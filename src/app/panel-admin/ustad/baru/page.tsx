import type { Metadata } from "next";
import Link from "next/link";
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
      <Link
        href="/panel-admin/ustad"
        className="inline-flex min-h-11 items-center text-sm font-medium text-primary underline underline-offset-4"
      >
        ‹ Daftar ustad
      </Link>
      <h1 className="text-3xl font-semibold text-primary sm:text-4xl">
        Tambah ustad
      </h1>
      <p className="mt-3 text-lg text-muted-foreground">
        Isi profil, mapel yang diampu beserta tarifnya, dan titik berangkat bila
        ustad mengajar di rumah murid.
      </p>
      <FormUstad mode="tambah" mapel={mapel} />
    </>
  );
}
