import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DaftarKelas } from "@/components/katalog/daftar-kelas";
import { InisialUstad } from "@/components/katalog/inisial-ustad";
import { formatRupiah } from "@/lib/format";
import { detailUstad, semuaMapel, semuaUstad } from "@/lib/katalog";
import { labelModeMengajar } from "@/lib/tipe-katalog";

export async function generateStaticParams() {
  const ustad = await semuaUstad();
  return ustad.map((u) => ({ ustadId: u.id }));
}

export async function generateMetadata({
  params,
}: PageProps<"/katalog/ustad/[ustadId]">): Promise<Metadata> {
  const { ustadId } = await params;
  const detail = await detailUstad(ustadId);
  return { title: detail ? detail.ustad.nama : "Ustad tidak ditemukan" };
}

export default function HalamanDetailUstad({
  params,
}: PageProps<"/katalog/ustad/[ustadId]">) {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
      <Suspense
        fallback={
          <p className="text-muted-foreground" role="status">
            Memuat profil ustad…
          </p>
        }
      >
        <IsiDetailUstad params={params} />
      </Suspense>
    </main>
  );
}

async function IsiDetailUstad({
  params,
}: {
  params: PageProps<"/katalog/ustad/[ustadId]">["params"];
}) {
  const { ustadId } = await params;
  const detail = await detailUstad(ustadId);
  if (!detail) notFound();

  const { ustad, ampuan, kelas } = detail;
  const namaMapel = new Map((await semuaMapel()).map((m) => [m.id, m.nama]));

  return (
    <>
      <nav aria-label="Jejak halaman" className="text-sm">
        <ol className="flex flex-wrap gap-1.5 text-muted-foreground">
          <li>
            <Link
              href="/katalog"
              className="underline underline-offset-4 hover:text-foreground"
            >
              Katalog
            </Link>
          </li>
          <li aria-current="page">/ {ustad.nama}</li>
        </ol>
      </nav>

      <header className="mt-6 flex items-start gap-5">
        <InisialUstad nama={ustad.nama} besar />
        <div>
          <h1 className="text-3xl font-semibold text-primary sm:text-4xl">
            {ustad.nama}
          </h1>
          <p className="mt-1 text-muted-foreground">{ustad.wilayah}</p>
          <p className="mt-3 text-lg">{ustad.bio}</p>
        </div>
      </header>

      <section className="mt-10" aria-labelledby="judul-ampuan">
        <h2 id="judul-ampuan" className="text-2xl font-semibold">
          Mapel yang diampu
        </h2>
        <div className="mt-4 overflow-x-auto rounded-xl border bg-card">
          <table className="w-full text-left">
            <thead className="border-b bg-muted text-sm text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">
                  Mapel
                </th>
                <th
                  scope="col"
                  className="hidden px-4 py-3 font-medium sm:table-cell"
                >
                  Cara belajar
                </th>
                <th scope="col" className="px-4 py-3 text-right font-medium">
                  Tarif per sesi
                </th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {ampuan.map((a) => (
                <tr key={a.mapel.id}>
                  <td className="px-4 py-3">
                    <Link
                      href={`/katalog/mapel/${a.mapel.id}`}
                      className="font-medium text-primary underline underline-offset-4"
                    >
                      {a.mapel.nama}
                    </Link>
                    <span className="block text-sm text-muted-foreground sm:hidden">
                      {labelModeMengajar[a.mode]}
                    </span>
                  </td>
                  <td className="hidden px-4 py-3 sm:table-cell">
                    {labelModeMengajar[a.mode]}
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    {formatRupiah(a.tarifPerSesi)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {ampuan.some((a) => a.mode !== "online") && (
          <p className="mt-3 text-sm text-muted-foreground">
            Untuk belajar di rumah, ada tambahan biaya transport sesuai jarak
            dari lokasi ustad ke rumah murid.
          </p>
        )}
      </section>

      <section className="mt-10" aria-labelledby="judul-jadwal">
        <h2 id="judul-jadwal" className="text-2xl font-semibold">
          Kelas yang dibuka
        </h2>
        <DaftarKelas
          kelas={kelas}
          keterangan={(k) => namaMapel.get(k.mapelId) ?? null}
          kosong="Ustad ini belum membuka kelas. Jadwal baru akan tampil di sini."
        />
        {kelas.length > 0 && (
          <Link
            href={`/jadwal?ustad=${ustad.id}`}
            className="mt-3 inline-flex min-h-11 items-center text-sm font-medium text-primary underline underline-offset-4"
          >
            Lihat di halaman jadwal
          </Link>
        )}
      </section>
    </>
  );
}
