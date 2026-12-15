ALTER TABLE "pendaftaran" ADD COLUMN "tarif_kelas" integer NOT NULL;--> statement-breakpoint
ALTER TABLE "pendaftaran" ADD COLUMN "biaya_disetujui_pada" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "pendaftaran" ADD CONSTRAINT "pendaftaran_tarif_kelas_valid" CHECK ("pendaftaran"."tarif_kelas" >= 0);