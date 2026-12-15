ALTER TABLE "pengaturan" ADD COLUMN "diubah_oleh" text;--> statement-breakpoint
ALTER TABLE "pengaturan" ADD CONSTRAINT "pengaturan_diubah_oleh_users_id_fk" FOREIGN KEY ("diubah_oleh") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "mapel_nama_unik" ON "mapel" USING btree (lower(btrim("nama")));--> statement-breakpoint
ALTER TABLE "kelas" ADD CONSTRAINT "kelas_judul_valid" CHECK (char_length(btrim("kelas"."judul")) between 3 and 120);--> statement-breakpoint
ALTER TABLE "mapel" ADD CONSTRAINT "mapel_nama_valid" CHECK (char_length(btrim("mapel"."nama")) between 2 and 60);--> statement-breakpoint
ALTER TABLE "mapel" ADD CONSTRAINT "mapel_bukan_induk_sendiri" CHECK ("mapel"."induk_id" is null or "mapel"."induk_id" <> "mapel"."id");--> statement-breakpoint
ALTER TABLE "pengaturan" ADD CONSTRAINT "pengaturan_tarif_per_km_valid" CHECK ("pengaturan"."kunci" <> 'tarif_per_km' or ("pengaturan"."nilai" ~ '^[0-9]{1,6}$' and "pengaturan"."nilai"::integer <= 100000));