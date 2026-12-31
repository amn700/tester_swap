-- Friends (minimal): one row per pair of users, whatever the direction.
-- PENDING = request sent, ACCEPTED = friends. Decline, cancel and remove delete the row.
CREATE TABLE friendships (
    id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    requester_id  UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    addressee_id  UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    status        VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'ACCEPTED')),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    accepted_at   TIMESTAMPTZ,
    CHECK (requester_id <> addressee_id),
    CHECK ((status = 'ACCEPTED') = (accepted_at IS NOT NULL))
);

-- A→B and B→A are the same pair: only one row can exist.
CREATE UNIQUE INDEX uq_friendships_pair
    ON friendships (LEAST(requester_id, addressee_id), GREATEST(requester_id, addressee_id));
CREATE INDEX idx_friendships_addressee ON friendships (addressee_id, status);
CREATE INDEX idx_friendships_requester ON friendships (requester_id, status);


-- Direct messages between friends (not tied to a booking, kept after the session).
-- Only friends can write: checked in the service.
CREATE TABLE direct_messages (
    id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    sender_id     UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    recipient_id  UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    content       TEXT        NOT NULL CHECK (length(content) BETWEEN 1 AND 2000),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (sender_id <> recipient_id)
);
-- A conversation = both directions, newest first.
CREATE INDEX idx_direct_messages_sender    ON direct_messages (sender_id, recipient_id, created_at);
CREATE INDEX idx_direct_messages_recipient ON direct_messages (recipient_id, sender_id, created_at);