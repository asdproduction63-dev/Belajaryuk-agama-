import { z } from "zod";

export const MAKS_TARIF_PER_KM = 100_000;

// Isian halaman pengaturan tarif transport (kunci tarif_per_km di tabel pengaturan).
export const skemaTarifTransport = z.object({
  tarifPerKm: z
    .number({ error: "Isi tarif dengan angka, mis. 15000." })
    .int("Tarif tanpa koma atau sen.")
    .min(0, "Tarif tidak boleh minus.")
    .max(MAKS_TARIF_PER_KM, "Tarif terlalu besar. Periksa lagi jumlah nolnya."),
});

export type DataTarifTransport = z.infer<typeof skemaTarifTransport>;

// Body PUT /api/admin/pengaturan/tarif-transport. tarifSebelumnya (opsional) = tarif yang
// dilihat admin saat mengonfirmasi; bila sudah diubah admin lain, simpanan ditolak.
export const skemaSimpanTarifTransport = skemaTarifTransport.extend({
  tarifSebelumnya: z.number().int().min(0).optional(),
});

// Query GET /api/admin/pengaturan/tarif-transport/riwayat: pada = waktu ISO (opsional) untuk
// mencari tarif yang berlaku saat itu.
export const skemaQueryRiwayatTarif = z.object({
  pada: z.iso.datetime({ offset: true }).optional(),
});
