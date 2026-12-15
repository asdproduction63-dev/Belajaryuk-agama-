import type { Metadata } from "next";
import { KelasSayaView } from "@/components/kelas-saya/kelas-saya-view";
import { detailKelas, semuaKelas, type DetailKelas } from "@/lib/katalog";

export const metadata: Metadata = {
  title: "Riwayat Kelas",
};

export default async function HalamanRiwayatKelas() {
  // Sementara: kirim rincian semua kelas; pendaftaran murid dibaca di browser.
  const kelas = (
    await Promise.all((await semuaKelas()).map((k) => detailKelas(k.id)))
  ).filter((d): d is DetailKelas => d !== null);

  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-semibold text-primary sm:text-4xl">
          Riwayat Kelas
        </h1>
        <p className="mt-3 text-lg text-muted-foreground">
          Kelas yang sudah selesai dan pendaftaran yang ditolak.
        </p>
        <p className="mt-4 rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground">
          Halaman ini masih memakai data contoh ditambah pendaftaran yang Anda
          buat di browser ini. Riwayat asli akun murid Anda tampil di sini
          setelah tersambung ke server.
        </p>
      </div>

      <KelasSayaView kelas={kelas} tampilan="riwayat" />
    </main>
  );
}
