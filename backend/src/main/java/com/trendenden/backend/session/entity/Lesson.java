package com.trendenden.backend.session.entity;

import com.trendenden.backend.common.exception.BadRequestException;
import com.trendenden.backend.user.entity.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.Instant;
import java.util.UUID;

/** A lesson published by a teacher ("classes" table). */
@Entity
@Table(name = "classes")
public class Lesson {

	public static final int TITLE_MIN = 3, TITLE_MAX = 60;
	public static final int DESCRIPTION_MIN = 20, DESCRIPTION_MAX = 160;

	@Id
	@GeneratedValue(strategy = GenerationType.UUID) // id generated in Java
	private UUID id;

	// The lesson's teacher
	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "teacher_id", nullable = false)
	private User teacher;

	@Column(nullable = false, length = TITLE_MAX)
	private String title;

	@Enumerated(EnumType.STRING) // stored as text
	@Column(nullable = false, length = 20)
	private LessonCategory category;

	@Column(nullable = false, length = DESCRIPTION_MAX)
	private String description;

	@Column(name = "video_call", nullable = false)
	private boolean videoCall;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, length = 20)
	private LessonStatus status;

	@CreationTimestamp // set on insert
	@Column(name = "created_at", nullable = false, updatable = false)
	private Instant createdAt;

	@UpdateTimestamp // set on every update
	@Column(name = "updated_at", nullable = false)
	private Instant updatedAt;

	/** For Hibernate. */
	protected Lesson() {
	}

	/** Creates a lesson as a draft. */
	public Lesson(User teacher, String title, LessonCategory category, String description, boolean videoCall) {
		this.teacher = teacher;
		updateDetails(title, category, description, videoCall); // validates the fields
		this.status = LessonStatus.DRAFT;
	}

	/** Edits the lesson's details. */
	public void updateDetails(String title, LessonCategory category, String description, boolean videoCall) {
		// Check everything first
		String checkedTitle = checkedText(title, "title", TITLE_MIN, TITLE_MAX);
		String checkedDescription = checkedText(description, "description", DESCRIPTION_MIN, DESCRIPTION_MAX);
		if (category == null) {
			throw new BadRequestException("LESSON_CATEGORY_REQUIRED", "Pick a category.");
		}
		// Then save the values
		this.title = checkedTitle;
		this.category = category;
		this.description = checkedDescription;
		this.videoCall = videoCall;
	}

	/** Publishes the lesson: DRAFT or PAUSED -> ACTIVE. */
	public void publish() {
		if (status == LessonStatus.ACTIVE) { // already published
			throw new BadRequestException("LESSON_ALREADY_ACTIVE", "This lesson is already published.");
		}
		status = LessonStatus.ACTIVE;
	}

	/** Hides the lesson: ACTIVE -> PAUSED. */
	public void pause() {
		if (status != LessonStatus.ACTIVE) {
			throw new BadRequestException("LESSON_NOT_ACTIVE", "Only a published lesson can be paused.");
		}
		status = LessonStatus.PAUSED;
	}

	/** Can learners book it? */
	public boolean isBookable() {
		return status == LessonStatus.ACTIVE && !teacher.isSuspended(); // a suspended teacher's lessons are hidden
	}

	/** Is this user the lesson's teacher? */
	public boolean isTaughtBy(UUID userId) {
		return teacher.getId().equals(userId);
	}

	// Trims the text and checks its length
	private static String checkedText(String value, String field, int min, int max) {
		String trimmed = value == null ? "" : value.trim(); // null becomes empty
		if (trimmed.length() < min || trimmed.length() > max) {
			throw new BadRequestException("LESSON_" + field.toUpperCase() + "_LENGTH",
					"The " + field + " must be " + min + " to " + max + " characters.");
		}
		return trimmed;
	}

	public UUID getId() {
		return id;
	}

	public User getTeacher() {
		return teacher;
	}

	public String getTitle() {
		return title;
	}

	public LessonCategory getCategory() {
		return category;
	}

	public String getDescription() {
		return description;
	}

	public boolean hasVideoCall() {
		return videoCall;
	}

	public LessonStatus getStatus() {
		return status;
	}

	public Instant getCreatedAt() {
		return createdAt;
	}

	public Instant getUpdatedAt() {
		return updatedAt;
	}

}
