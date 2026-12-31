package com.trendenden.backend.session.controller;

import com.trendenden.backend.common.security.AuthenticatedUser;
import com.trendenden.backend.session.dto.SlotRequest;
import com.trendenden.backend.session.dto.SlotResponse;
import com.trendenden.backend.session.service.CalendarService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

/** Calendar endpoints. */
@RestController
@Tag(name = "Calendar")
public class CalendarController {

	private final CalendarService calendar;

	public CalendarController(CalendarService calendar) {
		this.calendar = calendar;
	}

	@PostMapping("/api/me/slots")
	@ResponseStatus(HttpStatus.CREATED)
	@Operation(summary = "Add a free slot to my calendar (15 min to 4 h, in the future, no overlap)")
	public SlotResponse add(@AuthenticationPrincipal AuthenticatedUser me, @RequestBody SlotRequest body) {
		return calendar.addSlot(me.id(), body);
	}

	@DeleteMapping("/api/me/slots/{slotId}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	@Operation(summary = "Remove one of my free slots (even a started one: it frees its time)")
	public void remove(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable UUID slotId) {
		calendar.deleteSlot(me.id(), slotId);
	}

	@PatchMapping("/api/me/slots/{slotId}")
	@Operation(summary = "Move one of my free slots to new times, in one step (it gets a new id; refused = the old slot stays)")
	public SlotResponse move(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable UUID slotId,
			@RequestBody SlotRequest body) {
		return calendar.moveSlot(me.id(), slotId, body);
	}

	@GetMapping("/api/me/slots")
	@Operation(summary = "My slots not ended yet (in progress included), free and booked, by start time")
	public List<SlotResponse> mine(@AuthenticationPrincipal AuthenticatedUser me) {
		return calendar.myCalendar(me.id());
	}

	@GetMapping("/api/teachers/{teacherId}/free-slots")
	@Operation(summary = "A teacher's free upcoming slots (public)")
	public List<SlotResponse> freeSlots(@PathVariable UUID teacherId) {
		return calendar.freeSlots(teacherId);
	}
}
