CREATE TABLE "riwayat_tarif_transport" (
	"id" text PRIMARY KEY DEFAULT gen_random_uuid()::text NOT NULL,
	"tarif_per_km" integer NOT NULL,
	"tarif_sebelumnya" integer,
	"berlaku_mulai" timestamp with time zone DEFAULT now() NOT NULL,
	"diubah_oleh" text,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "riwayat_tarif_valid" CHECK ("riwayat_tarif_transport"."tarif_per_km" between 0 and 100000 and ("riwayat_tarif_transport"."tarif_sebelumnya" is null or "riwayat_tarif_transport"."tarif_sebelumnya" between 0 and 100000))
);
--> statement-breakpoint
ALTER TABLE "riwayat_tarif_transport" ADD CONSTRAINT "riwayat_tarif_transport_diubah_oleh_users_id_fk" FOREIGN KEY ("diubah_oleh") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "riwayat_tarif_berlaku_idx" ON "riwayat_tarif_transport" USING btree ("berlaku_mulai");--> statement-breakpoint
-- Baris pertama: tarif yang berlaku sekarang, sejak baris pengaturannya dibuat.
INSERT INTO "riwayat_tarif_transport" ("tarif_per_km", "berlaku_mulai", "diubah_oleh")
SELECT "nilai"::integer, "dibuat_pada", "diubah_oleh" FROM "pengaturan" WHERE "kunci" = 'tarif_per_km';
--> statement-breakpoint
-- Riwayat hanya ditambah. Satu-satunya perubahan yang diizinkan: diubah_oleh menjadi null
-- saat akun admin dihapus (foreign key ON DELETE SET NULL).
CREATE OR REPLACE FUNCTION tolak_ubah_riwayat_tarif() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Riwayat tarif tidak bisa dihapus.'
      USING ERRCODE = 'check_violation', CONSTRAINT = 'riwayat_tarif_terkunci';
  END IF;
  IF NEW.tarif_per_km IS DISTINCT FROM OLD.tarif_per_km
     OR NEW.tarif_sebelumnya IS DISTINCT FROM OLD.tarif_sebelumnya
     OR NEW.berlaku_mulai IS DISTINCT FROM OLD.berlaku_mulai
     OR NEW.dibuat_pada IS DISTINCT FROM OLD.dibuat_pada
     OR (NEW.diubah_oleh IS DISTINCT FROM OLD.diubah_oleh AND NEW.diubah_oleh IS NOT NULL) THEN
    RAISE EXCEPTION 'Riwayat tarif % tidak bisa diubah.', OLD.id
      USING ERRCODE = 'check_violation', CONSTRAINT = 'riwayat_tarif_terkunci';
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER riwayat_tarif_terkunci
  BEFORE UPDATE OR DELETE ON riwayat_tarif_transport
  FOR EACH ROW EXECUTE FUNCTION tolak_ubah_riwayat_tarif();
