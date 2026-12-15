import "server-only";

import { eq, sql } from "drizzle-orm";
import { revalidateTag } from "next/cache";
import { db } from "@/db";
import {
  KUNCI_TARIF_PER_KM,
  pengaturan,
  perhitunganTransport,
  riwayatTarifTransport,
  users,
} from "@/db/schema";
import { TAG_PENGATURAN } from "@/lib/data/transport";
import { TARIF_PER_KM_BAWAAN } from "@/lib/transport";

export type TarifTransportAdmin = {
  tarifPerKm: number;
  // Kapan dan oleh siapa terakhir diubah (null untuk nilai bawaan dari seed).
  diperbaruiPada: string | null;
  diubahOleh: { nama: string } | null;
  // Perhitungan yang sudah tersimpan tetap memakai tarif saat dihitung.
  jumlahTersimpan: number;
};

export async function tarifTransportAdminDb(): Promise<TarifTransportAdmin> {
  const [b] = await db
    .select({
      nilai: pengaturan.nilai,
      diperbaruiPada: pengaturan.diperbaruiPada,
      pengubah: users.nama,
    })
    .from(pengaturan)
    .leftJoin(users, eq(pengaturan.diubahOleh, users.id))
    .where(eq(pengaturan.kunci, KUNCI_TARIF_PER_KM));
  const [{ jumlah }] = await db
    .select({ jumlah: sql<number>`count(*)::int` })
    .from(perhitunganTransport);
  return {
    tarifPerKm: b ? Number(b.nilai) : TARIF_PER_KM_BAWAAN,
    diperbaruiPada: b?.pengubah ? b.diperbaruiPada.toISOString() : null,
    diubahOleh: b?.pengubah ? { nama: b.pengubah } : null,
    jumlahTersimpan: jumlah,
  };
}

export type HasilSimpanTarif =
  | { ok: true; tarifPerKm: number }
  | { ok: false; kode: "tarif_sama" }
  | { ok: false; kode: "tarif_berubah"; tarifSekarang: number };

// Simpan tarif baru. Hanya berlaku untuk perhitungan berikutnya; biaya yang sudah disetujui
// murid tidak berubah (perhitungan_transport dikunci trigger).
export async function simpanTarifTransportDb(
  adminId: string,
  tarifPerKm: number,
  tarifSebelumnya?: number,
): Promise<HasilSimpanTarif> {
  const hasil = await db.transaction(async (tx) => {
    const [lama] = await tx
      .select({ nilai: pengaturan.nilai })
      .from(pengaturan)
      .where(eq(pengaturan.kunci, KUNCI_TARIF_PER_KM))
      .for("update");
    const sekarang = lama ? Number(lama.nilai) : TARIF_PER_KM_BAWAAN;
    if (tarifSebelumnya !== undefined && tarifSebelumnya !== sekarang) {
      return {
        ok: false as const,
        kode: "tarif_berubah" as const,
        tarifSekarang: sekarang,
      };
    }
    if (lama && sekarang === tarifPerKm) {
      return { ok: false as const, kode: "tarif_sama" as const };
    }
    await tx
      .insert(pengaturan)
      .values({
        kunci: KUNCI_TARIF_PER_KM,
        nilai: String(tarifPerKm),
        keterangan: "Tarif transport kelas privat di rumah, Rupiah per km.",
        diubahOleh: adminId,
      })
      .onConflictDoUpdate({
        target: pengaturan.kunci,
        set: {
          nilai: String(tarifPerKm),
          diubahOleh: adminId,
          diperbaruiPada: new Date(),
        },
      });
    // Riwayat dicatat di transaksi yang sama, jadi tidak pernah tertinggal dari pengaturan.
    await tx.insert(riwayatTarifTransport).values({
      tarifPerKm,
      tarifSebelumnya: lama ? sekarang : null,
      diubahOleh: adminId,
    });
    return { ok: true as const, tarifPerKm };
  });
  if (hasil.ok) revalidateTag(TAG_PENGATURAN, { expire: 0 });
  return hasil;
}

export type RiwayatTarifAdmin = {
  id: string;
  tarifPerKm: number;
  tarifSebelumnya: number | null;
  berlakuMulai: string;
  // null = masih berlaku sampai sekarang.
  berlakuSampai: string | null;
  diubahOleh: { nama: string } | null;
  // Perhitungan transport yang dibuat selama periode ini, dan berapa yang tarifnya sama
  // dengan tarif periode ini (selisih = dihitung dengan tarif lain, mis. data lama).
  jumlahPerhitungan: number;
  jumlahTarifCocok: number;
};

// Riwayat tarif terbaru dulu, dengan periode berlakunya dan perhitungan di dalamnya.
export async function riwayatTarifAdminDb(): Promise<RiwayatTarifAdmin[]> {
  const { rows } = await db.execute<{
    id: string;
    tarif_per_km: number;
    tarif_sebelumnya: number | null;
    berlaku_mulai: Date | string;
    berlaku_sampai: Date | string | null;
    pengubah: string | null;
    jumlah: number;
    cocok: number;
  }>(sql`
    with periode as (
      select r.*, lead(r.berlaku_mulai) over (order by r.berlaku_mulai, r.dibuat_pada) as berlaku_sampai
      from ${riwayatTarifTransport} r
    )
    select p.id, p.tarif_per_km, p.tarif_sebelumnya, p.berlaku_mulai, p.berlaku_sampai,
      u.nama as pengubah,
      (select count(*)::int from ${perhitunganTransport} h
        where h.dihitung_pada >= p.berlaku_mulai
          and (p.berlaku_sampai is null or h.dihitung_pada < p.berlaku_sampai)) as jumlah,
      (select count(*)::int from ${perhitunganTransport} h
        where h.dihitung_pada >= p.berlaku_mulai
          and (p.berlaku_sampai is null or h.dihitung_pada < p.berlaku_sampai)
          and h.tarif_per_km = p.tarif_per_km) as cocok
    from periode p
    left join ${users} u on u.id = p.diubah_oleh
    order by p.berlaku_mulai desc, p.dibuat_pada desc
    limit 200
  `);
  const iso = (d: Date | string) => new Date(d).toISOString();
  return rows.map((r) => ({
    id: r.id,
    tarifPerKm: r.tarif_per_km,
    tarifSebelumnya: r.tarif_sebelumnya,
    berlakuMulai: iso(r.berlaku_mulai),
    berlakuSampai: r.berlaku_sampai === null ? null : iso(r.berlaku_sampai),
    diubahOleh: r.pengubah ? { nama: r.pengubah } : null,
    jumlahPerhitungan: r.jumlah,
    jumlahTarifCocok: r.cocok,
  }));
}

// Tarif per km yang berlaku pada waktu tertentu (mis. saat sebuah perhitungan lama dibuat).
// null bila waktu itu sebelum riwayat pertama.
export async function tarifBerlakuPadaDb(waktu: Date): Promise<number | null> {
  const [r] = await db
    .select({ tarif: riwayatTarifTransport.tarifPerKm })
    .from(riwayatTarifTransport)
    .where(
      sql`${riwayatTarifTransport.berlakuMulai} <= ${waktu.toISOString()}::timestamptz`,
    )
    .orderBy(
      sql`${riwayatTarifTransport.berlakuMulai} desc`,
      sql`${riwayatTarifTransport.dibuatPada} desc`,
    )
    .limit(1);
  return r?.tarif ?? null;
}
