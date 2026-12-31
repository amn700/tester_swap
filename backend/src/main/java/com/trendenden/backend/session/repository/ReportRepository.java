package com.trendenden.backend.session.repository;

import com.trendenden.backend.session.entity.Report;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.UUID;

/** Database access for reports. */
public interface ReportRepository extends JpaRepository<Report, UUID> {

	/** All reports with their details. */
	@EntityGraph(attributePaths = {"reporter", "reported", "booking", "booking.lesson", "booking.slot"})
	Page<Report> findAllBy(Pageable pageable);

	/** Bookings this person reported. */
	@Query("select r.booking.id from Report r where r.reporter.id = :reporterId")
	List<UUID> findBookingIdsByReporter(@Param("reporterId") UUID reporterId);
}
