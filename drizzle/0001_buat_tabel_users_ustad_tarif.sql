CREATE TABLE "users" (
	"id" text PRIMARY KEY NOT NULL,
	"nama" text NOT NULL,
	"email" text NOT NULL,
	"email_terverifikasi" boolean DEFAULT false NOT NULL,
	"foto" text,
	"role" text DEFAULT 'murid' NOT NULL,
	"no_hp" text,
	"wajib_ganti_password" boolean DEFAULT false NOT NULL,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"diperbarui_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email"),
	CONSTRAINT "users_role_valid" CHECK ("users"."role" in ('admin', 'ustad', 'murid'))
);
--> statement-breakpoint
CREATE TABLE "ustad_mapel" (
	"id" text PRIMARY KEY NOT NULL,
	"ustad_id" text NOT NULL,
	"mapel_id" text NOT NULL,
	"mode" text NOT NULL,
	"tarif_per_sesi" integer NOT NULL,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"diperbarui_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ustad_mapel_unik" UNIQUE("ustad_id","mapel_id"),
	CONSTRAINT "ustad_mapel_mode_valid" CHECK ("ustad_mapel"."mode" in ('online', 'offline', 'keduanya')),
	CONSTRAINT "ustad_mapel_tarif_valid" CHECK ("ustad_mapel"."tarif_per_sesi" >= 0)
);
--> statement-breakpoint
CREATE TABLE "ustad_profiles" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"bio" text DEFAULT '' NOT NULL,
	"alamat" text DEFAULT '' NOT NULL,
	"wilayah" text DEFAULT '' NOT NULL,
	"latitude" real,
	"longitude" real,
	"status_aktif" boolean DEFAULT true NOT NULL,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"diperbarui_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ustad_profiles_user_id_unique" UNIQUE("user_id"),
	CONSTRAINT "ustad_latitude_valid" CHECK ("ustad_profiles"."latitude" is null or "ustad_profiles"."latitude" between -90 and 90),
	CONSTRAINT "ustad_longitude_valid" CHECK ("ustad_profiles"."longitude" is null or "ustad_profiles"."longitude" between -180 and 180)
);
--> statement-breakpoint
ALTER TABLE "ustad_mapel" ADD CONSTRAINT "ustad_mapel_ustad_id_ustad_profiles_id_fk" FOREIGN KEY ("ustad_id") REFERENCES "public"."ustad_profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ustad_mapel" ADD CONSTRAINT "ustad_mapel_mapel_id_mapel_id_fk" FOREIGN KEY ("mapel_id") REFERENCES "public"."mapel"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ustad_profiles" ADD CONSTRAINT "ustad_profiles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ustad_mapel_mapel_id_idx" ON "ustad_mapel" USING btree ("mapel_id");