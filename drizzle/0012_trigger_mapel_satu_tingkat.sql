-- Sub-mapel hanya satu tingkat (mis. Nahwu di bawah Bahasa Arab): induk tidak boleh punya
-- induk, dan mapel yang sudah punya sub-mapel tidak boleh dijadikan sub-mapel.
CREATE OR REPLACE FUNCTION tolak_mapel_bertingkat() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.induk_id IS NOT NULL THEN
    IF EXISTS (SELECT 1 FROM mapel WHERE id = NEW.induk_id AND induk_id IS NOT NULL) THEN
      RAISE EXCEPTION 'Induk mapel % sendiri adalah sub-mapel; sub-mapel hanya satu tingkat.', NEW.induk_id
        USING ERRCODE = 'check_violation', CONSTRAINT = 'mapel_satu_tingkat';
    END IF;
    IF EXISTS (SELECT 1 FROM mapel WHERE induk_id = NEW.id) THEN
      RAISE EXCEPTION 'Mapel % punya sub-mapel, jadi tidak bisa dijadikan sub-mapel.', NEW.id
        USING ERRCODE = 'check_violation', CONSTRAINT = 'mapel_satu_tingkat';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER mapel_satu_tingkat
  BEFORE INSERT OR UPDATE OF induk_id ON mapel
  FOR EACH ROW EXECUTE FUNCTION tolak_mapel_bertingkat();
