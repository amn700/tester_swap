package com.trendenden.backend.realtime.presence;

import java.io.IOException;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.WebSocketSession;

// Every open WebSocket by session id, so the server can close a user's sockets.
// No dependencies on purpose: WebSocketConfig needs it, and SimpUserRegistry comes from that config.
@Component
public class WebSocketSessions {

    private final Map<String, WebSocketSession> open = new ConcurrentHashMap<>();

    public void add(WebSocketSession session) {
        open.put(session.getId(), session);
    }

    public void remove(String sessionId) {
        open.remove(sessionId);
    }

    public void close(String sessionId) {
        WebSocketSession session = open.get(sessionId);
        if (session == null) {
            return;
        }
        try {
            session.close(CloseStatus.POLICY_VIOLATION);
        } catch (IOException ignored) {
            // already closing: nothing to do
        }
    }
}
