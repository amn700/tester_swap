package com.trendenden.backend.session.service;

import com.trendenden.backend.session.repository.BookingRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.UUID;
import java.util.concurrent.TimeUnit;

/** Closes requests the teacher never answered. */
@Component
public class BookingExpiryJob {

	private static final Logger log = LoggerFactory.getLogger(BookingExpiryJob.class);

	private final BookingRepository bookings;
	private final BookingService bookingService;

	public BookingExpiryJob(BookingRepository bookings, BookingService bookingService) {
		this.bookings = bookings;
		this.bookingService = bookingService;
	}

	// Runs 5 minutes after the last run ends
	@Scheduled(fixedDelay = 5, timeUnit = TimeUnit.MINUTES)
	public void expireUnansweredRequests() {
		int expired = 0;
		for (UUID id : bookings.findUnansweredStartedIds(Instant.now())) {
			try {
				if (bookingService.expire(id)) { // own transaction
					expired++;
				}
			} catch (RuntimeException e) {
				log.warn("Could not expire booking {}", id, e); // retried on the next run
			}
		}
		if (expired > 0) {
			log.info("Expired {} unanswered booking request(s)", expired);
		}
	}
}
