import "server-only";
import { cookies } from "next/headers";
import { ID_USTAD_CONTOH } from "@/lib/mock/panel-ustad";
import { COOKIE_PERAN_CONTOH, type PeranContoh } from "@/lib/peran-contoh";
import type { PenggunaMasuk } from "@/lib/sesi";

// SEMENTARA, selama login belum ada: pengguna dibaca dari cookie alat uji. Tanpa cookie,
// tiap panel memakai peran pemiliknya (bawaan), agar panel tetap bisa dilihat.
// Di fase backend, ganti semua pemanggilnya dengan penggunaSaatIni() dari @/lib/sesi.
export async function penggunaContoh(
  bawaan: PeranContoh,
): Promise<PenggunaMasuk | null> {
  const nilai = (await cookies()).get(COOKIE_PERAN_CONTOH)?.value ?? bawaan;
  switch (nilai) {
    case "keluar":
      return null;
    case "murid":
      return {
        userId: "contoh-murid",
        peran: "murid",
        muridId: "contoh",
        ustadId: null,
      };
    case "admin":
      return {
        userId: "contoh-admin",
        peran: "admin",
        muridId: null,
        ustadId: null,
      };
    case "ustad_tanpa_profil":
      return {
        userId: "contoh-ustad-baru",
        peran: "ustad",
        muridId: null,
        ustadId: null,
      };
    default:
      return {
        userId: "contoh-ustad",
        peran: "ustad",
        muridId: null,
        ustadId: ID_USTAD_CONTOH,
      };
  }
}
