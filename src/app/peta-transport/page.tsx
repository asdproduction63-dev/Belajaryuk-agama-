import type { Metadata } from "next";
import { PetaTransportView } from "@/components/peta-transport/peta-transport-view";
import { semuaMapel, semuaUstad } from "@/lib/katalog";
import { formatRupiah } from "@/lib/format";
import { TARIF_PER_KM_BAWAAN } from "@/lib/transport";

export const metadata: Metadata = {
  title: "Peta & Biaya Transport",
  description:
    "Perkirakan jarak dan biaya transport ustad yang datang mengajar ke rumah.",
};

export default async function HalamanPetaTransport() {
  const [ustad, mapel] = await Promise.all([semuaUstad(), semuaMapel()]);
  const keRumah = ustad.filter((u) =>
    u.mengampu.some((a) => a.mode !== "online"),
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
          {formatRupiah(TARIF_PER_KM_BAWAAN)} per km.
        </p>
        <p className="mt-4 rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground">
          Ustad di halaman ini adalah data contoh. Titik rumah yang Anda tandai
          hanya dipakai di browser ini untuk menghitung perkiraan, tidak dikirim
          atau disimpan.
        </p>
      </div>

      <PetaTransportView ustad={keRumah} mapel={mapel} />
    </main>
  );
}
