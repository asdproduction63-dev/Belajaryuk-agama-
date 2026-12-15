CREATE TABLE "pembayaran" (
	"id" text PRIMARY KEY DEFAULT gen_random_uuid()::text NOT NULL,
	"pendaftaran_id" text NOT NULL,
	"jenis" text NOT NULL,
	"jumlah" integer NOT NULL,
	"status" text DEFAULT 'belum_bayar' NOT NULL,
	"bukti_bayar" text,
	"tanggal_bayar" timestamp with time zone,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"diperbarui_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "pembayaran_jenis_unik" UNIQUE("pendaftaran_id","jenis"),
	CONSTRAINT "pembayaran_jenis_valid" CHECK ("pembayaran"."jenis" in ('biaya_kelas', 'biaya_transport')),
	CONSTRAINT "pembayaran_status_valid" CHECK ("pembayaran"."status" in ('belum_bayar', 'menunggu_verifikasi', 'lunas')),
	CONSTRAINT "pembayaran_jumlah_valid" CHECK ("pembayaran"."jumlah" >= 0),
	CONSTRAINT "pembayaran_tanggal_wajib" CHECK ("pembayaran"."status" = 'belum_bayar' or "pembayaran"."tanggal_bayar" is not null)
);
--> statement-breakpoint
CREATE TABLE "pengaturan" (
	"id" text PRIMARY KEY DEFAULT gen_random_uuid()::text NOT NULL,
	"kunci" text NOT NULL,
	"nilai" text NOT NULL,
	"keterangan" text DEFAULT '' NOT NULL,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"diperbarui_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "pengaturan_kunci_unique" UNIQUE("kunci")
);
--> statement-breakpoint
CREATE TABLE "perhitungan_transport" (
	"id" text PRIMARY KEY DEFAULT gen_random_uuid()::text NOT NULL,
	"pendaftaran_id" text NOT NULL,
	"ustad_id" text NOT NULL,
	"murid_id" text NOT NULL,
	"asal_latitude" real NOT NULL,
	"asal_longitude" real NOT NULL,
	"tujuan_latitude" real NOT NULL,
	"tujuan_longitude" real NOT NULL,
	"jarak_km" real NOT NULL,
	"tarif_per_km" integer NOT NULL,
	"biaya_transport" integer NOT NULL,
	"dihitung_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"diperbarui_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "perhitungan_transport_pendaftaran_id_unique" UNIQUE("pendaftaran_id"),
	CONSTRAINT "perhitungan_jarak_valid" CHECK ("perhitungan_transport"."jarak_km" >= 0),
	CONSTRAINT "perhitungan_tarif_valid" CHECK ("perhitungan_transport"."tarif_per_km" >= 0),
	CONSTRAINT "perhitungan_biaya_valid" CHECK ("perhitungan_transport"."biaya_transport" >= 0),
	CONSTRAINT "perhitungan_koordinat_valid" CHECK ("perhitungan_transport"."asal_latitude" between -90 and 90 and "perhitungan_transport"."tujuan_latitude" between -90 and 90
        and "perhitungan_transport"."asal_longitude" between -180 and 180 and "perhitungan_transport"."tujuan_longitude" between -180 and 180)
);
--> statement-breakpoint
ALTER TABLE "pembayaran" ADD CONSTRAINT "pembayaran_pendaftaran_id_pendaftaran_id_fk" FOREIGN KEY ("pendaftaran_id") REFERENCES "public"."pendaftaran"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "perhitungan_transport" ADD CONSTRAINT "perhitungan_transport_pendaftaran_id_pendaftaran_id_fk" FOREIGN KEY ("pendaftaran_id") REFERENCES "public"."pendaftaran"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "perhitungan_transport" ADD CONSTRAINT "perhitungan_transport_ustad_id_ustad_profiles_id_fk" FOREIGN KEY ("ustad_id") REFERENCES "public"."ustad_profiles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "perhitungan_transport" ADD CONSTRAINT "perhitungan_transport_murid_id_murid_profiles_id_fk" FOREIGN KEY ("murid_id") REFERENCES "public"."murid_profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "perhitungan_transport_murid_id_idx" ON "perhitungan_transport" USING btree ("murid_id");--> statement-breakpoint
CREATE INDEX "perhitungan_transport_ustad_id_idx" ON "perhitungan_transport" USING btree ("ustad_id");--> statement-breakpoint
ALTER TABLE "murid_profiles" ADD CONSTRAINT "murid_koordinat_lengkap" CHECK (("murid_profiles"."latitude" is null) = ("murid_profiles"."longitude" is null));--> statement-breakpoint
ALTER TABLE "ustad_profiles" ADD CONSTRAINT "ustad_koordinat_lengkap" CHECK (("ustad_profiles"."latitude" is null) = ("ustad_profiles"."longitude" is null));--> statement-breakpoint
INSERT INTO "pengaturan" ("kunci", "nilai", "keterangan") VALUES ('tarif_per_km', '15000', 'Tarif transport kelas di rumah, dalam Rupiah per kilometer jarak garis lurus.') ON CONFLICT ("kunci") DO NOTHING;
