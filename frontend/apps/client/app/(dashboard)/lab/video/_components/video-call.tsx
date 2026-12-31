"use client"

import {
  ArrowsOutIcon,
  MicrophoneIcon,
  MicrophoneSlashIcon,
  MonitorArrowUpIcon,
  PhoneDisconnectIcon,
  PhoneIcon,
  VideoCameraIcon,
  VideoCameraSlashIcon,
} from "@phosphor-icons/react"
import { Button } from "@workspace/ui/components/button"
import { Track, type Participant } from "livekit-client"
import { useEffect, useRef, useState } from "react"

import { useAuth } from "@/components/auth-provider"
import { UserAvatar } from "@/components/user-avatar"
import type { Booking } from "@/lib/session-api"
import { cn } from "@/lib/utils"
import { useLabBooking } from "../../_components/lab-booking-context"
import { useCall, type CallState } from "./call-provider"

function videoTrack(participant: Participant, source: Track.Source) {
  for (const publication of participant.videoTrackPublications.values()) {
    const track = publication.track
    if (
      publication.source === source &&
      track &&
      !publication.isMuted &&
      !track.isMuted
    ) {
      return track
    }
  }
  return null
}

function TrackMedia({
  track,
  label,
  className,
}: {
  track: Track
  label: string
  className?: string
}) {
  const elementRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const element = elementRef.current
    if (!element) return
    track.attach(element)
    return () => {
      track.detach(element)
    }
  }, [track])

  return (
    <video
      ref={elementRef}
      autoPlay
      playsInline
      muted
      aria-label={label}
      className={className}
    />
  )
}

type Member = { id: string; name: string; avatarUrl: string | null }

function describeParticipant(
  participant: Participant,
  booking: Booking,
  localUser: Member
): Member {
  if (participant.isLocal) return localUser
  if (participant.identity === booking.teacherId) {
    return {
      id: booking.teacherId,
      name: booking.teacherName,
      avatarUrl: booking.teacherAvatarUrl,
    }
  }
  if (participant.identity === booking.learnerId) {
    return {
      id: booking.learnerId,
      name: booking.learnerName,
      avatarUrl: booking.learnerAvatarUrl,
    }
  }
  return {
    id: participant.identity,
    name: participant.name || "Participant",
    avatarUrl: null,
  }
}

function useFullscreen(onError: (message: string) => void) {
  const ref = useRef<HTMLDivElement>(null)
  const toggle = async () => {
    if (!ref.current) return
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await ref.current.requestFullscreen()
    } catch {
      onError("Fullscreen is not available in this browser.")
    }
  }
  return { ref, toggle }
}

const CONNECTION_LABEL: Record<CallState, string> = {
  connected: "Connected",
  reconnecting: "Reconnecting",
  joining: "Connecting",
  idle: "Not connected",
}

export default function VideoCall() {
  const booking = useLabBooking()
  const { accessToken, currentUser } = useAuth()
  const {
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
  } = useCall()
  const localUser: Member = {
    id: currentUser?.id ?? "",
    name: currentUser?.displayName || currentUser?.username || "You",
    avatarUrl: currentUser?.avatarUrl ?? null,
  }
  const callFullscreen = useFullscreen(setCallError)

  const screens = participants.flatMap((participant): CallTile[] => {
    const track = videoTrack(participant, Track.Source.ScreenShare)
    return track
      ? [{ id: `${participant.identity}:screen`, participant, screen: track }]
      : []
  })
  const isSharing = screens.length > 0
  const tiles: CallTile[] = [
    ...screens,
    ...participants.map((participant) => ({
      id: participant.identity,
      participant,
      screen: null,
    })),
  ]

  // null follows the call: a shared screen takes focus, otherwise the grid shows.
  const [pickedId, setPickedId] = useState<string | null>(null)
  const picked = tiles.find((tile) => tile.id === pickedId)
  const focused =
    tiles.length > 1 && pickedId !== GRID_VIEW
      ? (picked ?? screens[0])
      : undefined

  useEffect(() => {
    setPickedId(null)
  }, [isSharing])

  const renderTile = (tile: CallTile, layout: TileLayout) => (
    <Tile
      key={tile.id}
      tile={tile}
      layout={layout}
      member={describeParticipant(tile.participant, booking, localUser)}
      isTeacher={tile.participant.identity === booking.teacherId}
      speaking={speaking.has(tile.participant.identity)}
      onPick={
        tiles.length > 1
          ? () => setPickedId(layout === "focus" ? GRID_VIEW : tile.id)
          : undefined
      }
    />
  )

  const isAlone =
    callState === "connected" &&
    !participants.some((participant) => !participant.isLocal)

  return (
    <section className="flex min-h-[calc(100dvh-7rem)] min-w-0 flex-col gap-4">
      <header className="flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card px-4 py-3 sm:px-5">
        <div className="min-w-0 flex-1">
          <p className="text-xs text-muted-foreground">Study session</p>
          <h1 className="mt-1 truncate text-lg font-semibold tracking-tight sm:text-xl">
            {booking.lessonTitle}
          </h1>
        </div>
        <span className="inline-flex shrink-0 items-center gap-2 text-sm font-medium">
          <span
            aria-hidden
            className={cn(
              "size-2 rounded-full",
              callState === "connected"
                ? "bg-swap-mint"
                : callState === "idle"
                  ? "bg-muted-foreground"
                  : "animate-pulse bg-amber-500"
            )}
          />
          {CONNECTION_LABEL[callState]}
        </span>
      </header>

      <div
        ref={callFullscreen.ref}
        className="group/call relative flex min-h-[400px] min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border bg-[#111214] text-white shadow-sm"
      >
        {callState === "idle" ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-10 text-center">
            <div className="flex size-16 items-center justify-center rounded-2xl bg-white/10 text-white/80">
              <PhoneIcon className="size-7" />
            </div>
            <div>
              <p className="text-lg font-semibold">
                {hasJoined ? "You left the call" : "Ready to join the call"}
              </p>
              <p className="mt-1 max-w-xs text-sm text-white/60">
                You join with your microphone on.
                {videoAllowed ? " Turn your camera on once you’re in." : ""}
              </p>
            </div>
            <Button
              className="rounded-xl"
              onClick={() => void joinCall()}
              disabled={!accessToken}
            >
              {hasJoined ? "Rejoin call" : "Join call"}
            </Button>
          </div>
        ) : (
          <>
            {focused ? (
              <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-2 p-2">
                {renderTile(focused, "focus")}
                <div className="flex shrink-0 overflow-x-auto group-[:fullscreen]/call:hidden">
                  <div className="mx-auto flex gap-2">
                    {tiles
                      .filter((tile) => tile.id !== focused.id)
                      .map((tile) => renderTile(tile, "strip"))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex min-h-0 min-w-0 flex-1 p-2">
                <div
                  className={cn(
                    "[container-type:size] flex min-w-0 flex-1 flex-wrap content-center items-center justify-center gap-2",
                    GRID_SHAPE[Math.min(tiles.length, 3)]
                  )}
                >
                  {tiles.map((tile) => renderTile(tile, "grid"))}
                </div>
              </div>
            )}
            {(callState !== "connected" || isAlone) && (
              <p className="px-4 pb-3 text-center text-sm text-white/60">
                {callState === "joining"
                  ? "Connecting to the call…"
                  : callState === "reconnecting"
                    ? "Reconnecting…"
                    : "Waiting for the other participant…"}
              </p>
            )}
            <Button
              variant="ghost"
              size="icon"
              aria-label="Toggle fullscreen"
              title="Toggle fullscreen"
              className="absolute top-4 right-4 z-20 bg-black/60 text-white hover:bg-black/80 hover:text-white"
              onClick={() => void callFullscreen.toggle()}
            >
              <ArrowsOutIcon />
            </Button>
          </>
        )}
      </div>

      {callError && (
        <p role="alert" className="text-sm wrap-anywhere text-destructive">
          {callError}
        </p>
      )}

      {callState !== "idle" && (
        <div className="flex items-center justify-center gap-2 rounded-2xl border bg-card px-3 py-3">
          {callState === "joining" ? (
            <Button variant="outline" size="sm" onClick={leaveCall}>
              Cancel
            </Button>
          ) : (
            <>
              <Button
                variant={micEnabled ? "outline" : "destructive"}
                size="icon"
                aria-label={
                  micEnabled ? "Mute microphone" : "Unmute microphone"
                }
                aria-pressed={!micEnabled}
                title={micEnabled ? "Mute microphone" : "Unmute microphone"}
                onClick={() => void toggleMicrophone()}
                disabled={callState !== "connected"}
              >
                {micEnabled ? <MicrophoneIcon /> : <MicrophoneSlashIcon />}
              </Button>
              {videoAllowed && (
                <Button
                  variant={cameraEnabled ? "secondary" : "outline"}
                  size="icon"
                  aria-label={
                    cameraEnabled ? "Turn off camera" : "Turn on camera"
                  }
                  aria-pressed={cameraEnabled}
                  title={cameraEnabled ? "Turn off camera" : "Turn on camera"}
                  onClick={() => void toggleCamera()}
                  disabled={callState !== "connected"}
                >
                  {cameraEnabled ? (
                    <VideoCameraIcon />
                  ) : (
                    <VideoCameraSlashIcon />
                  )}
                </Button>
              )}
              <Button
                variant={screenShareEnabled ? "secondary" : "outline"}
                size="sm"
                className="h-8 rounded-lg px-2.5 sm:px-3"
                aria-label={
                  screenShareEnabled ? "Stop sharing screen" : "Share screen"
                }
                aria-pressed={screenShareEnabled}
                onClick={() => void toggleScreenShare()}
                disabled={callState !== "connected"}
              >
                <MonitorArrowUpIcon />
                <span className="hidden sm:inline">
                  {screenShareEnabled ? "Stop sharing" : "Share screen"}
                </span>
              </Button>
              <Button
                variant="destructive"
                size="icon"
                aria-label="Leave call"
                title="Leave call"
                onClick={leaveCall}
              >
                <PhoneDisconnectIcon />
              </Button>
            </>
          )}
        </div>
      )}
    </section>
  )
}

type CallTile = {
  id: string
  participant: Participant
  screen: Track | null
}

type TileLayout = "grid" | "focus" | "strip"

const GRID_VIEW = "grid"

// Rows and columns by tile count, so that every tile fits without scrolling.
const GRID_SHAPE: Record<number, string> = {
  1: "[--cols:1] [--rows:1]",
  2: "[--cols:1] [--rows:2] md:[--cols:2] md:[--rows:1]",
  3: "[--cols:2] [--rows:2]",
}

const TILE_SIZE: Record<TileLayout, string> = {
  // The widest 16:9 box that fits one cell, minus the 0.5rem gaps.
  grid: "aspect-video w-[min(calc((100cqw-(var(--cols)-1)*0.5rem)/var(--cols)),calc((100cqh-(var(--rows)-1)*0.5rem)/var(--rows)*16/9))]",
  focus: "min-h-0 w-full flex-1",
  strip: "aspect-video w-36 shrink-0 sm:w-48",
}

const AVATAR_SIZE: Record<TileLayout, string> = {
  grid: "size-16 sm:size-24",
  focus: "size-24 sm:size-32",
  strip: "size-12 sm:size-14",
}

function Tile({
  tile: { participant, screen },
  layout,
  member,
  isTeacher,
  speaking,
  onPick,
}: {
  tile: CallTile
  layout: TileLayout
  member: Member
  isTeacher: boolean
  speaking: boolean
  onPick?: () => void
}) {
  const { isLocal } = participant
  const video = screen ?? videoTrack(participant, Track.Source.Camera)
  const owner = isLocal ? "Your" : `${member.name}'s`
  const name = screen
    ? `${owner} screen`
    : `${member.name}${isLocal ? " (you)" : ""}`
  const pickLabel = layout === "focus" ? "Back to grid" : `Focus ${name}`

  return (
    <div
      className={cn(
        "relative flex items-center justify-center overflow-hidden rounded-lg",
        TILE_SIZE[layout],
        video ? "bg-black" : isTeacher ? "bg-[#4f4a94]" : "bg-[#2c6e63]"
      )}
    >
      {video ? (
        <TrackMedia
          track={video}
          label={screen ? name : `${owner} camera`}
          className={cn(
            "absolute inset-0 size-full",
            screen || layout === "focus" ? "object-contain" : "object-cover",
            !screen && isLocal && "-scale-x-100"
          )}
        />
      ) : (
        <UserAvatar
          userId={member.id}
          avatarUrl={member.avatarUrl}
          className={AVATAR_SIZE[layout]}
        />
      )}

      {screen && (
        <span className="absolute top-2 left-2 rounded bg-[#da373c] px-1.5 py-0.5 text-[0.6875rem] font-bold">
          LIVE
        </span>
      )}
      <div className="absolute inset-x-2 bottom-2 flex items-center justify-between gap-2">
        <span
          className="min-w-0 truncate rounded-md bg-black/60 px-2 py-1 text-xs font-medium"
          title={name}
        >
          {name}
        </span>
        {!screen && !participant.isMicrophoneEnabled && (
          <span className="grid size-6 shrink-0 place-items-center rounded-full bg-black/60">
            <MicrophoneSlashIcon aria-label="Muted" className="size-3.5" />
          </span>
        )}
      </div>

      {!screen && speaking && (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-lg ring-3 ring-[#23a55a] ring-inset"
        />
      )}
      {onPick && (
        <button
          type="button"
          aria-label={pickLabel}
          title={pickLabel}
          onClick={onPick}
          className="absolute inset-0 z-10 cursor-pointer rounded-lg transition-colors outline-none hover:bg-white/5 focus-visible:ring-3 focus-visible:ring-white/70 focus-visible:ring-inset"
        />
      )}
    </div>
  )
}
