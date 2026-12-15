import { z } from "zod";
import { skemaLokasiRumah } from "./lokasi";
import {
  skemaEmail,
  skemaNama,
  skemaQueryDataAdmin,
  skemaTelepon,
  skemaWilayah,
} from "./umum";

// Aturan data murid yang diisi admin (tambah & ubah). Alamat dan titik rumah memakai aturan
// yang sama dengan PUT /api/murid/lokasi-rumah.
const skemaDasarMurid = z.object({
  nama: skemaNama,
  telepon: skemaTelepon,
  wilayah: skemaWilayah,
  alamat: skemaLokasiRumah.shape.alamat,
  lokasi: skemaLokasiRumah.shape.lokasi,
});

export const skemaUbahMurid = skemaDasarMurid;
export const skemaTambahMurid = skemaDasarMurid.extend({ email: skemaEmail });

export type DataUbahMurid = z.infer<typeof skemaUbahMurid>;
export type DataTambahMurid = z.infer<typeof skemaTambahMurid>;

// Query GET /api/admin/murid.
export const skemaQueryMuridAdmin = skemaQueryDataAdmin;
