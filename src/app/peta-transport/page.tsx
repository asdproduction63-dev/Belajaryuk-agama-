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
      <div className="max-w-2xl">
        <h1 className="text-3xl font-semibold text-primary sm:text-4xl">
          Peta & Biaya Transport
        </h1>
        <p className="mt-3 text-lg text-muted-foreground">
          Untuk kelas privat di rumah, ustad datang ke tempat Anda. Biaya
          transportnya dihitung dari jarak ustad ke rumah,{" "}
          {formatRupiah(tarifPerKm)} per km.
        </p>
        <p className="mt-4 rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground">
          Titik ustad di peta adalah perkiraan wilayahnya, bukan alamat. Titik
          rumah yang Anda tandai di sini hanya dipakai di browser ini untuk
          menghitung perkiraan. Biaya transport final dihitung saat Anda
          mendaftar kelas di rumah.
        </p>
      </div>

      <PetaTransportView ustad={keRumah} mapel={mapel} tarifPerKm={tarifPerKm} />
    </main>
  );
}
