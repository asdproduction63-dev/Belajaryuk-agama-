import type { Metadata } from "next";
import Link from "next/link";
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
      <Link
        href="/panel-admin/murid"
        className="inline-flex min-h-11 items-center text-sm font-medium text-primary underline underline-offset-4"
      >
        ‹ Daftar murid
      </Link>
      <h1 className="text-3xl font-semibold text-primary sm:text-4xl">
        Tambah murid
      </h1>
      <p className="mt-3 text-lg text-muted-foreground">
        Untuk murid yang didaftarkan admin, mis. lewat telepon. Murid juga bisa
        mendaftar sendiri dari halaman jadwal.
      </p>
      <FormMurid mode="tambah" />
    </>
  );
}
