-- V40: the Public API module was cut, so its keys go too.
--
-- V10 created this table and cannot be edited: Flyway checks the checksum of every
-- applied migration. The number is above V32 because Flyway refuses to start when a
-- new migration is older than the last one applied.
DROP TABLE api_keys;
