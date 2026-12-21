import { KepalaHalaman } from "@/components/kepala-halaman";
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
import { transportPrivatUstad } from "@/lib/data/transport-ustad";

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
  const daftar = await transportPrivatUstad(akses.ustadId);

  return (
    <>
      <KepalaHalaman
        label="Panel Ustad"
        judul="Transport kelas di rumah"
        deskripsi={
          <>
            <p>
              Jarak dari titik Anda ke rumah murid dan biaya transport per
              pertemuan untuk kelas privat offline. Angkanya dikunci saat murid
              mendaftar, dengan tarif per km yang berlaku waktu itu.
            </p>
            <p className="mt-4 rounded-lg bg-white/8 px-4 py-3 text-sm ring-1 ring-white/12">
              Alamat dan peta rute rumah murid baru tampil setelah Anda
              menyetujui pendaftarannya. Lokasi rumah murid hanya terlihat oleh
              Anda, admin, dan murid itu sendiri.
            </p>
          </>
        }
      />

      {daftar.length === 0 ? (
        <p className="rounded-xl border border-dashed p-5 text-muted-foreground">
          Belum ada pendaftaran kelas privat di rumah murid. Rincian jarak dan
          biaya akan tampil di sini setelah murid mendaftar.
        </p>
      ) : (
        <ul className="anim-susul space-y-4">
          {daftar.map((p) => (
            <li key={p.pendaftaranId} id={p.pendaftaranId} className="scroll-mt-6">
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
                    {p.murid.alamat && (
                      <p className="mt-1 text-sm">Alamat: {p.murid.alamat}</p>
                    )}
                  </div>
                  <LabelStatus status={p.status} />
                </div>

                <div className="mt-4 rounded-lg bg-secondary/60 p-4">
                  {p.transport.sumber === "tidak_bisa_dihitung" ? (
                    <p className="text-sm">
                      Biaya transport belum bisa dihitung karena{" "}
                      {p.transport.alasan === "lokasi_murid_kosong"
                        ? "lokasi rumah murid belum ditandai"
                        : "titik lokasi Anda belum diisi"}
                      . Hubungi admin untuk melengkapinya.
                    </p>
                  ) : (
                    <>
                      <RincianTransport
                        sifat={
                          p.transport.sumber === "tersimpan"
                            ? "final"
                            : "perkiraan"
                        }
                        rincian={p.transport}
                        tarifKelas={{
                          label: "Tarif kelas per sesi",
                          nilai: p.tarifKelas,
                        }}
                      />
                      <p className="mt-1 text-sm text-muted-foreground">
                        {p.transport.sumber === "tersimpan"
                          ? `Dikunci saat murid mendaftar, ${waktuHitung.format(new Date(p.transport.dihitungPada))}.`
                          : "Perkiraan dengan tarif yang berlaku sekarang; pendaftaran ini tidak punya hitungan tersimpan."}
                        {p.status === "menunggu" &&
                          " Pendaftaran ini masih menunggu keputusan Anda di Ringkasan."}
                      </p>
                    </>
                  )}
                </div>

                {p.peta && (
                  <PetaRute
                    asal={p.peta.asal}
                    tujuan={p.peta.tujuan}
                    namaMurid={p.murid.nama}
                  />
                )}
              </article>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
