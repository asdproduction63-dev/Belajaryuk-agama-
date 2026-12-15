CREATE TABLE "murid_profiles" (
	"id" text PRIMARY KEY DEFAULT gen_random_uuid()::text NOT NULL,
	"user_id" text NOT NULL,
	"alamat" text DEFAULT '' NOT NULL,
	"latitude" real,
	"longitude" real,
	"nama_wali" text,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"diperbarui_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "murid_profiles_user_id_unique" UNIQUE("user_id"),
	CONSTRAINT "murid_latitude_valid" CHECK ("murid_profiles"."latitude" is null or "murid_profiles"."latitude" between -90 and 90),
	CONSTRAINT "murid_longitude_valid" CHECK ("murid_profiles"."longitude" is null or "murid_profiles"."longitude" between -180 and 180)
);
--> statement-breakpoint
CREATE TABLE "pendaftaran" (
	"id" text PRIMARY KEY DEFAULT gen_random_uuid()::text NOT NULL,
	"kelas_id" text NOT NULL,
	"murid_id" text NOT NULL,
	"status" text DEFAULT 'menunggu' NOT NULL,
	"catatan" text DEFAULT '' NOT NULL,
	"alasan_ditolak" text,
	"disetujui_oleh" text,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"diperbarui_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "pendaftaran_status_valid" CHECK ("pendaftaran"."status" in ('menunggu', 'disetujui', 'ditolak', 'selesai')),
	CONSTRAINT "pendaftaran_catatan_maks" CHECK (char_length("pendaftaran"."catatan") <= 500)
);
--> statement-breakpoint
ALTER TABLE "murid_profiles" ADD CONSTRAINT "murid_profiles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pendaftaran" ADD CONSTRAINT "pendaftaran_kelas_id_kelas_id_fk" FOREIGN KEY ("kelas_id") REFERENCES "public"."kelas"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pendaftaran" ADD CONSTRAINT "pendaftaran_murid_id_murid_profiles_id_fk" FOREIGN KEY ("murid_id") REFERENCES "public"."murid_profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pendaftaran" ADD CONSTRAINT "pendaftaran_disetujui_oleh_users_id_fk" FOREIGN KEY ("disetujui_oleh") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "pendaftaran_aktif_unik" ON "pendaftaran" USING btree ("kelas_id","murid_id") WHERE "pendaftaran"."status" in ('menunggu', 'disetujui');--> statement-breakpoint
CREATE INDEX "pendaftaran_murid_id_idx" ON "pendaftaran" USING btree ("murid_id");--> statement-breakpoint
CREATE INDEX "pendaftaran_kelas_status_idx" ON "pendaftaran" USING btree ("kelas_id","status");