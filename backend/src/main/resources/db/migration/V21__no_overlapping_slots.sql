-- V21: a teacher's free slots can't overlap.
-- Owner: Retahri (version range V20-V29). Points/XP/badges move to V22.
--
-- V20 only has UNIQUE (teacher_id, starts_at), which blocks the exact same start
-- but lets 10:00-11:00 and 10:30-11:30 both in. A Java check alone has a race:
-- two requests (double-click, two tabs) both see "free" and both insert.
-- The database closes it, like uq_bookings_open_slot does for bookings.
-- Java still checks first, to send a clear error message (like existsByEmail
-- in front of the UNIQUE on users.email).
-- V20 is not edited: Flyway stores a checksum of every file it has already run.

-- btree_gist lets a GiST index compare plain values (teacher_id WITH =) next to
-- ranges. It is a "trusted" extension, so the app user can install it without
-- being a superuser.
CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE availability_slots
    ADD CONSTRAINT no_overlapping_slots        -- the name shows up in the error
    EXCLUDE USING gist (
        teacher_id WITH =,                     -- same teacher...
        tstzrange(starts_at, ends_at) WITH &&  -- ...and time ranges that overlap = rejected
    );
-- tstzrange(a, b) is [a, b): the start is included, the end is not.
-- So 10:00-11:00 followed by 11:00-12:00 is allowed (they only touch).
-- uq_slots_teacher_start from V20 stays: it is now redundant but harmless.
