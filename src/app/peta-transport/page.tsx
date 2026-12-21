import { KepalaHalaman } from "@/components/kepala-halaman";
import type { Metadata } from "next";
import { PetaTransportView } from "@/components/peta-transport/peta-transport-view";
import { semuaMapel, semuaUstad } from "@/lib/katalog";
import { formatRupiah } from "@/lib/format";
import { tarifPerKmBerlaku } from "@/lib/data/transport";

export const metadata: Metadata = {
  title: "Peta & Biaya Transport",
  description:
    "Perkirakan jarak dan biaya transport ustad yang datang mengajar ke rumah.",
};

export default async function HalamanPetaTransport() {
  const [ustad, mapel, tarifPerKm] = await Promise.all([
    semuaUstad(),
    semuaMapel(),
    tarifPerKmBerlaku(),
  ]);
  // Hanya ustad yang datang ke rumah dan titik wilayahnya sudah diisi admin.
  const keRumah = ustad.filter(
    (u): u is typeof u & { lokasi: NonNullable<typeof u.lokasi> } =>
      u.lokasi !== null && u.mengampu.some((a) => a.mode !== "online"),
  );

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
      <KepalaHalaman
        judul="Peta & Biaya Transport"
        deskripsi={
          <>
            <p>
              Untuk kelas privat di rumah, ustad datang ke tempat Anda. Biaya
              transportnya dihitung dari jarak ustad ke rumah,{" "}
              <strong className="font-semibold text-accent">
                {formatRupiah(tarifPerKm)} per km
              </strong>
              .
            </p>
            <p className="mt-4 rounded-lg bg-white/8 px-4 py-3 text-sm text-header-foreground/85 ring-1 ring-white/12">
              Titik ustad di peta adalah perkiraan wilayahnya, bukan alamat.
              Titik rumah yang Anda tandai di sini hanya dipakai di browser ini
              untuk menghitung perkiraan. Biaya transport final dihitung saat
              Anda mendaftar kelas di rumah.
            </p>
          </>
        }
      />

      <PetaTransportView ustad={keRumah} mapel={mapel} tarifPerKm={tarifPerKm} />
    </main>
  );
}
