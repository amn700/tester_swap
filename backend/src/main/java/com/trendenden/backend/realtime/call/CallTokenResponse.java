package com.trendenden.backend.realtime.call;

// What the frontend needs to join: room.connect(url, token).
// videoCall = false: hide the camera button (LiveKit refuses the camera anyway).
public record CallTokenResponse(String token, String url, String room, boolean videoCall) {}