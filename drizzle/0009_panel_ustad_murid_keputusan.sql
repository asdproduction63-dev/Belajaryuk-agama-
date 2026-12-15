DROP INDEX "kelas_ustad_id_idx";--> statement-breakpoint
ALTER TABLE "murid_profiles" ADD COLUMN "wilayah" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "murid_profiles" ADD COLUMN "status_aktif" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "pendaftaran" ADD COLUMN "diputuskan_pada" timestamp with time zone;--> statement-breakpoint
CREATE INDEX "kelas_ustad_jadwal_idx" ON "kelas" USING btree ("ustad_id","mulai_pada");--> statement-breakpoint
ALTER TABLE "pendaftaran" ADD CONSTRAINT "pendaftaran_alasan_ditolak_valid" CHECK (("pendaftaran"."status" <> 'ditolak' or char_length(btrim(coalesce("pendaftaran"."alasan_ditolak", ''))) between 5 and 300) and ("pendaftaran"."alasan_ditolak" is null or char_length("pendaftaran"."alasan_ditolak") <= 300));--> statement-breakpoint
ALTER TABLE "pendaftaran" ADD CONSTRAINT "pendaftaran_diputuskan_pada_ada" CHECK ("pendaftaran"."status" = 'menunggu' or "pendaftaran"."diputuskan_pada" is not null);