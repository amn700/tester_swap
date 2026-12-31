package com.trendenden.backend.session.repository;

import com.trendenden.backend.session.entity.Lesson;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** Database access for lessons. */
public interface LessonRepository extends JpaRepository<Lesson, UUID> {

	/** The teacher's lessons, newest first. */
	List<Lesson> findByTeacherIdOrderByCreatedAtDesc(UUID teacherId);

	/** Finds a lesson and locks it. */
	@Query(value = "SELECT * FROM classes WHERE id = :id FOR UPDATE", nativeQuery = true)
	Optional<Lesson> findByIdForUpdate(@Param("id") UUID id);

	/** Is any of these users suspended? Always reads the database, never a loaded entity. */
	@Query("select count(u) > 0 from User u where u.id in :userIds and u.suspendedAt is not null")
	boolean anySuspended(@Param("userIds") Collection<UUID> userIds);
}
