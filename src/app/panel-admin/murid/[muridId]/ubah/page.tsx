import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  AksesAdminDitolak,
  MemuatPanelAdmin,
} from "@/components/panel-admin/akses-admin-ditolak";
import { FormMurid } from "@/components/panel-admin/form-murid";
import { LabelNonaktif } from "@/components/panel-admin/status-aktif";
import { BagianHapusData } from "@/components/panel-admin/ustad-murid-hapus";
import { aksesPanelAdmin } from "@/lib/akses-admin";
import { formMuridDb } from "@/lib/data/admin-murid";

export const metadata: Metadata = {
  title: "Ubah Data Murid · Panel Admin",
};

// Tanpa generateStaticParams: id murid baru diketahui saat diminta, jadi params, data, dan
// pemeriksaan akses dibaca di dalam Suspense.
export default function HalamanUbahMurid({
  params,
}: PageProps<"/panel-admin/murid/[muridId]/ubah">) {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
      <Suspense fallback={<MemuatPanelAdmin />}>
        <IsiUbahMurid params={params} />
      </Suspense>
    </main>
  );
}

async function IsiUbahMurid({
  params,
}: {
  params: PageProps<"/panel-admin/murid/[muridId]/ubah">["params"];
}) {
  const akses = await aksesPanelAdmin();
  if (!akses.boleh) return <AksesAdminDitolak alasan={akses.alasan} />;
  const { muridId } = await params;
  const data = await formMuridDb(muridId);
  if (!data) notFound();

  const { nama, telepon, wilayah, alamat, lokasi } = data;

  return (
    <>
      <Link
        href="/panel-admin/murid"
        className="inline-flex min-h-11 items-center text-sm font-medium text-primary underline underline-offset-4"
      >
        ‹ Daftar murid
      </Link>
      <h1 className="flex flex-wrap items-center gap-3 text-3xl font-semibold text-primary sm:text-4xl">
        Ubah data {data.nama}
        {!data.statusAktif && <LabelNonaktif />}
      </h1>
      <p className="mt-2 break-all text-muted-foreground">
        Email masuk: {data.email}
      </p>
      <FormMurid
        mode="ubah"
        muridId={muridId}
        nilaiAwal={{ nama, telepon, wilayah, alamat, lokasi }}
      />
      <BagianHapusData
        url={`/api/admin/murid/${encodeURIComponent(muridId)}`}
        nama={data.nama}
        jenis="murid"
        syarat="Hanya untuk data yang salah input: murid yang belum pernah mendaftar kelas. Murid yang sudah pernah mendaftar cukup dinonaktifkan dari daftar murid."
        kembaliKe="/panel-admin/murid"
      />
    </>
  );
}
