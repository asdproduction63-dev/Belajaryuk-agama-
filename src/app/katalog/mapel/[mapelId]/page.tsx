import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DaftarKelas } from "@/components/katalog/daftar-kelas";
import { InisialUstad } from "@/components/katalog/inisial-ustad";
import { KepalaHalaman } from "@/components/kepala-halaman";
import { formatRupiah } from "@/lib/format";
import { detailMapel, semuaMapel, semuaUstad } from "@/lib/katalog";
import { labelModeMengajar } from "@/lib/tipe-katalog";
import { ID_PENGGANTI, paramAtauPengganti } from "@/lib/param-pengganti";

// Tautan di atas pita navy: garis bawah emas agar terbaca sebagai tautan tanpa warna biru.
const kelasTautanKepala =
  "font-semibold text-header-foreground underline decoration-accent decoration-2 underline-offset-4 hover:text-accent";

export async function generateStaticParams() {
  const mapel = await semuaMapel();
  return paramAtauPengganti(
    "mapelId",
    mapel.map((m) => m.id),
  );
}

export async function generateMetadata({
  params,
}: PageProps<"/katalog/mapel/[mapelId]">): Promise<Metadata> {
  const { mapelId } = await params;
  if (mapelId === ID_PENGGANTI) return { title: "Mapel tidak ditemukan" };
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
  if (mapelId === ID_PENGGANTI) notFound();
  const detail = await detailMapel(mapelId);
  if (!detail) notFound();

  const { mapel, induk, subMapel, saudara, pengampu, kelas } = detail;
  const ustad = await semuaUstad();
  const namaUstad = new Map(ustad.map((u) => [u.id, u.nama]));
  const namaMapel = new Map((await semuaMapel()).map((m) => [m.id, m.nama]));

  return (
    <>
      <KepalaHalaman
        jejak={[
          { href: "/katalog", label: "Katalog" },
          ...(induk
            ? [{ href: `/katalog/mapel/${induk.id}`, label: induk.nama }]
            : []),
        ]}
        halamanIni={mapel.nama}
        judul={mapel.nama}
        deskripsi={
          <>
            <p>{mapel.deskripsi}</p>
            {induk && (
              <p className="mt-3 text-base">
                Bagian dari{" "}
                <Link
                  href={`/katalog/mapel/${induk.id}`}
                  className={kelasTautanKepala}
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
                          className={kelasTautanKepala}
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
              <p className="mt-3 text-base">
                Terdiri dari:{" "}
                {subMapel.map((s, i) => (
                  <span key={s.id}>
                    {i > 0 && " dan "}
                    <Link
                      href={`/katalog/mapel/${s.id}`}
                      className={kelasTautanKepala}
                    >
                      {s.nama}
                    </Link>
                  </span>
                ))}
              </p>
            )}
          </>
        }
        aksi={
          <span
            lang="ar"
            dir="rtl"
            aria-hidden
            className="block font-arabic text-6xl leading-none text-accent sm:text-7xl"
          >
            {mapel.ikon}
          </span>
        }
      />

      <section aria-labelledby="judul-pengampu">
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
          <ul className="anim-susul mt-4 grid gap-4 sm:grid-cols-2">
            {pengampu.map(({ ustad: u, ampuan }) => (
              <li key={u.id}>
                <Link
                  href={`/katalog/ustad/${u.id}`}
                  className="kartu-angkat flex h-full gap-4 rounded-2xl border bg-card p-5 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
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

      <section className="mt-14" aria-labelledby="judul-jadwal">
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
