package com.trendenden.backend.session.service;

import com.trendenden.backend.session.entity.Booking;
import com.trendenden.backend.session.repository.BookingRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.UUID;
import java.util.concurrent.TimeUnit;

/** Completes finished sessions the teacher didn't mark done. */
@Component
public class BookingAutoCompleteJob {

	private static final Logger log = LoggerFactory.getLogger(BookingAutoCompleteJob.class);

	private final BookingRepository bookings;
	private final BookingService bookingService;

	public BookingAutoCompleteJob(BookingRepository bookings, BookingService bookingService) {
		this.bookings = bookings;
		this.bookingService = bookingService;
	}

	@Scheduled(fixedDelay = 5, timeUnit = TimeUnit.MINUTES)
	public void completeFinishedSessions() {
		Instant cutoff = Instant.now().minus(Booking.AUTO_COMPLETE_AFTER); // ended before this time
		int completed = 0;
		for (UUID id : bookings.findConfirmedEndedBeforeIds(cutoff)) {
			try {
				if (bookingService.autoComplete(id)) { // own transaction
					completed++;
				}
			} catch (RuntimeException e) {
				log.warn("Could not auto-complete booking {}", id, e); // retried on the next run
			}
		}
		if (completed > 0) {
			log.info("Auto-completed {} session(s) nobody marked as done", completed);
		}
	}
}
