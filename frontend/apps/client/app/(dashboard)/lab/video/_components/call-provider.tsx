"use client"

import type { Participant, RemoteTrack, Room } from "livekit-client"
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react"

import { useAuth } from "@/components/auth-provider"
import { WS_URL } from "@/lib/api-config"
import { getCallToken } from "@/lib/session-api"
import { useLabBooking } from "../../_components/lab-booking-context"

export type CallState = "idle" | "joining" | "connected" | "reconnecting"

type CallContextValue = {
  callState: CallState
  videoAllowed: boolean
  participants: Participant[]
  speaking: ReadonlySet<string>
  micEnabled: boolean
  cameraEnabled: boolean
  screenShareEnabled: boolean
  hasJoined: boolean
  callError: string | null
  setCallError: (error: string | null) => void
  joinCall: () => Promise<void>
  leaveCall: () => void
  toggleMicrophone: () => Promise<void>
  toggleCamera: () => Promise<void>
  toggleScreenShare: () => Promise<void>
}

const CallContext = createContext<CallContextValue | null>(null)

export function CallProvider({ children }: { children: React.ReactNode }) {
  const booking = useLabBooking()
  const { accessToken } = useAuth()
  const [videoAllowed, setVideoAllowed] = useState(booking.videoCall)
  const [callState, setCallState] = useState<CallState>("idle")
  const [participants, setParticipants] = useState<Participant[]>([])
  const [speaking, setSpeaking] = useState<ReadonlySet<string>>(new Set())
  const [micEnabled, setMicEnabled] = useState(false)
  const [cameraEnabled, setCameraEnabled] = useState(false)
  const [screenShareEnabled, setScreenShareEnabled] = useState(false)
  const [hasJoined, setHasJoined] = useState(false)
  const [callError, setCallError] = useState<string | null>(null)
  const roomRef = useRef<Room | null>(null)
  const joinAbortRef = useRef<AbortController | null>(null)

  const syncRoom = useCallback((room: Room) => {
    if (roomRef.current !== room) return
    setParticipants([
      room.localParticipant,
      ...room.remoteParticipants.values(),
    ])
    setMicEnabled(room.localParticipant.isMicrophoneEnabled)
    setCameraEnabled(room.localParticipant.isCameraEnabled)
    setScreenShareEnabled(room.localParticipant.isScreenShareEnabled)
    setSpeaking(
      new Set(room.activeSpeakers.map((participant) => participant.identity))
    )
  }, [])

  const resetCall = useCallback(() => {
    roomRef.current = null
    setParticipants([])
    setMicEnabled(false)
    setCameraEnabled(false)
    setScreenShareEnabled(false)
    setSpeaking(new Set())
    setCallState("idle")
  }, [])

  useEffect(
    () => () => {
      joinAbortRef.current?.abort()
      joinAbortRef.current = null
      const room = roomRef.current
      roomRef.current = null
      if (room) void room.disconnect()
    },
    []
  )

  const joinCall = useCallback(async () => {
    if (!accessToken || roomRef.current || joinAbortRef.current) return

    const controller = new AbortController()
    joinAbortRef.current = controller
    setCallState("joining")
    setCallError(null)
    let room: Room | null = null

    try {
      const [{ ConnectionState, Room, RoomEvent, setLogLevel }, call] =
        await Promise.all([
          import("livekit-client"),
          getCallToken(booking.id, accessToken, controller.signal),
        ])
      if (controller.signal.aborted) return

      setLogLevel("silent")
      const joined = new Room({ adaptiveStream: true, dynacast: true })
      room = joined
      roomRef.current = joined

      const sync = () => syncRoom(joined)

      joined
        .on(RoomEvent.TrackSubscribed, sync)
        .on(RoomEvent.TrackUnsubscribed, sync)
        .on(RoomEvent.LocalTrackPublished, sync)
        .on(RoomEvent.LocalTrackUnpublished, sync)
        .on(RoomEvent.ActiveSpeakersChanged, sync)
        .on(RoomEvent.TrackPublished, sync)
        .on(RoomEvent.TrackUnpublished, sync)
        .on(RoomEvent.TrackMuted, sync)
        .on(RoomEvent.TrackUnmuted, sync)
        .on(RoomEvent.ParticipantConnected, sync)
        .on(RoomEvent.ParticipantDisconnected, sync)
        .on(RoomEvent.ConnectionStateChanged, (state) => {
          if (roomRef.current !== joined) return
          if (state === ConnectionState.Connected) {
            setCallState("connected")
          } else if (
            state === ConnectionState.Reconnecting ||
            state === ConnectionState.SignalReconnecting
          ) {
            setCallState("reconnecting")
          } else if (state === ConnectionState.Connecting) {
            setCallState("joining")
          }
        })
        .on(RoomEvent.Disconnected, () => {
          if (roomRef.current !== joined) return
          resetCall()
          setCallError(
            "The call disconnected. You can rejoin when you’re ready."
          )
        })

      setVideoAllowed(call.videoCall)
      // A path such as /livekit resolves to the host that serves the API.
      await joined.connect(new URL(call.url, WS_URL).href, call.token)
      if (controller.signal.aborted || roomRef.current !== joined) {
        await joined.disconnect()
        return
      }

      setHasJoined(true)
      setCallState("connected")
      sync()

      try {
        await joined.localParticipant.setMicrophoneEnabled(true)
      } catch {
        if (!controller.signal.aborted && roomRef.current === joined) {
          setCallError(
            "Connected, but your microphone could not be started. Check your browser permissions."
          )
        }
      }
      sync()
    } catch (error) {
      if (controller.signal.aborted) return
      resetCall()
      setCallError(
        error instanceof Error
          ? error.message
          : "Could not join the call. Please try again."
      )
      await room?.disconnect()
    } finally {
      if (joinAbortRef.current === controller) joinAbortRef.current = null
    }
  }, [accessToken, booking.id, resetCall, syncRoom])

  const leaveCall = useCallback(() => {
    joinAbortRef.current?.abort()
    joinAbortRef.current = null
    const room = roomRef.current
    resetCall()
    setCallError(null)
    if (room) void room.disconnect()
  }, [resetCall])

  const updateDevices = useCallback(
    async (change: (room: Room) => Promise<unknown>, failure: string) => {
      const room = roomRef.current
      if (!room) return
      try {
        setCallError(null)
        await change(room)
      } catch (error) {
        const dismissed =
          failure === SCREEN_SHARE_ERROR &&
          error instanceof Error &&
          error.name === "NotAllowedError"
        if (!dismissed && roomRef.current === room) setCallError(failure)
      }
      syncRoom(room)
    },
    [syncRoom]
  )

  const toggleMicrophone = useCallback(
    () =>
      updateDevices(
        ({ localParticipant }) =>
          localParticipant.setMicrophoneEnabled(
            !localParticipant.isMicrophoneEnabled
          ),
        "Could not change microphone state. Check your permissions."
      ),
    [updateDevices]
  )

  const toggleCamera = useCallback(async () => {
    if (!videoAllowed) return
    await updateDevices(
      ({ localParticipant }) =>
        localParticipant.setCameraEnabled(!localParticipant.isCameraEnabled),
      "Could not change camera state. Check your permissions."
    )
  }, [updateDevices, videoAllowed])

  const toggleScreenShare = useCallback(
    () =>
      updateDevices(
        ({ localParticipant }) =>
          localParticipant.setScreenShareEnabled(
            !localParticipant.isScreenShareEnabled,
            { audio: true }
          ),
        SCREEN_SHARE_ERROR
      ),
    [updateDevices]
  )

  const value = useMemo(
    () => ({
      callState,
      videoAllowed,
      participants,
      speaking,
      micEnabled,
      cameraEnabled,
      screenShareEnabled,
      hasJoined,
      callError,
      setCallError,
      joinCall,
      leaveCall,
      toggleMicrophone,
      toggleCamera,
      toggleScreenShare,
    }),
    [
      callState,
      videoAllowed,
      participants,
      speaking,
      micEnabled,
      cameraEnabled,
      screenShareEnabled,
      hasJoined,
      callError,
      joinCall,
      leaveCall,
      toggleMicrophone,
      toggleCamera,
      toggleScreenShare,
    ]
  )

  return (
    <CallContext.Provider value={value}>
      {children}
      <CallAudio participants={participants} />
    </CallContext.Provider>
  )
}

const SCREEN_SHARE_ERROR =
  "Could not start screen sharing. Check your browser permissions and try again."

function CallAudio({ participants }: { participants: Participant[] }) {
  return participants
    .filter((participant) => !participant.isLocal)
    .flatMap((participant) =>
      [...participant.audioTrackPublications.values()].flatMap((publication) =>
        publication.track && !publication.isMuted
          ? [
              <AudioTrack
                key={`${participant.sid}:${publication.trackSid}`}
                track={publication.track as RemoteTrack}
              />,
            ]
          : []
      )
    )
}

function AudioTrack({ track }: { track: RemoteTrack }) {
  const elementRef = useRef<HTMLAudioElement>(null)

  useEffect(() => {
    const element = elementRef.current
    if (!element) return
    track.attach(element)
    return () => {
      track.detach(element)
    }
  }, [track])

  return <audio ref={elementRef} autoPlay className="hidden" />
}

export function useCall() {
  const context = useContext(CallContext)
  if (!context) throw new Error("This page requires an open session.")
  return context
}
