package com.trendenden.backend.realtime.call;

import com.trendenden.backend.session.event.BookingCancelled;
import io.livekit.server.RoomServiceClient;
import java.io.IOException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;
import retrofit2.Response;

// A cancelled booking ends its call: the room (= booking id) is deleted, everyone in it leaves.
// Also covers a suspension, which cancels the user's bookings.
@Component
public class CallCleanupListener {

    private static final Logger log = LoggerFactory.getLogger(CallCleanupListener.class);
    private final RoomServiceClient rooms;

    public CallCleanupListener(@Value("${app.livekit.api-url}") String apiUrl,
                               @Value("${app.livekit.api-key}") String apiKey,
                               @Value("${app.livekit.api-secret}") String apiSecret) {
        this.rooms = RoomServiceClient.createClient(apiUrl, apiKey, apiSecret);
    }

    // After commit, like the sockets: the booking must be saved as cancelled first.
    @TransactionalEventListener
    public void on(BookingCancelled e) {
        String room = e.bookingId().toString();
        try {
            Response<Void> response = rooms.deleteRoom(room).execute();
            // 404: most cancelled bookings never had a call
            if (!response.isSuccessful() && response.code() != 404) {
                log.warn("LiveKit did not delete room {}: HTTP {}", room, response.code());
            }
        } catch (IOException ex) {
            // LiveKit down: the booking is cancelled anyway, so only log it
            log.warn("LiveKit unreachable, room {} not deleted", room, ex);
        }
    }
}
