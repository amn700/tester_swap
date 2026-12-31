export function getCompletedBookingId(body: unknown) {
  if (
    typeof body !== "object" ||
    body === null ||
    !("type" in body) ||
    body.type !== "BOOKING_COMPLETED" ||
    !("payload" in body) ||
    typeof body.payload !== "string"
  ) {
    return null
  }

  try {
    const payload: unknown = JSON.parse(body.payload)
    return typeof payload === "object" &&
      payload !== null &&
      "bookingId" in payload &&
      typeof payload.bookingId === "string"
      ? payload.bookingId
      : null
  } catch {
    return null
  }
}
