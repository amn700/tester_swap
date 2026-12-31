package com.trendenden.backend.session.repository;

import com.trendenden.backend.session.entity.AvailabilitySlot;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** Database access for slots. */
public interface AvailabilitySlotRepository extends JpaRepository<AvailabilitySlot, UUID> {

	/** Finds a slot and locks it. Native SQL: @Lock is too weak here. */
	@Query(value = "SELECT * FROM availability_slots WHERE id = :id FOR UPDATE", nativeQuery = true)
	Optional<AvailabilitySlot> findByIdForUpdate(@Param("id") UUID id);

	/** The teacher's slots that haven't ended. */
	List<AvailabilitySlot> findByTeacherIdAndEndsAtAfterOrderByStartsAt(UUID teacherId, Instant now);

	/** The teacher's slots overlapping a time range. */
	@Query("""
			select s from AvailabilitySlot s
			where s.teacher.id = :teacherId
			  and s.startsAt < :endsAt
			  and s.endsAt > :startsAt
			order by s.startsAt
			""")
	List<AvailabilitySlot> findOverlapping(@Param("teacherId") UUID teacherId,
			@Param("startsAt") Instant startsAt, @Param("endsAt") Instant endsAt);

	/** The teacher's future free slots. */
	@Query("""
			select s from AvailabilitySlot s
			where s.teacher.id = :teacherId
			  and s.teacher.suspendedAt is null
			  and s.startsAt > :now
			  and not exists (
			      select b from Booking b
			      where b.slot = s
			        and b.status <> com.trendenden.backend.session.entity.BookingStatus.CANCELLED)
			order by s.startsAt
			""")
	List<AvailabilitySlot> findFreeSlots(@Param("teacherId") UUID teacherId, @Param("now") Instant now);
}
