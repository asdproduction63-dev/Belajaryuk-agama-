import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  AksesAdminDitolak,
  MemuatPanelAdmin,
} from "@/components/panel-admin/akses-admin-ditolak";
import { FormUstad } from "@/components/panel-admin/form-ustad";
import { LabelNonaktif } from "@/components/panel-admin/status-aktif";
import { BagianHapusData } from "@/components/panel-admin/ustad-murid-hapus";
import { aksesPanelAdmin } from "@/lib/akses-admin";
import { daftarMapelAdminDb } from "@/lib/data/admin-mapel";
import { formUstadDb } from "@/lib/data/admin-ustad";

export const metadata: Metadata = {
  title: "Ubah Data Ustad · Panel Admin",
};

// Tanpa generateStaticParams: id ustad baru diketahui saat diminta, jadi params, data, dan
// pemeriksaan akses dibaca di dalam Suspense.
export default function HalamanUbahUstad({
  params,
}: PageProps<"/panel-admin/ustad/[ustadId]/ubah">) {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
      <Suspense fallback={<MemuatPanelAdmin />}>
        <IsiUbahUstad params={params} />
      </Suspense>
    </main>
  );
}

async function IsiUbahUstad({
  params,
}: {
  params: PageProps<"/panel-admin/ustad/[ustadId]/ubah">["params"];
}) {
  const akses = await aksesPanelAdmin();
  if (!akses.boleh) return <AksesAdminDitolak alasan={akses.alasan} />;
  const { ustadId } = await params;
  const [data, semuaMapel] = await Promise.all([
    formUstadDb(ustadId),
    daftarMapelAdminDb(),
  ]);
  if (!data) notFound();

  const mapel = semuaMapel.map(({ id, nama, indukId }) => ({
    id,
    nama,
    indukId,
  }));
  const { nama, telepon, wilayah, bio, lokasi, mengampu } = data;

  return (
    <>
      <Link
        href="/panel-admin/ustad"
        className="inline-flex min-h-11 items-center text-sm font-medium text-primary underline underline-offset-4"
      >
        ‹ Daftar ustad
      </Link>
      <h1 className="flex flex-wrap items-center gap-3 text-3xl font-semibold text-primary sm:text-4xl">
        Ubah data {data.nama}
        {!data.statusAktif && <LabelNonaktif />}
      </h1>
      <p className="mt-2 break-all text-muted-foreground">
        Email masuk: {data.email}
      </p>
      <p className="mt-3 text-lg text-muted-foreground">
        Perubahan tarif berlaku untuk pendaftaran berikutnya. Pendaftaran yang
        sudah ada tetap memakai tarif saat murid mendaftar.
      </p>
      <FormUstad
        mode="ubah"
        mapel={mapel}
        ustadId={ustadId}
        nilaiAwal={{ nama, telepon, wilayah, bio, lokasi, mengampu }}
      />
      <BagianHapusData
        url={`/api/admin/ustad/${encodeURIComponent(ustadId)}`}
        nama={data.nama}
        jenis="ustad"
        syarat="Hanya untuk data yang salah input: ustad yang belum pernah punya kelas. Ustad yang sudah pernah mengajar cukup dinonaktifkan dari daftar ustad."
        kembaliKe="/panel-admin/ustad"
      />
    </>
  );
}
