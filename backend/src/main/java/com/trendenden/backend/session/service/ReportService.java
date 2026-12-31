package com.trendenden.backend.session.service;

import com.trendenden.backend.common.exception.ConflictException;
import com.trendenden.backend.common.exception.NotFoundException;
import com.trendenden.backend.session.dto.ReportRequest;
import com.trendenden.backend.session.dto.ReportResponse;
import com.trendenden.backend.session.entity.Booking;
import com.trendenden.backend.session.entity.Report;
import com.trendenden.backend.session.repository.BookingRepository;
import com.trendenden.backend.session.repository.ReportRepository;
import com.trendenden.backend.user.entity.User;
import com.trendenden.backend.user.repository.UserRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

/** Manages reports between booking participants. */
@Service
@Transactional
public class ReportService {

	private final ReportRepository reports;
	private final BookingRepository bookings;
	private final UserRepository users;

	public ReportService(ReportRepository reports, BookingRepository bookings, UserRepository users) {
		this.reports = reports;
		this.bookings = bookings;
		this.users = users;
	}

	/** Reports the other participant. */
	public ReportResponse write(UUID actorId, UUID bookingId, ReportRequest request) {
		User reporter = users.findById(actorId)
				.orElseThrow(() -> new NotFoundException("USER_NOT_FOUND", "Your account no longer exists."));
		Booking booking = bookings.findDetailedById(bookingId)
				.filter(b -> b.isParticipant(actorId)) // participants only
				.orElseThrow(() -> new NotFoundException("BOOKING_NOT_FOUND", "This booking doesn't exist."));
		Report report = new Report(booking, reporter, request.text()); // validates the text
		try {
			reports.saveAndFlush(report);
		} catch (DataIntegrityViolationException e) {
			if (ServiceSupport.violated(e, "uq_reports_booking_reporter")) {
				throw alreadyReported(); // only one report per person
			}
			throw e;
		}
		return ReportResponse.from(report);
	}

	/** The bookings this person already reported, so the app can hide the button. */
	@Transactional(readOnly = true)
	public List<UUID> reportedBy(UUID reporterId) {
		return reports.findBookingIdsByReporter(reporterId);
	}

	/** All reports, newest first. */
	@Transactional(readOnly = true)
	public Page<ReportResponse> all(int page, int size) {
		var pageable = ServiceSupport.page(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
		return reports.findAllBy(pageable).map(ReportResponse::from);
	}

	private static ConflictException alreadyReported() {
		return new ConflictException("REPORT_ALREADY_SENT", "You already reported this session.");
	}
}
