ALTER TABLE "kelas" ADD CONSTRAINT "kelas_link_meeting_valid" CHECK ("kelas"."link_meeting" is null or (char_length("kelas"."link_meeting") <= 500 and (
        ("kelas"."platform" = 'zoom' and "kelas"."link_meeting" ~ '^https://([a-z0-9-]+\.)*zoom\.us/[^[:space:]]+$')
        or ("kelas"."platform" = 'google_meet' and "kelas"."link_meeting" ~ '^https://meet\.google\.com/[^[:space:]]+$'))));