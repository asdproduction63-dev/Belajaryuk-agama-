import type { Metadata } from "next";
import { Suspense } from "react";
import { RuangKelas } from "@/components/ruang-kelas/ruang-kelas";

export const metadata: Metadata = {
  title: "Ruang kelas",
  robots: { index: false },
};

// Ruang video Belajar Yuk. Siapa yang boleh masuk diperiksa server saat browser meminta
// izin masuk (POST /api/kelas/:kelasId/ruang), bukan di halaman ini.
export default function HalamanRuangKelas({
  params,
}: PageProps<"/kelas/[kelasId]/ruang">) {
  return (
    <main className="flex w-full flex-1 flex-col">
      <Suspense
        fallback={
          <p
            role="status"
            className="mx-auto w-full max-w-5xl px-4 py-10 text-muted-foreground"
          >
            Menyiapkan ruang kelas…
          </p>
        }
      >
        <IsiRuang params={params} />
      </Suspense>
    </main>
  );
}

async function IsiRuang({
  params,
}: {
  params: PageProps<"/kelas/[kelasId]/ruang">["params"];
}) {
  const { kelasId } = await params;
  return <RuangKelas kelasId={kelasId} />;
}
