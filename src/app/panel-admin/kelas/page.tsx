import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import {
  AksesAdminDitolak,
  MemuatPanelAdmin,
} from "@/components/panel-admin/akses-admin-ditolak";
import { DaftarKelasAdmin } from "@/components/panel-admin/daftar-kelas-admin";
import { aksesPanelAdmin } from "@/lib/akses-admin";
import { daftarKelasAdminDb } from "@/lib/data/admin-kelas";

export const metadata: Metadata = {
  title: "Daftar Kelas · Panel Admin",
};

export default function HalamanKelasAdmin() {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
      <Suspense fallback={<MemuatPanelAdmin />}>
        <IsiKelasAdmin />
      </Suspense>
    </main>
  );
}

async function IsiKelasAdmin() {
  const akses = await aksesPanelAdmin();
  if (!akses.boleh) return <AksesAdminDitolak alasan={akses.alasan} />;
  const data = await daftarKelasAdminDb({ status: "semua" });
  return (
    <>
      <h1 className="text-3xl font-semibold text-primary sm:text-4xl">
        Daftar kelas
      </h1>
      <p className="mt-3 text-lg text-muted-foreground">
        Semua kelas dari semua ustad. Kelas yang masih berjalan tampil lebih
        dulu, urut jadwal; kelas selesai di bagian akhir.
      </p>
      <Link
        href="/panel-admin/kelas/baru"
        className="mt-6 inline-flex min-h-11 items-center rounded-lg bg-primary px-5 font-semibold text-primary-foreground hover:bg-primary/90"
      >
        Buat kelas
      </Link>
      <DaftarKelasAdmin data={data} />
    </>
  );
}
