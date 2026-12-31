package com.trendenden.backend.realtime.presence;

import java.util.UUID;

import org.springframework.messaging.simp.user.SimpUser;
import org.springframework.messaging.simp.user.SimpUserRegistry;
import org.springframework.stereotype.Service;

// Online = at least one open WebSocket. Spring's SimpUserRegistry already keeps, in memory,
// every connected Principal (name = user id, set on CONNECT by JwtChannelInterceptor).
// A user with two tabs stays in it until the last one closes.
@Service
public class PresenceService {

    private final SimpUserRegistry userRegistry;

    public PresenceService(SimpUserRegistry userRegistry) {
        this.userRegistry = userRegistry;
    }

    public boolean isOnline(UUID userId) {
        return userRegistry.getUser(userId.toString()) != null;
    }

    // Another tab of this user is still open (this session left out, whether the registry
    // has already added or removed it).
    public boolean hasOtherSessions(UUID userId, String sessionId) {
        SimpUser user = userRegistry.getUser(userId.toString());
        return user != null && user.getSessions().stream().anyMatch(s -> !s.getId().equals(sessionId));
    }
}