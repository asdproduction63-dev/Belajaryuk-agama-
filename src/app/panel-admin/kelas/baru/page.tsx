import type { Metadata } from "next";
import Link from "next/link";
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
      <Link
        href="/panel-admin/kelas"
        className="inline-flex min-h-11 items-center text-sm font-medium text-primary underline underline-offset-4"
      >
        ‹ Daftar kelas
      </Link>
      <h1 className="text-3xl font-semibold text-primary sm:text-4xl">
        Buat kelas
      </h1>
      <p className="mt-3 text-lg text-muted-foreground">
        Kelas online (grup atau privat lewat Zoom atau Google Meet) atau kelas
        privat dengan ustad datang ke rumah murid. Kelas yang dibuat langsung
        tampil di jadwal dan bisa didaftari murid.
      </p>
      <FormKelas
        mapel={pilihanMapelKelas(mapel)}
        ustad={pilihanUstadKelas(ustad)}
      />
    </>
  );
}
