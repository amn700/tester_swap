package com.trendenden.backend.realtime.call;

import com.trendenden.backend.chat.service.ChatBooking;
import com.trendenden.backend.chat.service.ChatService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import io.livekit.server.AccessToken;
import io.livekit.server.RoomName;
import io.livekit.server.RoomJoin;
import java.time.Duration;
import io.livekit.server.CanPublishSources;
import java.util.UUID;
import java.util.List;

// Video goes through the LiveKit server, not through Spring. We only sign a short token
// that lets one user join one room (room = booking id), after the same checks as the chat.
@Service
public class CallService {

    private final ChatService chatService;
    private final String url;
    private final String apiKey;
    private final String apiSecret;

    public CallService(ChatService chatService,
                       @Value("${app.livekit.url}") String url,
                       @Value("${app.livekit.api-key}") String apiKey,
                       @Value("${app.livekit.api-secret}") String apiSecret) {
        this.chatService = chatService;
        this.url = url;
        this.apiKey = apiKey;
        this.apiSecret = apiSecret;
    }

    public CallTokenResponse token(UUID userId, String username, UUID bookingId) {
        ChatBooking booking = chatService.requireParticipant(userId, bookingId); // teacher/learner, CONFIRMED, started
        String room = bookingId.toString();
        AccessToken token = new AccessToken(apiKey, apiSecret);
        token.setIdentity(userId.toString());
        token.setName(username);
        token.setTtl(Duration.ofHours(2).toMillis());
        token.addGrants(new RoomJoin(true), new RoomName(room), new CanPublishSources(sources(booking)));
        return new CallTokenResponse(token.toJwt(), url, room, booking.videoCall());
    }

    // Voice and screen share are always allowed. The camera only if the teacher turned video on
    // for this lesson: LiveKit itself refuses a camera track when "camera" isn't in the list.
    private List<String> sources(ChatBooking booking) {
        return booking.videoCall()
                ? List.of("camera", "microphone", "screen_share", "screen_share_audio")
                : List.of("microphone", "screen_share", "screen_share_audio");
    }
}