package com.trendenden.backend.realtime;

import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

// Sends a WebSocket push only once the current transaction is saved.
// Sent any earlier, the browser can react at once (mark as read, reload the unread counts)
// before the change is in the database, and get a 404 or old data.
public final class AfterCommit {

    private AfterCommit() {}

    public static void run(Runnable send) {
        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            send.run(); // no transaction: the save is already committed
            return;
        }
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                send.run();
            }
        });
    }
}
