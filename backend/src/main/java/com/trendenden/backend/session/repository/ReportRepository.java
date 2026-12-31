package com.trendenden.backend.session.repository;

import com.trendenden.backend.session.entity.Report;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

/** Database access for reports. */
public interface ReportRepository extends JpaRepository<Report, UUID> {

	/** All reports with their details. */
	@EntityGraph(attributePaths = {"reporter", "reported", "booking", "booking.lesson", "booking.slot"})
	Page<Report> findAllBy(Pageable pageable);
}
