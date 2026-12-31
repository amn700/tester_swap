package com.trendenden.backend.session.repository;

import com.trendenden.backend.session.entity.Booking;
import com.trendenden.backend.session.entity.BookingStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

/** Database access for bookings. */
public interface BookingRepository extends JpaRepository<Booking, UUID> {

	/** Is the slot taken? Call with CANCELLED. */
	boolean existsBySlotIdAndStatusNot(UUID slotId, BookingStatus status);

	/** Booking status of each of the teacher's slots. */
	@Query("""
			select new com.trendenden.backend.session.repository.SlotBookingStatus(b.slot.id, b.status)
			from Booking b
			where b.slot.teacher.id = :teacherId
			  and b.slot.endsAt > :from
			  and b.status <> com.trendenden.backend.session.entity.BookingStatus.CANCELLED
			""")
	List<SlotBookingStatus> findLiveStatusBySlot(@Param("teacherId") UUID teacherId, @Param("from") Instant from);

	/** The learner's active bookings overlapping a time range. */
	@EntityGraph(attributePaths = {"slot"})
	@Query("""
			select b from Booking b
			where b.learner.id = :learnerId
			  and b.status in (com.trendenden.backend.session.entity.BookingStatus.REQUESTED,
			                   com.trendenden.backend.session.entity.BookingStatus.CONFIRMED)
			  and b.slot.startsAt < :endsAt
			  and b.slot.endsAt > :startsAt
			""")
	List<Booking> findLiveAsLearnerOverlapping(@Param("learnerId") UUID learnerId,
			@Param("startsAt") Instant startsAt, @Param("endsAt") Instant endsAt);

	/** The slot's active booking, if any. Call with CANCELLED. */
	Optional<Booking> findFirstBySlotIdAndStatusNot(UUID slotId, BookingStatus status);

	/** Was this lesson ever booked? */
	boolean existsByLessonId(UUID lessonId);

	/** Learners with an upcoming booking of this lesson. */
	@Query("""
			select distinct b.learner.id from Booking b
			where b.lesson.id = :lessonId
			  and b.slot.startsAt > :now
			  and b.status in (com.trendenden.backend.session.entity.BookingStatus.REQUESTED,
			                   com.trendenden.backend.session.entity.BookingStatus.CONFIRMED)
			""")
	List<UUID> findWaitingLearnerIds(@Param("lessonId") UUID lessonId, @Param("now") Instant now);

	/** The learner's bookings. */
	@EntityGraph(attributePaths = {"slot", "lesson", "lesson.teacher"})
	Page<Booking> findByLearnerId(UUID learnerId, Pageable pageable);

	/** The teacher's bookings. */
	@EntityGraph(attributePaths = {"slot", "lesson", "learner"})
	Page<Booking> findByLessonTeacherId(UUID teacherId, Pageable pageable);

	/** Finds a booking and locks it. */
	@Query(value = "SELECT * FROM bookings WHERE id = :id FOR UPDATE", nativeQuery = true)
	Optional<Booking> findByIdForUpdate(@Param("id") UUID id);

	/** Unanswered requests whose slot has started. */
	@Query("""
			select b.id from Booking b
			where b.status = com.trendenden.backend.session.entity.BookingStatus.REQUESTED
			  and b.slot.startsAt <= :now
			""")
	List<UUID> findUnansweredStartedIds(@Param("now") Instant now);

	/** Confirmed sessions that ended before {@code cutoff}. */
	@Query("""
			select b.id from Booking b
			where b.status = com.trendenden.backend.session.entity.BookingStatus.CONFIRMED
			  and b.slot.endsAt <= :cutoff
			""")
	List<UUID> findConfirmedEndedBeforeIds(@Param("cutoff") Instant cutoff);

	/** One booking with all its details. */
	@EntityGraph(attributePaths = {"slot", "lesson", "lesson.teacher", "learner"})
	Optional<Booking> findDetailedById(UUID id);

	/** The user's open bookings that haven't ended, as teacher or learner. */
	@Query("""
			select b.id from Booking b
			where (b.learner.id = :userId or b.lesson.teacher.id = :userId)
			  and b.status in (com.trendenden.backend.session.entity.BookingStatus.REQUESTED,
			                   com.trendenden.backend.session.entity.BookingStatus.CONFIRMED)
			  and b.slot.endsAt > :now
			order by b.id
			""")
	List<UUID> findOpenIdsOf(@Param("userId") UUID userId, @Param("now") Instant now);
}
