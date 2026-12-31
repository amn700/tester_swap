import { apiRequest, apiRequestNoContent } from "./api-client"

export const MIN_SLOT_MINUTES = 15
export const MAX_SLOT_MINUTES = 4 * 60

export type SlotState = "AVAILABLE" | "BOOKED" | "IN_SESSION" | "UNUSED"

export interface FreeSlot {
  id: string
  teacherId: string
  startsAt: string
  endsAt: string
  durationMinutes: number
  booked: boolean
  started: boolean
  state: SlotState
}

export interface MySlot extends FreeSlot {}

export function getMySlots(
  accessToken?: string | null,
  signal?: AbortSignal
): Promise<MySlot[]> {
  return apiRequest<MySlot[]>("/me/slots", { accessToken, signal })
}

export function addMySlot(
  startsAt: string,
  endsAt: string,
  accessToken?: string | null
): Promise<MySlot> {
  return apiRequest<MySlot>("/me/slots", {
    method: "POST",
    accessToken,
    json: { startsAt, endsAt },
  })
}

export function deleteMySlot(
  slotId: string,
  accessToken?: string | null
): Promise<void> {
  return apiRequestNoContent(`/me/slots/${encodeURIComponent(slotId)}`, {
    method: "DELETE",
    accessToken,
  })
}

export function changeMySlot(
  slot: MySlot,
  startsAt: string,
  endsAt: string,
  accessToken?: string | null
): Promise<MySlot> {
  return apiRequest<MySlot>(`/me/slots/${encodeURIComponent(slot.id)}`, {
    method: "PATCH",
    accessToken,
    json: { startsAt, endsAt },
  })
}

export function getTeacherFreeSlots(teacherId: string): Promise<FreeSlot[]> {
  return apiRequest<FreeSlot[]>(
    `/teachers/${encodeURIComponent(teacherId)}/free-slots`
  )
}
