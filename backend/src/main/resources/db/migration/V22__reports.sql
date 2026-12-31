-- ============================================================================
-- reports: a participant of a booking reports the other one, in plain text.
-- No category and no status: the admin app only lists them. The reported user is
-- never chosen by the caller: it is the other side of the booking (set in Java).
-- ============================================================================
CREATE TABLE reports (
    id           UUID           PRIMARY KEY DEFAULT gen_random_uuid(),       -- the report's id
    booking_id   UUID           NOT NULL REFERENCES bookings(id) ON DELETE CASCADE, -- which session it is about
    reporter_id  UUID           NOT NULL REFERENCES users(id) ON DELETE CASCADE,    -- who writes it
    reported_id  UUID           NOT NULL REFERENCES users(id) ON DELETE CASCADE,    -- who it is about
    text         VARCHAR(1000)  NOT NULL CHECK (char_length(btrim(text)) > 0), -- what happened, 1 to 1000 characters
    created_at   TIMESTAMPTZ    NOT NULL DEFAULT now(),                       -- when it was sent
    CONSTRAINT uq_reports_booking_reporter UNIQUE (booking_id, reporter_id),  -- one report per person per booking
    CONSTRAINT chk_reports_not_self CHECK (reporter_id <> reported_id)        -- nobody reports themselves
);
CREATE INDEX idx_reports_created ON reports (created_at DESC);                -- admin list: newest first
