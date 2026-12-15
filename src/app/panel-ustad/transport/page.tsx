import type { Metadata } from "next";
import { Suspense } from "react";
import {
  AksesDitolak,
  MemuatPanel,
} from "@/components/panel-ustad/akses-ditolak";
import { aksesPanelUstad } from "@/lib/akses-ustad";
import { LabelStatus } from "@/components/pendaftaran/label-status";
import { PetaRute } from "@/components/panel-ustad/peta-rute";
import { RincianTransport } from "@/components/peta/rincian-transport";
import { formatRentangJadwal } from "@/lib/format";
import { transportPrivat } from "@/lib/panel-ustad";

export const metadata: Metadata = {
  title: "Transport Privat · Panel Ustad",
};

const waktuHitung = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Asia/Jakarta",
});

export default function HalamanTransportPrivat() {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
      <Suspense fallback={<MemuatPanel />}>
        <IsiTransportPrivat />
      </Suspense>
    </main>
  );
}

// Akses diperiksa sebelum data panel dibaca; pengguna selain ustad tidak menerima datanya.
async function IsiTransportPrivat() {
  const akses = await aksesPanelUstad();
  if (!akses.boleh) return <AksesDitolak alasan={akses.alasan} />;
  const daftar = await transportPrivat(akses.ustadId);

  return (
    <>
      <div className="max-w-2xl">
        <h1 className="text-3xl font-semibold text-primary sm:text-4xl">
          Transport kelas di rumah
        </h1>
        <p className="mt-3 text-lg text-muted-foreground">
          Jarak dari titik Anda ke rumah murid dan biaya transport per pertemuan
          untuk kelas privat offline. Angkanya dikunci saat murid mendaftar,
          dengan tarif per km yang berlaku waktu itu.
        </p>
        <p className="mt-4 rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground">
          Halaman ini masih menampilkan data contoh. Lokasi rumah murid hanya
          terlihat oleh Anda, admin, dan murid itu sendiri.
        </p>
      </div>

      {daftar.length === 0 ? (
        <p className="mt-8 rounded-xl border border-dashed p-5 text-muted-foreground">
          Belum ada pendaftaran kelas privat di rumah murid. Rincian jarak dan
          biaya akan tampil di sini setelah murid mendaftar.
        </p>
      ) : (
        <ul className="mt-8 space-y-4">
          {daftar.map((p) => (
            <li key={p.id} id={p.id} className="scroll-mt-6">
              <article className="rounded-xl border bg-card p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="font-sans text-lg font-semibold">
                      {p.murid.nama}
                      <span className="font-normal text-muted-foreground">
                        {" "}
                        · {p.murid.wilayah}
                      </span>
                    </h2>
                    <p className="font-heading text-xl font-semibold">
                      {p.kelas.judul}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {p.mapel.nama} ·{" "}
                      {formatRentangJadwal(
                        p.kelas.mulaiPada,
                        p.kelas.durasiMenit,
                      )}
                    </p>
                  </div>
                  <LabelStatus status={p.status} />
                </div>

                <div className="mt-4 rounded-lg bg-secondary/60 p-4">
                  <RincianTransport
                    sifat="final"
                    rincian={p.transport}
                    tarifKelas={
                      p.tarifPerSesi !== null
                        ? {
                            label: "Tarif kelas per sesi",
                            nilai: p.tarifPerSesi,
                          }
                        : undefined
                    }
                  />
                  <p className="mt-1 text-sm text-muted-foreground">
                    Dihitung{" "}
                    {waktuHitung.format(new Date(p.transport.dihitungPada))}.
                    {p.status === "menunggu" &&
                      " Pendaftaran ini masih menunggu keputusan Anda di Ringkasan."}
                  </p>
                </div>

                <PetaRute
                  asal={p.transport.asal}
                  tujuan={p.transport.tujuan}
                  namaMurid={p.murid.nama}
                />
              </article>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
