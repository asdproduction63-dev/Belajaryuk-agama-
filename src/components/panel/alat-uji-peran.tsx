import { Suspense } from "react";
import { PilihPeranContoh } from "@/components/panel/pilih-peran-contoh";
import { akunSaatIni } from "@/lib/akun";
import type { PeranContoh } from "@/lib/peran-contoh";

// Alat uji peran hanya untuk pengunjung yang belum masuk (melihat panel contoh). Pengguna
// yang masuk dengan akun asli tidak memerlukannya.
export function AlatUjiPeran({ bawaan }: { bawaan: PeranContoh }) {
  return (
    <Suspense fallback={null}>
      <AlatUjiPeranTamu bawaan={bawaan} />
    </Suspense>
  );
}

async function AlatUjiPeranTamu({ bawaan }: { bawaan: PeranContoh }) {
  if (await akunSaatIni()) return null;
  return <PilihPeranContoh bawaan={bawaan} />;
}
