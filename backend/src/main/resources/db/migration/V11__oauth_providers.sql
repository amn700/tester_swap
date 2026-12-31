-- V11 — pin the OAuth provider set
--
-- V10 allowed two providers. The team settled on Google and GitHub, so the allowed set
-- is narrowed here rather than in V10: a migration that has already run is immutable,
-- because Flyway stores its checksum and editing it stops every developer's boot.
--
-- The value has to match the OAuthProvider enum constant exactly, which is what this
-- constraint guarantees: a lowercase or misspelled provider would create a second,
-- invisible identity for the same person, since the lookup would find nothing and a
-- fresh account would be created.
--
-- No data migration: OAuth2 was never configured in any environment (no client
-- registrations existed), so the table cannot hold a row with a dropped value. If one
-- somehow does, this fails loudly rather than deleting someone's identity link silently.

ALTER TABLE oauth DROP CONSTRAINT oauth_provider_check;

ALTER TABLE oauth ADD CONSTRAINT oauth_provider_check
    CHECK (provider IN ('GOOGLE', 'GITHUB'));
