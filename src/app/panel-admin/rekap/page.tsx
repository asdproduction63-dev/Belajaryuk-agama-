import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BadgeStatusBayar } from "@/components/biaya/badge-status-bayar";
import {
  AksesAdminDitolak,
  MemuatPanelAdmin,
} from "@/components/panel-admin/akses-admin-ditolak";
import { aksesPanelAdmin } from "@/lib/akses-admin";
import { formatRupiah, formatTanggal } from "@/lib/format";
import {
  BATAS_BARIS,
  rekapAdminDb,
  type BarisRekap,
} from "@/lib/data/rekap-admin";
import { formatKm } from "@/lib/transport";
import { cn } from "@/lib/utils";
import { skemaQueryRekap, type SaringRekap } from "@/lib/validasi/rekap";

export const metadata: Metadata = {
  title: "Rekap · Panel Admin",
};

const pilihanCara: { nilai: SaringRekap["cara"]; label: string }[] = [
  { nilai: "semua", label: "Semua cara" },
  { nilai: "rumah", label: "Datang ke rumah" },
  { nilai: "online", label: "Online" },
];

const namaBulan = new Intl.DateTimeFormat("id-ID", {
  month: "long",
  year: "numeric",
  timeZone: "Asia/Jakarta",
});
const labelPeriode = (p: string) =>
  p === "semua"
    ? "Semua periode"
    : namaBulan.format(new Date(`${p}-01T12:00:00+07:00`));

export default function HalamanRekapAdmin({
  searchParams,
}: PageProps<"/panel-admin/rekap">) {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
      <Suspense fallback={<MemuatPanelAdmin />}>
        <IsiRekapAdmin searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

function tautanSaring(saring: SaringRekap, ubah: Partial<SaringRekap>) {
  const s = { ...saring, ...ubah };
  const q = new URLSearchParams();
  if (s.periode !== "semua") q.set("periode", s.periode);
  if (s.ustad !== "semua") q.set("ustad", s.ustad);
  if (s.cara !== "semua") q.set("cara", s.cara);
  const teks = q.toString();
  return `/panel-admin/rekap${teks ? `?${teks}` : ""}`;
}

// Uang hanya dihitung dari pendaftaran yang disetujui atau selesai: yang menunggu belum
// ditagih, yang ditolak tidak ditagih.
const ditagih = (b: BarisRekap) =>
  b.status === "disetujui" || b.status === "selesai";

function hitung(baris: BarisRekap[]) {
  const tertagih = baris.filter(ditagih);
  const biayaKelas = tertagih.reduce((n, b) => n + b.biayaKelas, 0);
  const transport = tertagih.reduce((n, b) => n + (b.transport?.biaya ?? 0), 0);
  const km = tertagih.reduce((n, b) => n + (b.transport?.jarakKm ?? 0), 0);
  const belumDibayar = tertagih.reduce(
    (n, b) =>
      n +
      (b.bayar?.kelas === "belum_bayar" ? b.biayaKelas : 0) +
      (b.bayar?.transport === "belum_bayar" ? (b.transport?.biaya ?? 0) : 0),
    0,
  );
  const jumlah = (s: BarisRekap["status"]) =>
    baris.filter((b) => b.status === s).length;
  return {
    tertagih,
    biayaKelas,
    transport,
    km,
    belumDibayar,
    status: {
      disetujui: jumlah("disetujui"),
      selesai: jumlah("selesai"),
      menunggu: jumlah("menunggu"),
      ditolak: jumlah("ditolak"),
    },
  };
}

async function IsiRekapAdmin({
  searchParams,
}: {
  searchParams: PageProps<"/panel-admin/rekap">["searchParams"];
}) {
  const akses = await aksesPanelAdmin();
  if (!akses.boleh) return <AksesAdminDitolak alasan={akses.alasan} />;
  const sp = await searchParams;
  const satu = (v: string | string[] | undefined) =>
    typeof v === "string" ? v : undefined;
  const saring = skemaQueryRekap.parse({
    periode: satu(sp.periode),
    ustad: satu(sp.ustad),
    cara: satu(sp.cara),
  });
  const data = await rekapAdminDb(saring);
  const angka = hitung(data.baris);
  const adaSaring =
    saring.periode !== "semua" ||
    saring.ustad !== "semua" ||
    saring.cara !== "semua";

  const perUstad = data.ustad
    .map((u) => {
      const milik = data.baris.filter((b) => b.ustad.id === u.id);
      return { ustad: u, ...hitung(milik), total: milik.length };
    })
    .filter((r) => r.total > 0);
  const kunjungan = angka.tertagih.filter((b) => b.keRumah);
  const namaUstadDipilih = data.ustad.find((u) => u.id === saring.ustad)?.nama;

  return (
    <>
      <p className="font-medium text-muted-foreground">Panel Admin</p>
      <h1 className="text-3xl font-semibold text-primary sm:text-4xl">Rekap</h1>
      <p className="mt-3 max-w-2xl text-lg text-muted-foreground">
        Pendaftaran, biaya kelas, dan biaya transport per ustad dan periode.
        Biaya dihitung dari pendaftaran yang disetujui atau sudah selesai.
      </p>
      {data.terpotong && (
        <p className="mt-4 max-w-2xl rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground">
          Hanya {BATAS_BARIS} pendaftaran terbaru yang ditampilkan, jadi angka
          di bawah belum mencakup semuanya. Pilih periode atau ustad untuk rekap
          yang lengkap.
        </p>
      )}

      <div className="mt-6 space-y-4 rounded-xl border bg-card p-4 sm:p-5">
        <nav aria-label="Saring periode" className="flex flex-wrap gap-2">
          {["semua", ...data.periodeTersedia].map((p) => (
            <Link
              key={p}
              href={tautanSaring(saring, { periode: p })}
              aria-current={saring.periode === p ? "true" : undefined}
              className={cn(
                "inline-flex min-h-11 items-center rounded-lg border px-4 font-medium hover:bg-muted",
                saring.periode === p &&
                  "border-primary bg-primary text-primary-foreground hover:bg-primary/90",
              )}
            >
              {labelPeriode(p)}
            </Link>
          ))}
        </nav>
        <nav aria-label="Saring cara belajar" className="flex flex-wrap gap-2">
          {pilihanCara.map((p) => (
            <Link
              key={p.nilai}
              href={tautanSaring(saring, { cara: p.nilai })}
              aria-current={saring.cara === p.nilai ? "true" : undefined}
              className={cn(
                "inline-flex min-h-11 items-center rounded-lg border px-4 text-sm font-medium hover:bg-muted",
                saring.cara === p.nilai &&
                  "border-primary text-primary underline decoration-2 underline-offset-4",
              )}
            >
              {p.label}
            </Link>
          ))}
        </nav>
        <form
          action="/panel-admin/rekap"
          className="flex flex-col gap-2 sm:flex-row sm:items-center"
        >
          {saring.periode !== "semua" && (
            <input type="hidden" name="periode" value={saring.periode} />
          )}
          {saring.cara !== "semua" && (
            <input type="hidden" name="cara" value={saring.cara} />
          )}
          <label htmlFor="saring-ustad" className="font-medium sm:shrink-0">
            Ustad
          </label>
          <select
            id="saring-ustad"
            name="ustad"
            defaultValue={saring.ustad}
            className="h-11 min-w-0 flex-1 rounded-lg border border-input bg-background px-3 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <option value="semua">Semua ustad</option>
            {data.ustad.map((u) => (
              <option key={u.id} value={u.id}>
                {u.nama}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="inline-flex min-h-11 items-center justify-center rounded-lg border border-primary px-4 font-semibold text-primary hover:bg-primary/5"
          >
            Tampilkan
          </button>
        </form>
        {adaSaring && (
          <p className="text-sm text-muted-foreground">
            Menampilkan{" "}
            {saring.periode === "semua"
              ? "semua periode"
              : labelPeriode(saring.periode)}
            {namaUstadDipilih && `, ${namaUstadDipilih}`}
            {saring.cara !== "semua" &&
              `, ${saring.cara === "rumah" ? "datang ke rumah" : "online"}`}
            .{" "}
            <Link
              href="/panel-admin/rekap"
              className="inline-flex min-h-11 items-center font-medium text-primary underline underline-offset-4 sm:min-h-0"
            >
              Hapus saringan
            </Link>
          </p>
        )}
      </div>

      {data.baris.length === 0 ? (
        <div className="mt-6 rounded-xl border bg-card p-5">
          <p className="font-medium">
            Tidak ada pendaftaran untuk saringan ini.
          </p>
          <p className="mt-1 text-muted-foreground">
            Coba periode lain atau pilih semua ustad.{" "}
            <Link
              href="/panel-admin/rekap"
              className="font-medium text-primary underline underline-offset-4"
            >
              Tampilkan semua
            </Link>
          </p>
        </div>
      ) : (
        <>
          <section aria-labelledby="judul-angka" className="mt-6">
            <h2 id="judul-angka" className="sr-only">
              Angka ringkas
            </h2>
            <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Angka
                label="Pendaftaran"
                nilai={String(data.baris.length)}
                keterangan={`${angka.status.disetujui + angka.status.selesai} disetujui atau selesai, ${angka.status.menunggu} menunggu, ${angka.status.ditolak} ditolak`}
              />
              <Angka
                label="Biaya kelas"
                nilai={formatRupiah(angka.biayaKelas)}
                keterangan={`Dari ${angka.tertagih.length} pendaftaran yang ditagih`}
              />
              <Angka
                label="Biaya transport"
                nilai={formatRupiah(angka.transport)}
                keterangan={`${kunjungan.length} kunjungan ke rumah, total ${formatKm(angka.km)}`}
              />
              <Angka
                label="Belum dibayar"
                nilai={formatRupiah(angka.belumDibayar)}
                keterangan="Tagihan kelas dan transport yang belum dibayar murid"
                sorot={angka.belumDibayar > 0}
              />
            </dl>
          </section>

          <section aria-labelledby="judul-per-ustad" className="mt-10">
            <h2 id="judul-per-ustad" className="text-2xl font-semibold">
              Per ustad
            </h2>
            <div
              // Bisa digulir ke samping di layar sempit; tabIndex agar bisa digulir dengan
              // keyboard.
              tabIndex={0}
              role="region"
              aria-labelledby="judul-per-ustad"
              className="mt-3 overflow-x-auto rounded-xl border bg-card focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              <table className="w-full min-w-[40rem] text-left text-sm tabular-nums">
                <caption className="sr-only">
                  Rekap pendaftaran dan biaya per ustad
                </caption>
                <thead className="border-b bg-muted/50 text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-medium">
                      Ustad
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3 text-right font-medium"
                    >
                      Pendaftaran
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3 text-right font-medium"
                    >
                      Ke rumah
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3 text-right font-medium"
                    >
                      Biaya kelas
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3 text-right font-medium"
                    >
                      Transport
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3 text-right font-medium"
                    >
                      Belum dibayar
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {perUstad.map((r) => (
                    <tr key={r.ustad.id}>
                      <th scope="row" className="px-4 py-3 font-medium">
                        <Link
                          href={tautanSaring(saring, { ustad: r.ustad.id })}
                          className="underline-offset-4 hover:text-primary hover:underline"
                        >
                          {r.ustad.nama}
                        </Link>
                      </th>
                      <td className="px-4 py-3 text-right">
                        {r.total}
                        <span className="block text-xs text-muted-foreground">
                          {r.tertagih.length} ditagih
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {r.tertagih.filter((b) => b.keRumah).length}
                        {r.km > 0 && (
                          <span className="block text-xs text-muted-foreground">
                            {formatKm(r.km)}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        {formatRupiah(r.biayaKelas)}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        {formatRupiah(r.transport)}
                      </td>
                      <td
                        className={cn(
                          "px-4 py-3 text-right whitespace-nowrap",
                          r.belumDibayar > 0 &&
                            "font-semibold text-destructive",
                        )}
                      >
                        {formatRupiah(r.belumDibayar)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                {perUstad.length > 1 && (
                  <tfoot className="border-t-2 font-semibold">
                    <tr>
                      <th scope="row" className="px-4 py-3">
                        Total
                      </th>
                      <td className="px-4 py-3 text-right">
                        {data.baris.length}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {kunjungan.length}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        {formatRupiah(angka.biayaKelas)}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        {formatRupiah(angka.transport)}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        {formatRupiah(angka.belumDibayar)}
                      </td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </section>

          {saring.cara !== "online" && (
            <section aria-labelledby="judul-kunjungan" className="mt-10">
              <h2 id="judul-kunjungan" className="text-2xl font-semibold">
                Kunjungan ke rumah murid
              </h2>
              <p className="mt-1 text-muted-foreground">
                Jarak dan biaya transport yang dikunci saat pendaftaran, terbaru
                di atas.
              </p>
              {kunjungan.length === 0 ? (
                <p className="mt-3 rounded-xl border bg-card p-5 text-muted-foreground">
                  Tidak ada kunjungan ke rumah yang ditagih pada saringan ini.
                </p>
              ) : (
                <div
                  tabIndex={0}
                  role="region"
                  aria-labelledby="judul-kunjungan"
                  className="mt-3 overflow-x-auto rounded-xl border bg-card focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                >
                  <table className="w-full min-w-[44rem] text-left text-sm tabular-nums">
                    <caption className="sr-only">
                      Daftar kunjungan ke rumah murid beserta biaya transport
                    </caption>
                    <thead className="border-b bg-muted/50 text-muted-foreground">
                      <tr>
                        <th scope="col" className="px-4 py-3 font-medium">
                          Tanggal
                        </th>
                        <th scope="col" className="px-4 py-3 font-medium">
                          Murid dan kelas
                        </th>
                        <th scope="col" className="px-4 py-3 font-medium">
                          Ustad
                        </th>
                        <th
                          scope="col"
                          className="px-4 py-3 text-right font-medium"
                        >
                          Jarak × tarif
                        </th>
                        <th
                          scope="col"
                          className="px-4 py-3 text-right font-medium"
                        >
                          Transport
                        </th>
                        <th scope="col" className="px-4 py-3 font-medium">
                          Status bayar
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {kunjungan.map((b) => (
                        <tr key={b.id}>
                          <td className="px-4 py-3 whitespace-nowrap">
                            {formatTanggal(b.mulaiPada)}
                          </td>
                          <td className="px-4 py-3">
                            <span className="font-medium">{b.murid}</span>
                            <span className="block text-xs text-muted-foreground">
                              {b.kelas}
                            </span>
                          </td>
                          <td className="px-4 py-3">{b.ustad.nama}</td>
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            {b.transport ? (
                              <>
                                {formatKm(b.transport.jarakKm)} ×{" "}
                                {formatRupiah(b.transport.tarifPerKm)}
                              </>
                            ) : (
                              <span className="text-destructive">
                                Titik rumah belum ada
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right font-medium whitespace-nowrap">
                            {b.transport
                              ? formatRupiah(b.transport.biaya)
                              : "–"}
                          </td>
                          <td className="px-4 py-3">
                            {b.bayar?.transport ? (
                              <BadgeStatusBayar
                                status={b.bayar.transport}
                                ukuran="ringkas"
                              />
                            ) : (
                              <span className="text-xs text-muted-foreground">
                                Belum ditagih
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}
        </>
      )}
    </>
  );
}

function Angka({
  label,
  nilai,
  keterangan,
  sorot = false,
}: {
  label: string;
  nilai: string;
  keterangan: string;
  sorot?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-xl border bg-card p-4",
        sorot && "border-destructive/50",
      )}
    >
      <dt className="text-sm font-medium text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-2xl font-semibold tabular-nums">{nilai}</dd>
      <dd className="mt-1 text-sm text-muted-foreground">{keterangan}</dd>
    </div>
  );
}
