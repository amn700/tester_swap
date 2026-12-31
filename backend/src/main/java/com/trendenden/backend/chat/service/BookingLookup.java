package com.trendenden.backend.chat.service;

import com.trendenden.backend.session.repository.BookingRepository;
import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;


// Reads a booking and keeps only what chat needs.
@Component
public class BookingLookup {
    private final BookingRepository bookings;

    public BookingLookup(BookingRepository bookings){
        this.bookings = bookings;
    }
    @Transactional(readOnly = true)
    public Optional<ChatBooking> find(UUID bookingId){
        return bookings.findDetailedById(bookingId)
                .map(b -> new ChatBooking(
                        b.getId(),
                        b.getLesson().getTeacher().getId(),
                        b.getLearner().getId(),
                        b.getStatus().name(),
                        b.getSlot().getStartsAt(),
                        b.getLesson().hasVideoCall()));
    }
}