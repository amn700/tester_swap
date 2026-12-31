package com.trendenden.backend.realtime.presence;

import com.trendenden.backend.user.event.UserSuspended;
import org.springframework.messaging.simp.user.SimpUser;
import org.springframework.messaging.simp.user.SimpUserRegistry;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;

// A suspended user loses their open sockets right away. Reconnecting is already refused.
@Component
public class SuspendedUserListener {

    private final SimpUserRegistry users;
    private final WebSocketSessions sessions;

    public SuspendedUserListener(SimpUserRegistry users, WebSocketSessions sessions) {
        this.users = users;
        this.sessions = sessions;
    }

    // After commit: the browser reconnects after 5s, and must find the suspension saved.
    @TransactionalEventListener
    public void on(UserSuspended e) {
        SimpUser user = users.getUser(e.userId().toString());
        if (user == null) {
            return; // offline: nothing to close
        }
        // a STOMP session id is the id of its WebSocketSession
        user.getSessions().forEach(s -> sessions.close(s.getId()));
    }
}
