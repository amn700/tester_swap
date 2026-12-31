package com.trendenden.backend.session.repository;

import com.trendenden.backend.session.entity.Review;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.UUID;

/** Database access for reviews. */
public interface ReviewRepository extends JpaRepository<Review, UUID> {

	/** The reviews of one booking. */
	List<Review> findByBookingId(UUID bookingId);

	/** The reviews a user received. */
	@EntityGraph(attributePaths = "reviewer") // load the author too
	Page<Review> findByRevieweeId(UUID revieweeId, Pageable pageable);

	/** A user's average stars, null if no reviews. */
	@Query("select avg(r.stars) from Review r where r.reviewee.id = :userId")
	Double averageStarsFor(@Param("userId") UUID userId);

	long countByRevieweeId(UUID revieweeId);
}
