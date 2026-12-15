import "server-only";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { db } from "@/db";
import { muridProfiles, ustadProfiles, users, type Peran } from "@/db/schema";
import { auth } from "@/lib/auth";

export type PenggunaMasuk = {
  userId: string;
  peran: Peran;
  // Terisi sesuai peran: profil murid untuk murid, profil ustad untuk ustad.
  muridId: string | null;
  ustadId: string | null;
  // true bila profil murid/ustad milik akun ini dinonaktifkan admin.
  nonaktif?: boolean;
  // true untuk akun yang harus mengganti password dulu (admin bawaan, akun buatan admin).
  wajibGantiPassword?: boolean;
};

export type MuridMasuk = { userId: string; muridId: string };

// Pengguna yang sedang login, dari cookie sesi Better Auth. Peran dan profil selalu dibaca
// ulang dari database (bukan dari cookie), jadi perubahan peran atau status nonaktif langsung
// berlaku. Jangan pernah membaca id pengguna, peran, atau id profil dari body/header permintaan.
export async function penggunaSaatIni(): Promise<PenggunaMasuk | null> {
  const sesi = await auth.api.getSession({ headers: await headers() });
  if (!sesi) return null;

  const [baris] = await db
    .select({
      userId: users.id,
      peran: users.role,
      wajibGantiPassword: users.wajibGantiPassword,
      muridId: muridProfiles.id,
      ustadId: ustadProfiles.id,
      ustadAktif: ustadProfiles.statusAktif,
      muridAktif: muridProfiles.statusAktif,
    })
    .from(users)
    .leftJoin(muridProfiles, eq(muridProfiles.userId, users.id))
    .leftJoin(ustadProfiles, eq(ustadProfiles.userId, users.id))
    .where(eq(users.id, sesi.user.id));
  if (!baris) return null;

  // Profil nonaktif tidak diberikan id-nya, jadi tidak bisa dipakai membaca atau mengubah data.
  const nonaktif =
    (baris.peran === "ustad" && baris.ustadAktif === false) ||
    (baris.peran === "murid" && baris.muridAktif === false);
  return {
    userId: baris.userId,
    peran: baris.peran,
    muridId: baris.peran === "murid" && !nonaktif ? baris.muridId : null,
    ustadId: baris.peran === "ustad" && !nonaktif ? baris.ustadId : null,
    nonaktif,
    wajibGantiPassword: baris.wajibGantiPassword,
  };
}

// Murid yang sedang login (null bila belum login atau bukan murid).
export async function muridSaatIni(): Promise<MuridMasuk | null> {
  const p = await penggunaSaatIni();
  return p?.peran === "murid" && p.muridId
    ? { userId: p.userId, muridId: p.muridId }
    : null;
}
