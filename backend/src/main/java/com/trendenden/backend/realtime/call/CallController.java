package com.trendenden.backend.realtime.call;

import com.trendenden.backend.common.security.AuthenticatedUser;
import com.trendenden.backend.common.security.CurrentUser;
import java.util.UUID;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class CallController {

    private final CallService callService;
    private final CurrentUser currentUser;

    public CallController(CallService callService, CurrentUser currentUser) {
        this.callService = callService;
        this.currentUser = currentUser;
    }

    @PostMapping("/api/bookings/{bookingId}/call-token")
    public CallTokenResponse token(@PathVariable UUID bookingId) {
        AuthenticatedUser me = currentUser.currentUser();
        return callService.token(me.id(), me.username(), bookingId);
    }
}