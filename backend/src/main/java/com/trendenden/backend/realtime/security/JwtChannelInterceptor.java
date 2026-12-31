package com.trendenden.backend.realtime.security;

import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.stereotype.Component;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.MessageDeliveryException;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import com.trendenden.backend.common.security.AuthenticatedUser;
import com.trendenden.backend.common.security.TokenParser;

@Component
public class JwtChannelInterceptor implements ChannelInterceptor{
   private final TokenParser tokenParser;

    public JwtChannelInterceptor(TokenParser tokenParser){
        this.tokenParser = tokenParser;
    }

    @Override
    public Message<?> preSend(Message<?> message, MessageChannel channel){
        StompHeaderAccessor accessor = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
        if (accessor == null){
            return message;
        }
        if (StompCommand.CONNECT.equals(accessor.getCommand())){
            authenticate(accessor);
        }
        else if (StompCommand.SUBSCRIBE.equals(accessor.getCommand())){
            checkSubscription(accessor.getDestination());
        }
        else if (StompCommand.SEND.equals(accessor.getCommand())){
            checkSend(accessor.getDestination());
        }
        return message;
    }

    private void authenticate(StompHeaderAccessor accessor){
        String header = accessor.getFirstNativeHeader("Authorization");
        if (header == null || !header.startsWith("Bearer ")){
            throw new MessageDeliveryException("Missing or invalid Authorization header");
        }
        String token = header.substring(7);
        AuthenticatedUser user = tokenParser.parse(token).orElseThrow(() -> new MessageDeliveryException("Invalid token"));
        String userId = String.valueOf(user.id());
        accessor.setUser(() -> userId);
    }

    // Only private user queues (+ the ping topic). Blocks subscribing to raw broker queues of other users.
    private void checkSubscription(String destination){
        boolean allowed = destination != null
                && (destination.startsWith("/user/queue/") || destination.equals("/topic/pong"));
        if (!allowed){
            throw new MessageDeliveryException("Subscription not allowed");
        }
    }

    // Clients may only SEND to /app/** (my controllers, with their checks).
    // A SEND to /user, /queue or /topic would go straight to the broker and skip them.
    private void checkSend(String destination){
        if (destination == null || !destination.startsWith("/app/")){
            throw new MessageDeliveryException("Send not allowed");
        }
    }
}