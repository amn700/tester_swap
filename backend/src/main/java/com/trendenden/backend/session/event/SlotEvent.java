package com.trendenden.backend.session.event;

import java.time.Instant;
import java.util.UUID;

/** Base type of all slot events. Listen after commit. */
public sealed interface SlotEvent permits SlotAdded, SlotDeleted, SlotMoved {

	UUID slotId();

	UUID teacherId();

	Instant startsAt();

	Instant endsAt();
}
