import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PendaftaranKelas } from "@/components/pendaftaran/pendaftaran-kelas";
import { pendaftaranMurid } from "@/lib/data/pendaftaran";
import { detailKelas, pilihanKelasSerupa } from "@/lib/katalog";
import type { PendaftaranTerkirim } from "@/lib/pendaftaran";
import { penggunaSaatIni } from "@/lib/sesi";

export async function generateMetadata({
  params,
}: PageProps<"/kelas/[kelasId]/daftar">): Promise<Metadata> {
  const { kelasId } = await params;
  const detail = await detailKelas(kelasId);
  return {
    title: detail ? `Daftar ${detail.kelas.judul}` : "Kelas tidak ditemukan",
  };
}

export default function HalamanDaftarKelas({
  params,
}: PageProps<"/kelas/[kelasId]/daftar">) {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
      <Suspense
        fallback={
          <p role="status" className="text-muted-foreground">
            Memuat data kelas…
          </p>
        }
      >
        <IsiDaftarKelas params={params} />
      </Suspense>
    </main>
  );
}

async function IsiDaftarKelas({
  params,
}: {
  params: PageProps<"/kelas/[kelasId]/daftar">["params"];
}) {
  const { kelasId } = await params;
  const [pilihan, pengguna] = await Promise.all([
    pilihanKelasSerupa(kelasId),
    penggunaSaatIni(),
  ]);
  if (pilihan.length === 0) notFound();

  // Pendaftaran aktif murid ini di kelas-kelas pilihan, agar formulir langsung
  // menampilkan "sudah terdaftar" dan tidak mengirim dua kali.
  const terdaftar: Record<string, PendaftaranTerkirim> = {};
  if (pengguna?.peran === "murid" && pengguna.muridId) {
    for (const p of await pendaftaranMurid(pengguna.muridId)) {
      if (p.status === "menunggu" || p.status === "disetujui") {
        terdaftar[p.kelas.id] = {
          status: p.status,
          catatan: p.catatan,
          dibuatPada: p.dibuatPada,
        };
      }
    }
  }
  const akun = !pengguna
    ? "tamu"
    : pengguna.peran === "murid"
      ? "murid"
      : "bukan_murid";

  return (
    <>
      <nav aria-label="Jejak halaman" className="text-sm">
        <ol className="flex flex-wrap gap-1.5 text-muted-foreground">
          <li>
            <Link
              href="/jadwal"
              className="underline underline-offset-4 hover:text-foreground"
            >
              Jadwal Kelas
            </Link>
          </li>
          <li aria-current="page">/ Daftar kelas</li>
        </ol>
      </nav>

      <h1 className="mt-6 text-3xl font-semibold text-primary sm:text-4xl">
        Daftar kelas
      </h1>

      <PendaftaranKelas
        pilihan={pilihan}
        awalId={kelasId}
        akun={akun}
        terdaftar={terdaftar}
      />
    </>
  );
}
