import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DaftarKelas } from "@/components/katalog/daftar-kelas";
import { InisialUstad } from "@/components/katalog/inisial-ustad";
import { formatRupiah } from "@/lib/format";
import { detailMapel, semuaMapel, semuaUstad } from "@/lib/katalog";
import { labelModeMengajar } from "@/lib/mock/katalog";

export async function generateStaticParams() {
  const mapel = await semuaMapel();
  return mapel.map((m) => ({ mapelId: m.id }));
}

export async function generateMetadata({
  params,
}: PageProps<"/katalog/mapel/[mapelId]">): Promise<Metadata> {
  const { mapelId } = await params;
  const detail = await detailMapel(mapelId);
  return {
    title: detail ? `Mapel ${detail.mapel.nama}` : "Mapel tidak ditemukan",
  };
}

export default function HalamanDetailMapel({
  params,
}: PageProps<"/katalog/mapel/[mapelId]">) {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
      <Suspense
        fallback={
          <p className="text-muted-foreground" role="status">
            Memuat data mapel…
          </p>
        }
      >
        <IsiDetailMapel params={params} />
      </Suspense>
    </main>
  );
}

async function IsiDetailMapel({
  params,
}: {
  params: PageProps<"/katalog/mapel/[mapelId]">["params"];
}) {
  const { mapelId } = await params;
  const detail = await detailMapel(mapelId);
  if (!detail) notFound();

  const { mapel, induk, subMapel, saudara, pengampu, kelas } = detail;
  const ustad = await semuaUstad();
  const namaUstad = new Map(ustad.map((u) => [u.id, u.nama]));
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
          {induk && (
            <li>
              /{" "}
              <Link
                href={`/katalog/mapel/${induk.id}`}
                className="underline underline-offset-4 hover:text-foreground"
              >
                {induk.nama}
              </Link>
            </li>
          )}
          <li aria-current="page">/ {mapel.nama}</li>
        </ol>
      </nav>

      <header className="mt-6 flex flex-col-reverse gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold text-primary sm:text-4xl">
            {mapel.nama}
          </h1>
          <p className="mt-2 text-lg text-muted-foreground">
            {mapel.deskripsi}
          </p>
          {induk && (
            <p className="mt-3">
              Bagian dari{" "}
              <Link
                href={`/katalog/mapel/${induk.id}`}
                className="font-medium text-primary underline underline-offset-4"
              >
                {induk.nama}
              </Link>
              {saudara.length > 0 && (
                <>
                  , bersama{" "}
                  {saudara.map((s, i) => (
                    <span key={s.id}>
                      {i > 0 && " dan "}
                      <Link
                        href={`/katalog/mapel/${s.id}`}
                        className="font-medium text-primary underline underline-offset-4"
                      >
                        {s.nama}
                      </Link>
                    </span>
                  ))}
                </>
              )}
              .
            </p>
          )}
          {subMapel.length > 0 && (
            <p className="mt-3">
              Terdiri dari:{" "}
              {subMapel.map((s, i) => (
                <span key={s.id}>
                  {i > 0 && " dan "}
                  <Link
                    href={`/katalog/mapel/${s.id}`}
                    className="font-medium text-primary underline underline-offset-4"
                  >
                    {s.nama}
                  </Link>
                </span>
              ))}
            </p>
          )}
        </div>
        <span
          lang="ar"
          dir="rtl"
          aria-hidden
          className="font-arabic text-5xl text-primary/80"
        >
          {mapel.ikon}
        </span>
      </header>

      <section className="mt-10" aria-labelledby="judul-pengampu">
        <h2 id="judul-pengampu" className="text-2xl font-semibold">
          Ustad pengampu
        </h2>
        {pengampu.length === 0 ? (
          <p className="mt-2 text-muted-foreground">
            Belum ada ustad yang mengampu mapel ini. Silakan cek mapel lain di{" "}
            <Link
              href="/katalog"
              className="text-primary underline underline-offset-4"
            >
              katalog
            </Link>
            .
          </p>
        ) : (
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {pengampu.map(({ ustad: u, ampuan }) => (
              <li key={u.id}>
                <Link
                  href={`/katalog/ustad/${u.id}`}
                  className="flex h-full gap-4 rounded-xl border bg-card p-5 transition-colors hover:border-primary focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                >
                  <InisialUstad nama={u.nama} />
                  <div className="min-w-0">
                    <p className="font-heading text-lg font-semibold">
                      {u.nama}
                    </p>
                    <p className="text-sm text-muted-foreground">{u.wilayah}</p>
                    <ul className="mt-2 space-y-0.5 text-sm">
                      {ampuan.map((a) => (
                        <li key={a.mapelId}>
                          {subMapel.length > 0 && (
                            <span className="font-medium">
                              {namaMapel.get(a.mapelId)}:{" "}
                            </span>
                          )}
                          {labelModeMengajar[a.mode]} ·{" "}
                          {formatRupiah(a.tarifPerSesi)}/sesi
                        </li>
                      ))}
                    </ul>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-10" aria-labelledby="judul-jadwal">
        <h2 id="judul-jadwal" className="text-2xl font-semibold">
          Jadwal kelas
        </h2>
        <DaftarKelas
          kelas={kelas}
          keterangan={(k) => namaUstad.get(k.ustadId) ?? null}
          kosong="Belum ada kelas yang dibuka untuk mapel ini."
        />
        {kelas.length > 0 && (
          <Link
            href={`/jadwal?mapel=${mapel.id}`}
            className="mt-3 inline-flex min-h-11 items-center text-sm font-medium text-primary underline underline-offset-4"
          >
            Saring jadwal per ustad di halaman jadwal
          </Link>
        )}
      </section>
    </>
  );
}
