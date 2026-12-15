CREATE TABLE "mapel" (
	"id" text PRIMARY KEY NOT NULL,
	"nama" text NOT NULL,
	"induk_id" text,
	"deskripsi" text DEFAULT '' NOT NULL,
	"ikon" text DEFAULT '' NOT NULL,
	"urutan" integer DEFAULT 0 NOT NULL,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"diperbarui_pada" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "mapel" ADD CONSTRAINT "mapel_induk_id_mapel_id_fk" FOREIGN KEY ("induk_id") REFERENCES "public"."mapel"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "mapel_induk_id_idx" ON "mapel" USING btree ("induk_id");