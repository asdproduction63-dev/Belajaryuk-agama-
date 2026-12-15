ALTER TABLE "users" ADD CONSTRAINT "users_email_valid" CHECK ("users"."email" = lower(btrim("users"."email")) and length("users"."email") <= 254 and "users"."email" ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$');--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_nama_valid" CHECK (length(btrim("users"."nama")) between 3 and 100);--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_no_hp_valid" CHECK ("users"."no_hp" is null or "users"."no_hp" ~ '^(\+62|62|0)8[0-9]{7,12}$');--> statement-breakpoint
-- Profil ustad hanya untuk akun berperan ustad, profil murid hanya untuk akun berperan murid.
CREATE OR REPLACE FUNCTION cek_peran_profil() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  peran_wajib text := CASE TG_TABLE_NAME WHEN 'ustad_profiles' THEN 'ustad' ELSE 'murid' END;
  peran_akun text;
BEGIN
  SELECT role INTO peran_akun FROM users WHERE id = NEW.user_id;
  IF peran_akun IS DISTINCT FROM peran_wajib THEN
    RAISE EXCEPTION 'Profil di % hanya untuk akun berperan %, akun ini berperan %.',
      TG_TABLE_NAME, peran_wajib, coalesce(peran_akun, '(tidak ada)')
      USING ERRCODE = 'check_violation', CONSTRAINT = 'profil_sesuai_peran';
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER ustad_profil_sesuai_peran
  BEFORE INSERT OR UPDATE OF user_id ON ustad_profiles
  FOR EACH ROW EXECUTE FUNCTION cek_peran_profil();
--> statement-breakpoint
CREATE TRIGGER murid_profil_sesuai_peran
  BEFORE INSERT OR UPDATE OF user_id ON murid_profiles
  FOR EACH ROW EXECUTE FUNCTION cek_peran_profil();
--> statement-breakpoint
-- Peran akun tidak bisa diganti selama akun masih punya profil peran lain.
CREATE OR REPLACE FUNCTION cek_ganti_peran() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role AND (
    (NEW.role <> 'ustad' AND EXISTS (SELECT 1 FROM ustad_profiles WHERE user_id = NEW.id))
    OR (NEW.role <> 'murid' AND EXISTS (SELECT 1 FROM murid_profiles WHERE user_id = NEW.id))
  ) THEN
    RAISE EXCEPTION 'Peran akun % tidak bisa diganti: akun masih punya profil %.', NEW.id, OLD.role
      USING ERRCODE = 'check_violation', CONSTRAINT = 'profil_sesuai_peran';
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER users_peran_sesuai_profil
  BEFORE UPDATE OF role ON users
  FOR EACH ROW EXECUTE FUNCTION cek_ganti_peran();
