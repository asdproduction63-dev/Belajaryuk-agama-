import type { Metadata } from "next";
import { Suspense } from "react";
import {
  AksesDitolak,
  MemuatPanel,
} from "@/components/panel-ustad/akses-ditolak";
import { aksesPanelUstad } from "@/lib/akses-ustad";
import { JadwalMengajar } from "@/components/panel-ustad/jadwal-mengajar";
import { PersetujuanPendaftaran } from "@/components/panel-ustad/persetujuan-pendaftaran";
import { formatRupiah } from "@/lib/format";
import { labelModeMengajar } from "@/lib/tipe-katalog";
import { berandaPanelUstad } from "@/lib/panel-ustad";

export const metadata: Metadata = {
  title: "Panel Ustad",
};

export default function HalamanPanelUstad() {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
      <Suspense fallback={<MemuatPanel />}>
        <IsiPanelUstad />
      </Suspense>
    </main>
  );
}

// Akses diperiksa sebelum data panel dibaca; pengguna selain ustad tidak menerima datanya.
async function IsiPanelUstad() {
  const akses = await aksesPanelUstad();
  if (!akses.boleh) return <AksesDitolak alasan={akses.alasan} />;
  const data = await berandaPanelUstad(akses.ustadId);
  if (!data) return <AksesDitolak alasan="profil_belum_ada" />;
  const { ustad, kelasMendatang, perluKeputusan, mengampu } = data;

  return (
    <>
      <div className="max-w-2xl">
        <p className="font-medium text-muted-foreground">Panel Ustad</p>
        <h1 className="text-3xl font-semibold text-primary sm:text-4xl">
          Assalamu&apos;alaikum, {ustad.nama}
        </h1>
        <p className="mt-3 text-lg text-muted-foreground">
          Pendaftaran yang perlu Anda putuskan, jadwal mengajar per pekan, dan
          mapel yang Anda ampu.
        </p>
      </div>

      <div className="mt-10 space-y-12">
        <section
          id="perlu-keputusan"
          aria-labelledby="judul-keputusan"
          className="scroll-mt-6"
        >
          <h2 id="judul-keputusan" className="text-2xl font-semibold">
            Pendaftaran menunggu keputusan
          </h2>
          <PersetujuanPendaftaran daftar={perluKeputusan} />
        </section>

        <section aria-labelledby="judul-jadwal">
          <h2 id="judul-jadwal" className="text-2xl font-semibold">
            Jadwal mengajar
          </h2>
          <p className="mt-1 text-muted-foreground">
            Senin sampai Minggu, waktu WIB. Pakai tombol untuk melihat pekan
            lain.
          </p>
          <JadwalMengajar kelas={kelasMendatang} />
        </section>

        <section aria-labelledby="judul-mapel">
          <h2 id="judul-mapel" className="text-2xl font-semibold">
            Mapel yang Anda ampu
          </h2>
          <p className="mt-1 text-muted-foreground">
            Tarif dan cara mengajar diatur admin. Hubungi admin bila ada yang
            perlu diubah.
          </p>
          {mengampu.length === 0 ? (
            <p className="mt-4 rounded-xl border border-dashed p-5 text-muted-foreground">
              Belum ada mapel yang ditetapkan untuk Anda. Admin menambahkannya
              di Panel Admin, bagian Ustad &amp; tarif.
            </p>
          ) : (
          <ul className="mt-4 divide-y rounded-xl border bg-card">
            {mengampu.map((a) => (
              <li
                key={a.mapelId}
                className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-5 py-3"
              >
                <span>
                  <span className="font-semibold">{a.mapel.nama}</span>
                  <span className="block text-sm text-muted-foreground">
                    {labelModeMengajar[a.mode]}
                  </span>
                </span>
                <span className="tabular-nums">
                  {formatRupiah(a.tarifPerSesi)}
                  <span className="text-sm text-muted-foreground"> / sesi</span>
                </span>
              </li>
            ))}
          </ul>
          )}
        </section>
      </div>
    </>
  );
}
