import { KepalaHalaman } from "@/components/kepala-halaman";
import type { Metadata } from "next";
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
      <KepalaHalaman
        jejak={[{ href: "/panel-admin/ustad", label: "Daftar ustad" }]}
        halamanIni="Ubah data"
        judul={`Ubah data ${data.nama}`}
        deskripsi={
          <>
            {!data.statusAktif && (
              <span className="mb-2 block">
                <LabelNonaktif />
              </span>
            )}
            <span className="block text-base break-all">
              Email masuk: {data.email}
            </span>
            <span className="mt-3 block">
              Perubahan tarif berlaku untuk pendaftaran berikutnya. Pendaftaran
              yang sudah ada tetap memakai tarif saat murid mendaftar.
            </span>
          </>
        }
      />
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
