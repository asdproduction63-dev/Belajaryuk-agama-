CREATE TABLE "kelas" (
	"id" text PRIMARY KEY NOT NULL,
	"mapel_id" text NOT NULL,
	"ustad_id" text NOT NULL,
	"judul" text NOT NULL,
	"mode" text NOT NULL,
	"platform" text,
	"link_meeting" text,
	"mulai_pada" timestamp with time zone NOT NULL,
	"durasi_menit" integer NOT NULL,
	"kapasitas" integer NOT NULL,
	"status" text DEFAULT 'dibuka' NOT NULL,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"diperbarui_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "kelas_mode_valid" CHECK ("kelas"."mode" in ('online_grup', 'privat_online', 'privat_offline')),
	CONSTRAINT "kelas_platform_valid" CHECK ("kelas"."platform" is null or "kelas"."platform" in ('zoom', 'google_meet')),
	CONSTRAINT "kelas_status_valid" CHECK ("kelas"."status" in ('dibuka', 'penuh', 'selesai')),
	CONSTRAINT "kelas_durasi_valid" CHECK ("kelas"."durasi_menit" > 0),
	CONSTRAINT "kelas_kapasitas_valid" CHECK ("kelas"."kapasitas" >= 1),
	CONSTRAINT "kelas_privat_satu_murid" CHECK ("kelas"."mode" = 'online_grup' or "kelas"."kapasitas" = 1),
	CONSTRAINT "kelas_platform_sesuai_mode" CHECK (("kelas"."mode" = 'privat_offline' and "kelas"."platform" is null and "kelas"."link_meeting" is null) or ("kelas"."mode" <> 'privat_offline' and "kelas"."platform" is not null))
);
--> statement-breakpoint
ALTER TABLE "kelas" ADD CONSTRAINT "kelas_mapel_id_mapel_id_fk" FOREIGN KEY ("mapel_id") REFERENCES "public"."mapel"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "kelas" ADD CONSTRAINT "kelas_ustad_id_ustad_profiles_id_fk" FOREIGN KEY ("ustad_id") REFERENCES "public"."ustad_profiles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "kelas_mulai_pada_idx" ON "kelas" USING btree ("mulai_pada");--> statement-breakpoint
CREATE INDEX "kelas_mapel_id_idx" ON "kelas" USING btree ("mapel_id");--> statement-breakpoint
CREATE INDEX "kelas_ustad_id_idx" ON "kelas" USING btree ("ustad_id");