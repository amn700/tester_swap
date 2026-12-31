-- Unread direct messages, kept in the database so a user who was offline still sees them.
-- NULL = not read yet. Only the recipient marks a message read.
ALTER TABLE direct_messages ADD COLUMN read_at TIMESTAMPTZ;

-- "How many unread from each friend": only unread rows are indexed, so it stays small.
CREATE INDEX idx_direct_messages_unread ON direct_messages (recipient_id, sender_id) WHERE read_at IS NULL;