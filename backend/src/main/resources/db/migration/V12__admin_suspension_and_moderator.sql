-- V12 — account suspension and the MODERATOR role
--
-- Backs the Advanced permissions module: the admin app suspends members and assigns
-- roles, and V10 has neither a suspension flag nor a third role.
--
-- No last_login_at column: V10 already has users.last_seen, which the entity maintains
-- through User.touchLastSeen(Instant). A second timestamp for the same fact would
-- guarantee one of them goes stale.
--
-- V10 and V11 have already run, so they are immutable: Flyway stores their checksums
-- and editing either stops every developer's boot.

-- NULL means active. A timestamp, not a boolean, so the audit trail keeps when it
-- happened -- the same reasoning as api_keys.revoked_at.
ALTER TABLE users ADD COLUMN suspended_at TIMESTAMPTZ;

-- MODERATOR sits between USER and ADMIN. VARCHAR + CHECK rather than a native enum, so
-- widening the set is DROP + ADD inside an ordinary migration.
ALTER TABLE users DROP CONSTRAINT users_role_check;
ALTER TABLE users ADD CONSTRAINT users_role_check
    CHECK (role IN ('USER', 'MODERATOR', 'ADMIN'));

-- The admin member list filters on role.
CREATE INDEX idx_users_role ON users (role);

-- Partial: the suspended set is small, and "list suspended members" is the only query
-- that needs it. A full index would cost a write on every registration for nothing.
CREATE INDEX idx_users_suspended ON users (suspended_at) WHERE suspended_at IS NOT NULL;
