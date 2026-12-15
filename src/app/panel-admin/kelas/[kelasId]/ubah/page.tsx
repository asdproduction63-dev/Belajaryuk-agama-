import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  AksesAdminDitolak,
  MemuatPanelAdmin,
} from "@/components/panel-admin/akses-admin-ditolak";
import { AksiKelas } from "@/components/panel-admin/kelas-aksi";
import { FormKelas } from "@/components/panel-admin/kelas-form";
import {
  pilihanMapelKelas,
  pilihanUstadKelas,
} from "@/components/panel-admin/kelas-pilihan";
import { aksesPanelAdmin } from "@/lib/akses-admin";
import { formKelasDb } from "@/lib/data/admin-kelas";
import { daftarMapelAdminDb } from "@/lib/data/admin-mapel";
import { daftarUstadAdminDb } from "@/lib/data/admin-ustad";

export const metadata: Metadata = {
  title: "Ubah Kelas · Panel Admin",
};

// Tanpa generateStaticParams: id kelas berasal dari database, jadi params dibaca saat diminta
// di dalam Suspense bersama pemeriksaan akses.
export default function HalamanUbahKelas({
  params,
}: PageProps<"/panel-admin/kelas/[kelasId]/ubah">) {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
      <Suspense fallback={<MemuatPanelAdmin />}>
        <IsiUbahKelas params={params} />
      </Suspense>
    </main>
  );
}

async function IsiUbahKelas({
  params,
}: {
  params: PageProps<"/panel-admin/kelas/[kelasId]/ubah">["params"];
}) {
  const akses = await aksesPanelAdmin();
  if (!akses.boleh) return <AksesAdminDitolak alasan={akses.alasan} />;
  const { kelasId } = await params;
  const [kelas, mapel, ustad] = await Promise.all([
    formKelasDb(kelasId),
    daftarMapelAdminDb(),
    daftarUstadAdminDb({ status: "semua" }),
  ]);
  if (!kelas) notFound();
  const selesai = kelas.status === "selesai";

  return (
    <>
      <Link
        href="/panel-admin/kelas"
        className="inline-flex min-h-11 items-center text-sm font-medium text-primary underline underline-offset-4"
      >
        ‹ Daftar kelas
      </Link>
      <h1 className="text-3xl font-semibold text-primary sm:text-4xl">
        {selesai ? kelas.judul : `Ubah ${kelas.judul}`}
      </h1>
      {selesai ? (
        <p className="mt-3 text-lg text-muted-foreground">
          Kelas ini sudah selesai, jadi isiannya tidak bisa diubah.{" "}
          {kelas.sudahLewat
            ? "Buat kelas baru bila ingin mengulang materinya."
            : "Buka lagi kelas ini di bawah bila masih akan berlangsung."}
        </p>
      ) : (
        <FormKelas
          mapel={pilihanMapelKelas(mapel)}
          ustad={pilihanUstadKelas(ustad, kelas.ustadId)}
          kelas={{ id: kelasId, data: kelas }}
        />
      )}
      <AksiKelas
        kelasId={kelasId}
        judul={kelas.judul}
        selesai={selesai}
        bisaDibukaLagi={selesai && !kelas.sudahLewat}
        jumlahPendaftaran={kelas.jumlahPendaftaran}
      />
    </>
  );
}
