-- V20: lessons (table "classes"), the teacher's calendar, bookings, reviews.
-- Owner: Retahri (version range V20-V29).
--
-- Design decided with the team on 2026-12-02 (see project_context.md section 7):
--   * A lesson is title + category + short description + video call on/off.
--   * The teacher's Calendar is the only source of availability. A slot belongs
--     to the teacher, not to a lesson, and any of their lessons can be booked in it.
--   * A booking = slot + lesson + learner. It is also the "session": the live room
--     (chat, canvas, video) is identified by the booking id.
--
-- Conventions copied from V10:
--   * UUID keys with a gen_random_uuid() default (the entities generate them in Java).
--   * TIMESTAMPTZ, never plain timestamp.
--   * VARCHAR + CHECK instead of CREATE TYPE ... AS ENUM.
--
-- Not here: points/credits, XP, badges (V21, the points model is still open).

-- ============================================================================
-- classes: a lesson a teacher publishes (Java entity: Lesson).
-- The title says what is taught ("I will teach guitar"); the category groups it (MUSIC).
-- ============================================================================
CREATE TABLE classes (
    id           UUID          PRIMARY KEY DEFAULT gen_random_uuid(),       -- the lesson's id
    teacher_id   UUID          NOT NULL REFERENCES users(id) ON DELETE CASCADE, -- deleting a user deletes their lessons
    title        VARCHAR(60)   NOT NULL CHECK (char_length(title) >= 3),   -- 3 to 60 characters, like the form
    category     VARCHAR(20)   NOT NULL                                     -- one of the 18 LessonCategory values
                               CHECK (category IN ('PROGRAMMING', 'DATA', 'DESIGN', 'ART', 'PHOTO_VIDEO',
                                                   'MUSIC', 'LANGUAGES', 'WRITING', 'ACADEMICS', 'BUSINESS',
                                                   'MARKETING', 'FINANCE', 'CAREER', 'FITNESS', 'WELLBEING',
                                                   'COOKING', 'CRAFTS', 'GAMES')),
    description  VARCHAR(160)  NOT NULL CHECK (char_length(description) >= 20), -- 20 to 160 characters
    video_call   BOOLEAN       NOT NULL DEFAULT FALSE,                      -- chat and canvas are always on, so only video is stored
    status       VARCHAR(20)   NOT NULL DEFAULT 'DRAFT'                     -- LessonStatus; "Save draft" creates a DRAFT
                               CHECK (status IN ('DRAFT', 'ACTIVE', 'PAUSED')),
    created_at   TIMESTAMPTZ   NOT NULL DEFAULT now(),                      -- when the lesson was created
    updated_at   TIMESTAMPTZ   NOT NULL DEFAULT now()                       -- last edit (set by Java on each change)
);
CREATE INDEX idx_classes_teacher ON classes (teacher_id);                    -- "My lessons" page
CREATE INDEX idx_classes_category_status ON classes (category, status);      -- Discover: ACTIVE lessons in one category

-- ============================================================================
-- availability_slots: the teacher's Calendar. One row = one free time range on
-- a specific date. A slot is "taken" while it has a booking that is not
-- CANCELLED (see uq_bookings_open_slot), so there is no status column here:
-- cancelling the booking frees the slot by itself.
-- ============================================================================
CREATE TABLE availability_slots (
    id          UUID         PRIMARY KEY DEFAULT gen_random_uuid(),         -- the slot's id
    teacher_id  UUID         NOT NULL REFERENCES users(id) ON DELETE CASCADE, -- whose calendar this is
    starts_at   TIMESTAMPTZ  NOT NULL,                                      -- start of the free time
    ends_at     TIMESTAMPTZ  NOT NULL,                                      -- end of the free time
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),                        -- when the teacher added it
    -- Sessions have no fixed length, but a slot must be at least 15 minutes and at most 4 hours.
    CONSTRAINT chk_slots_length CHECK (ends_at - starts_at BETWEEN INTERVAL '15 minutes' AND INTERVAL '4 hours'),
    -- The same teacher can't add two slots starting at the same moment.
    -- (Partial overlaps, e.g. 10:00-11:00 and 10:30-11:30, are rejected in Java.)
    CONSTRAINT uq_slots_teacher_start UNIQUE (teacher_id, starts_at)
);
-- No extra index on teacher_id: uq_slots_teacher_start already starts with it,
-- so "this teacher's slots in date order" uses that index.

-- ============================================================================
-- bookings: a learner books one of the teacher's lessons in one of the teacher's
-- free slots. This is what we called "session" before. State machine:
-- REQUESTED -> CONFIRMED -> COMPLETED, or CANCELLED from REQUESTED/CONFIRMED.
-- Checked in Java, because they span several tables:
--   * the lesson's teacher is the slot's teacher;
--   * the learner is not that teacher;
--   * a lesson that has bookings can't be deleted, only paused.
-- Every FK cascades: V10 lets a user be hard-deleted, and that must remove
-- everything of theirs instead of failing.
-- ============================================================================
CREATE TABLE bookings (
    id            UUID         PRIMARY KEY DEFAULT gen_random_uuid(),       -- also the session room's id (Nisrine)
    slot_id       UUID         NOT NULL REFERENCES availability_slots(id) ON DELETE CASCADE, -- when
    lesson_id     UUID         NOT NULL REFERENCES classes(id) ON DELETE CASCADE, -- what; CASCADE so deleting a user works ("a booked lesson can only be paused" is checked in Java)
    learner_id    UUID         NOT NULL REFERENCES users(id) ON DELETE CASCADE, -- who books
    status        VARCHAR(20)  NOT NULL DEFAULT 'REQUESTED'                 -- BookingStatus
                               CHECK (status IN ('REQUESTED', 'CONFIRMED', 'COMPLETED', 'CANCELLED')),
    completed_at  TIMESTAMPTZ,                                              -- set only when COMPLETED
    cancelled_at  TIMESTAMPTZ,                                              -- set only when CANCELLED
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),                      -- when the learner booked
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),                      -- last status change
    -- The timestamps can't disagree with the status.
    CONSTRAINT chk_bookings_completed_at CHECK ((status = 'COMPLETED') = (completed_at IS NOT NULL)),
    CONSTRAINT chk_bookings_cancelled_at CHECK ((status = 'CANCELLED') = (cancelled_at IS NOT NULL))
);
-- One slot, one learner: at most one booking per slot that isn't CANCELLED.
-- If two learners click "book" at the same moment, the second INSERT fails here.
CREATE UNIQUE INDEX uq_bookings_open_slot ON bookings (slot_id) WHERE status <> 'CANCELLED';
CREATE INDEX idx_bookings_learner ON bookings (learner_id);                  -- "My bookings" as a learner
CREATE INDEX idx_bookings_lesson ON bookings (lesson_id);                    -- bookings of one lesson (and fast FK checks)

-- ============================================================================
-- reviews: after a COMPLETED booking, each side may rate the other once.
-- ============================================================================
CREATE TABLE reviews (
    id           UUID          PRIMARY KEY DEFAULT gen_random_uuid(),       -- the review's id
    booking_id   UUID          NOT NULL REFERENCES bookings(id) ON DELETE CASCADE, -- which session is reviewed
    reviewer_id  UUID          NOT NULL REFERENCES users(id) ON DELETE CASCADE,    -- who writes it
    reviewee_id  UUID          NOT NULL REFERENCES users(id) ON DELETE CASCADE,    -- who is rated
    stars        INTEGER       NOT NULL CHECK (stars BETWEEN 1 AND 5),      -- 1 to 5 stars
    comment      VARCHAR(500),                                              -- optional text
    created_at   TIMESTAMPTZ   NOT NULL DEFAULT now(),                      -- when it was written
    CONSTRAINT uq_reviews_booking_reviewer UNIQUE (booking_id, reviewer_id), -- one review per person per booking
    CONSTRAINT chk_reviews_not_self CHECK (reviewer_id <> reviewee_id)      -- nobody rates themselves
);
CREATE INDEX idx_reviews_reviewee ON reviews (reviewee_id);                  -- profile page: average stars received
