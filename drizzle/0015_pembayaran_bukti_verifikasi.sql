CREATE TABLE "berkas_bukti_bayar" (
	"pembayaran_id" text PRIMARY KEY NOT NULL,
	"nama_berkas" text NOT NULL,
	"tipe" text NOT NULL,
	"ukuran" integer NOT NULL,
	"isi" "bytea" NOT NULL,
	"diunggah_oleh" text,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "berkas_bukti_tipe_valid" CHECK ("berkas_bukti_bayar"."tipe" in ('image/jpeg', 'image/png', 'image/webp', 'application/pdf')),
	CONSTRAINT "berkas_bukti_ukuran_valid" CHECK ("berkas_bukti_bayar"."ukuran" between 1 and 2097152 and octet_length("berkas_bukti_bayar"."isi") = "berkas_bukti_bayar"."ukuran"),
	CONSTRAINT "berkas_bukti_nama_valid" CHECK (char_length(btrim("berkas_bukti_bayar"."nama_berkas")) between 1 and 200)
);
--> statement-breakpoint
ALTER TABLE "pembayaran" ADD COLUMN "catatan_bukti" text;--> statement-breakpoint
ALTER TABLE "pembayaran" ADD COLUMN "alasan_bukti_ditolak" text;--> statement-breakpoint
ALTER TABLE "pembayaran" ADD COLUMN "diverifikasi_oleh" text;--> statement-breakpoint
ALTER TABLE "pembayaran" ADD COLUMN "diverifikasi_pada" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "berkas_bukti_bayar" ADD CONSTRAINT "berkas_bukti_bayar_pembayaran_id_pembayaran_id_fk" FOREIGN KEY ("pembayaran_id") REFERENCES "public"."pembayaran"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "berkas_bukti_bayar" ADD CONSTRAINT "berkas_bukti_bayar_diunggah_oleh_users_id_fk" FOREIGN KEY ("diunggah_oleh") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pembayaran" ADD CONSTRAINT "pembayaran_diverifikasi_oleh_users_id_fk" FOREIGN KEY ("diverifikasi_oleh") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "pembayaran_menunggu_verifikasi_idx" ON "pembayaran" USING btree ("tanggal_bayar") WHERE "pembayaran"."status" = 'menunggu_verifikasi';--> statement-breakpoint
ALTER TABLE "pembayaran" ADD CONSTRAINT "pembayaran_bukti_wajib" CHECK ("pembayaran"."status" <> 'menunggu_verifikasi' or "pembayaran"."bukti_bayar" is not null);--> statement-breakpoint
ALTER TABLE "pembayaran" ADD CONSTRAINT "pembayaran_lunas_terverifikasi" CHECK ("pembayaran"."status" <> 'lunas' or "pembayaran"."diverifikasi_pada" is not null);--> statement-breakpoint
ALTER TABLE "pembayaran" ADD CONSTRAINT "pembayaran_catatan_bukti_maks" CHECK ("pembayaran"."catatan_bukti" is null or char_length("pembayaran"."catatan_bukti") <= 200);--> statement-breakpoint
ALTER TABLE "pembayaran" ADD CONSTRAINT "pembayaran_alasan_bukti_valid" CHECK ("pembayaran"."alasan_bukti_ditolak" is null or char_length(btrim("pembayaran"."alasan_bukti_ditolak")) between 5 and 300);--> statement-breakpoint
-- Nominal tagihan wajib sama dengan biaya yang dikunci saat pendaftaran: biaya_kelas =
-- pendaftaran.tarif_kelas, biaya_transport = perhitungan_transport.biaya_transport. Setelah
-- dibayar (status bukan belum_bayar), jenis, nominal, dan pendaftarannya tidak bisa diubah.
CREATE OR REPLACE FUNCTION cek_nominal_pembayaran() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  seharusnya integer;
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.status <> 'belum_bayar' AND (
    NEW.jumlah IS DISTINCT FROM OLD.jumlah
    OR NEW.jenis IS DISTINCT FROM OLD.jenis
    OR NEW.pendaftaran_id IS DISTINCT FROM OLD.pendaftaran_id
  ) THEN
    RAISE EXCEPTION 'Tagihan % sudah dibayar; nominal dan jenisnya tidak bisa diubah.', OLD.id
      USING ERRCODE = 'check_violation', CONSTRAINT = 'pembayaran_nominal_terkunci';
  END IF;

  IF NEW.jenis = 'biaya_kelas' THEN
    SELECT tarif_kelas INTO seharusnya FROM pendaftaran WHERE id = NEW.pendaftaran_id;
  ELSE
    SELECT biaya_transport INTO seharusnya FROM perhitungan_transport
      WHERE pendaftaran_id = NEW.pendaftaran_id;
  END IF;

  IF seharusnya IS NULL THEN
    RAISE EXCEPTION 'Tagihan % tidak bisa dibuat: biaya % pendaftaran ini belum ada.',
      NEW.jenis, NEW.pendaftaran_id
      USING ERRCODE = 'check_violation', CONSTRAINT = 'pembayaran_nominal_sesuai';
  END IF;
  IF NEW.jumlah <> seharusnya THEN
    RAISE EXCEPTION 'Nominal tagihan % (Rp%) harus sama dengan biaya terkunci (Rp%).',
      NEW.jenis, NEW.jumlah, seharusnya
      USING ERRCODE = 'check_violation', CONSTRAINT = 'pembayaran_nominal_sesuai';
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER pembayaran_nominal_sesuai
  BEFORE INSERT OR UPDATE OF jumlah, jenis, pendaftaran_id ON pembayaran
  FOR EACH ROW EXECUTE FUNCTION cek_nominal_pembayaran();
