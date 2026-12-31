package com.trendenden.backend.matching.repository;

import com.trendenden.backend.matching.dto.TeacherRating;
import com.trendenden.backend.session.entity.AvailabilitySlot;
import com.trendenden.backend.session.entity.Lesson;
import com.trendenden.backend.session.entity.LessonCategory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.UUID;

/** Read-only search queries. A null filter is ignored. */
public interface DiscoverRepository extends Repository<Lesson, UUID> {

	/** Future free slots of teacher t. */
	String FREE_SLOT_OF_T = """
			from AvailabilitySlot s
			where s.teacher = t and s.startsAt > :now
			  and not exists (select b.id from Booking b where b.slot = s
			      and b.status <> com.trendenden.backend.session.entity.BookingStatus.CANCELLED)
			""";

	/** Reviews received as a teacher. */
	String TEACHING_REVIEWS_OF_T = """
			from Review r where r.reviewee = t and r.booking.lesson.teacher = t
			""";

	String SELECT = "select l from Lesson l join fetch l.teacher t\n"; // lessons with their teacher
	String COUNT = "select count(l) from Lesson l join l.teacher t\n"; // total number of results

	// Search filters ('!' escapes % and _)
	String FILTERS = """
			where l.status = com.trendenden.backend.session.entity.LessonStatus.ACTIVE
			  and t.suspendedAt is null
			  and (:category is null or l.category = :category)
			  and (:videoCall is null or l.videoCall = :videoCall)
			  and (:pattern is null
			       or lower(l.title) like :pattern escape '!'
			       or lower(l.description) like :pattern escape '!'
			       or lower(t.displayName) like :pattern escape '!'
			       or t.username like :pattern escape '!')
			  and (:availableOnly = false or exists (select s.id
			""" + FREE_SLOT_OF_T + "))\n";

	/** Newest lessons first. */
	@Query(value = SELECT + FILTERS + "order by l.createdAt desc, l.id", countQuery = COUNT + FILTERS)
	Page<Lesson> searchNewest(@Param("pattern") String pattern, @Param("category") LessonCategory category,
			@Param("videoCall") Boolean videoCall, @Param("availableOnly") boolean availableOnly,
			@Param("now") Instant now, Pageable pageable);

	/** Earliest free slot first. */
	@Query(value = SELECT + FILTERS + "order by (select min(s.startsAt) " + FREE_SLOT_OF_T + ") asc nulls last,"
			+ " l.createdAt desc, l.id", countQuery = COUNT + FILTERS)
	Page<Lesson> searchSoonest(@Param("pattern") String pattern, @Param("category") LessonCategory category,
			@Param("videoCall") Boolean videoCall, @Param("availableOnly") boolean availableOnly,
			@Param("now") Instant now, Pageable pageable);

	/** Best rating first. */
	@Query(value = SELECT + FILTERS + "order by (select avg(r.stars) " + TEACHING_REVIEWS_OF_T + ") desc nulls last,"
			+ " (select count(r) " + TEACHING_REVIEWS_OF_T + ") desc, l.createdAt desc, l.id", countQuery = COUNT + FILTERS)
	Page<Lesson> searchTopRated(@Param("pattern") String pattern, @Param("category") LessonCategory category,
			@Param("videoCall") Boolean videoCall, @Param("availableOnly") boolean availableOnly,
			@Param("now") Instant now, Pageable pageable);

	/** The next free slot of each teacher. */
	@Query(value = """
			SELECT DISTINCT ON (s.teacher_id) s.*
			FROM availability_slots s
			WHERE s.teacher_id IN (:teacherIds)
			  AND s.starts_at > :now
			  AND NOT EXISTS (SELECT 1 FROM bookings b WHERE b.slot_id = s.id AND b.status <> 'CANCELLED')
			ORDER BY s.teacher_id, s.starts_at
			""", nativeQuery = true)
	List<AvailabilitySlot> findNextFreeSlots(@Param("teacherIds") Collection<UUID> teacherIds,
			@Param("now") Instant now);

	/** The rating of each teacher. */
	@Query("""
			select new com.trendenden.backend.matching.dto.TeacherRating(r.reviewee.id, avg(r.stars), count(r))
			from Review r
			where r.reviewee.id in :teacherIds and r.booking.lesson.teacher.id = r.reviewee.id
			group by r.reviewee.id
			""")
	List<TeacherRating> findTeachingRatings(@Param("teacherIds") Collection<UUID> teacherIds);
}
