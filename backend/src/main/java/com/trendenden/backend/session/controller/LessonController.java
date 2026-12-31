package com.trendenden.backend.session.controller;

import com.trendenden.backend.common.security.AuthenticatedUser;
import com.trendenden.backend.session.dto.LessonRequest;
import com.trendenden.backend.session.dto.LessonResponse;
import com.trendenden.backend.session.service.LessonService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

/** Lesson endpoints. */
@RestController
@Tag(name = "Lessons")
public class LessonController {

	private final LessonService lessons;

	public LessonController(LessonService lessons) {
		this.lessons = lessons;
	}

	@PostMapping("/api/lessons")
	@ResponseStatus(HttpStatus.CREATED) // 201
	@Operation(summary = "Save a new lesson as a draft")
	public LessonResponse create(@AuthenticationPrincipal AuthenticatedUser me, @RequestBody LessonRequest body) {
		return lessons.create(me.id(), body);
	}

	@PutMapping("/api/lessons/{lessonId}")
	@Operation(summary = "Edit one of my lessons (all four fields)")
	public LessonResponse update(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable UUID lessonId,
			@RequestBody LessonRequest body) {
		return lessons.update(me.id(), lessonId, body);
	}

	@PostMapping("/api/lessons/{lessonId}/publish")
	@Operation(summary = "DRAFT or PAUSED -> ACTIVE")
	public LessonResponse publish(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable UUID lessonId) {
		return lessons.publish(me.id(), lessonId);
	}

	@PostMapping("/api/lessons/{lessonId}/pause")
	@Operation(summary = "ACTIVE -> PAUSED (bookings already made are kept)")
	public LessonResponse pause(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable UUID lessonId) {
		return lessons.pause(me.id(), lessonId);
	}

	@DeleteMapping("/api/lessons/{lessonId}")
	@ResponseStatus(HttpStatus.NO_CONTENT) // 204
	@Operation(summary = "Delete a lesson that was never booked")
	public void delete(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable UUID lessonId) {
		lessons.delete(me.id(), lessonId);
	}

	@GetMapping("/api/me/lessons")
	@Operation(summary = "All my lessons, drafts and paused included, newest first")
	public List<LessonResponse> myLessons(@AuthenticationPrincipal AuthenticatedUser me) {
		return lessons.myLessons(me.id());
	}

	/** Public: visitors only see active lessons. */
	@GetMapping("/api/lessons/{lessonId}")
	@Operation(summary = "One lesson (public; drafts only for their teacher)")
	public LessonResponse get(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable UUID lessonId) {
		return lessons.get(me == null ? null : me.id(), lessonId); // null = visitor
	}
}
