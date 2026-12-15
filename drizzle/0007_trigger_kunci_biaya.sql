-- Kunci biaya yang sudah disetujui murid: tarif kelas & waktu persetujuan di pendaftaran,
-- dan seluruh baris perhitungan_transport, tidak boleh diubah setelah disimpan.
-- Menghapus tetap boleh (mis. cascade saat akun murid dihapus).
CREATE OR REPLACE FUNCTION tolak_ubah_biaya_pendaftaran() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.tarif_kelas IS DISTINCT FROM OLD.tarif_kelas
     OR NEW.biaya_disetujui_pada IS DISTINCT FROM OLD.biaya_disetujui_pada THEN
    RAISE EXCEPTION 'Biaya pendaftaran % sudah dikunci dan tidak bisa diubah.', OLD.id
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER pendaftaran_biaya_terkunci
  BEFORE UPDATE OF tarif_kelas, biaya_disetujui_pada ON pendaftaran
  FOR EACH ROW EXECUTE FUNCTION tolak_ubah_biaya_pendaftaran();
--> statement-breakpoint
CREATE OR REPLACE FUNCTION tolak_ubah_perhitungan_transport() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Perhitungan transport % sudah dikunci dan tidak bisa diubah.', OLD.id
    USING ERRCODE = 'check_violation';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER perhitungan_transport_terkunci
  BEFORE UPDATE ON perhitungan_transport
  FOR EACH ROW EXECUTE FUNCTION tolak_ubah_perhitungan_transport();
