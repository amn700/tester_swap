package com.trendenden.backend.session.repository;

import com.trendenden.backend.session.entity.Booking;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;

/** Counting queries for the admin dashboard. */
public interface AdminStatsRepository extends Repository<Booking, UUID> {

	/** Bookings per status. */
	@Query("""
			select new com.trendenden.backend.session.repository.StatusCount(b.status, count(b))
			from Booking b
			group by b.status
			""")
	List<StatusCount> countByStatus();

	/** Sessions happening now. */
	@Query("""
			select count(b) from Booking b
			where b.status = com.trendenden.backend.session.entity.BookingStatus.CONFIRMED
			  and b.slot.startsAt <= :now and b.slot.endsAt > :now
			""")
	long countLive(@Param("now") Instant now);

	/** Sessions not started yet. */
	@Query("""
			select count(b) from Booking b
			where b.status in (com.trendenden.backend.session.entity.BookingStatus.REQUESTED,
			                   com.trendenden.backend.session.entity.BookingStatus.CONFIRMED)
			  and b.slot.startsAt > :now
			""")
	long countUpcoming(@Param("now") Instant now);

	// Native SQL: groups by UTC day

	/** Bookings created per day. */
	@Query(value = """
			SELECT to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS day, count(*) AS count
			FROM bookings WHERE created_at >= :from GROUP BY 1
			""", nativeQuery = true)
	List<DayCount> bookedPerDay(@Param("from") Instant from);

	/** Bookings completed per day. */
	@Query(value = """
			SELECT to_char(completed_at AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS day, count(*) AS count
			FROM bookings WHERE completed_at >= :from GROUP BY 1
			""", nativeQuery = true)
	List<DayCount> completedPerDay(@Param("from") Instant from);

	/** Bookings cancelled per day. */
	@Query(value = """
			SELECT to_char(cancelled_at AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS day, count(*) AS count
			FROM bookings WHERE cancelled_at >= :from GROUP BY 1
			""", nativeQuery = true)
	List<DayCount> cancelledPerDay(@Param("from") Instant from);

	/** Active lessons per category. */
	@Query("""
			select new com.trendenden.backend.session.repository.CategoryCount(l.category, count(l))
			from Lesson l
			where l.status = com.trendenden.backend.session.entity.LessonStatus.ACTIVE
			group by l.category
			""")
	List<CategoryCount> activeLessonsPerCategory();

	/** Teachers with an active lesson, per category. */
	@Query("""
			select new com.trendenden.backend.session.repository.CategoryCount(l.category, count(distinct l.teacher.id))
			from Lesson l
			where l.status = com.trendenden.backend.session.entity.LessonStatus.ACTIVE
			group by l.category
			""")
	List<CategoryCount> teachersPerCategory();

	/** Bookings per category, cancelled excluded. */
	@Query("""
			select new com.trendenden.backend.session.repository.CategoryCount(b.lesson.category, count(b))
			from Booking b
			where b.status <> com.trendenden.backend.session.entity.BookingStatus.CANCELLED
			group by b.lesson.category
			""")
	List<CategoryCount> bookingsPerCategory();
}
