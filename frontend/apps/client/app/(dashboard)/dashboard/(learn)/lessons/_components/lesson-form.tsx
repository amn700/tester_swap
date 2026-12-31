"use client"

import { useCallback, useEffect, useId, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { Controller, useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import {
  CaretLeftIcon,
  CaretRightIcon,
  CheckIcon,
  MagnifyingGlassIcon,
  VideoCameraIcon,
} from "@phosphor-icons/react"
import { Button } from "@workspace/ui/components/button"
import { Card } from "@workspace/ui/components/card"
import { toast } from "@workspace/ui/components/sonner"
import { useAuth } from "@/components/auth-provider"
import { draftKey } from "@/lib/lesson-draft"
import { ApiError } from "@/lib/api-client"
import {
  createLesson,
  publishLesson,
  updateLesson,
  type Lesson,
  type LessonWriteBody,
} from "@/lib/lesson-api"
import { formatCategory } from "@/lib/lesson-categories"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import { cn } from "@workspace/ui/lib/utils"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"

import {
  Stepper,
  StepperContent,
  StepperIndicator,
  StepperItem,
  StepperNav,
  StepperPanel,
  StepperSeparator,
  StepperTitle,
  StepperTrigger,
} from "@workspace/ui/components/reui/stepper"

import { useTutorial } from "../../../../_shared/components/tutorial-provider"
import {
  AvailabilityDialog,
  LessonAvailability,
  useFreeSlots,
} from "./lesson-availability"
import { LessonPreview, LessonReview, SectionHeader } from "./lesson-sidebar"
import {
  DESCRIPTION_MAX,
  LESSON_CATEGORIES,
  LESSON_STEPS,
  TITLE_MAX,
  REVIEW_STEP,
  lessonSchema,
  localDraftSchema,
  type LessonFormInput,
  type LessonFormValues,
} from "./lesson-schema"

const AUTOSAVE_DELAY = 800

const EMPTY_LESSON: Partial<LessonFormInput> = {
  title: "",
  description: "",
  videoCall: true,
}

type SaveState = "idle" | "saving" | "saved" | "failed"

function toFormValues(lesson: Lesson): LessonFormInput {
  return {
    title: lesson.title,
    category: lesson.category as LessonFormInput["category"],
    description: lesson.description,
    videoCall: lesson.videoCall,
  }
}

function contentKey(content: LessonWriteBody) {
  const { title, category, description, videoCall } = content
  return JSON.stringify([
    title.trim(),
    category ?? null,
    description.trim(),
    videoCall,
  ])
}

const SIGNED_OUT = "local"

function readLocalDraft(owner: string) {
  const saved = window.localStorage.getItem(draftKey(owner))
  if (!saved) return null
  const draft = localDraftSchema.safeParse(JSON.parse(saved))
  return draft.success ? draft.data : null
}

function isStepValid(step: number, values: LessonFormInput) {
  const fields = LESSON_STEPS[step - 1]?.fields ?? []
  return fields.every(
    (field) => lessonSchema.shape[field].safeParse(values[field]).success
  )
}

function Required() {
  return (
    <span aria-hidden className="text-muted-foreground">
      *
    </span>
  )
}

export function LessonForm({ lesson }: { lesson?: Lesson }) {
  const router = useRouter()
  const { accessToken, currentUser, isLoading: isAuthLoading } = useAuth()
  const { finish: finishTutorial } = useTutorial()
  const ids = {
    title: useId(),
    category: useId(),
    description: useId(),
  }
  const [savedLesson, setSavedLesson] = useState(lesson ?? null)
  const [saveState, setSaveState] = useState<SaveState>("idle")
  const [isOnDevice, setIsOnDevice] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const [isSavingNow, setIsSavingNow] = useState(false)
  const [calendarOpen, setCalendarOpen] = useState(false)
  const freeSlots = useFreeSlots()
  const [step, setStep] = useState(1)
  const [furthestStep, setFurthestStep] = useState(lesson ? REVIEW_STEP : 1)
  const [localOwner, setLocalOwner] = useState<string | null>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const focusPanel = useRef(false)
  const lessonId = useRef(lesson?.id ?? null)
  const saveQueue = useRef<Promise<unknown>>(Promise.resolve())
  const pendingAutosave = useRef<{
    timer: ReturnType<typeof setTimeout>
    run: () => void
  } | null>(null)
  const isMounted = useRef(true)

  const form = useForm<LessonFormInput, unknown, LessonFormValues>({
    resolver: zodResolver(lessonSchema),
    defaultValues: lesson ? toFormValues(lesson) : EMPTY_LESSON,
    mode: "onTouched",
  })
  const {
    control,
    register,
    handleSubmit,
    getValues,
    reset,
    trigger,
    formState: { errors, isSubmitting },
  } = form

  const values = useWatch({ control }) as LessonFormInput
  const currentKey = contentKey(values)
  const isBlank = currentKey === contentKey(EMPTY_LESSON as LessonFormInput)
  const isLive = savedLesson !== null && savedLesson.status !== "DRAFT"
  const isSaved =
    savedLesson !== null &&
    currentKey === contentKey(savedLesson as LessonWriteBody)
  const isComplete = lessonSchema.safeParse(values).success

  useEffect(() => {
    if (lesson || localOwner || isAuthLoading) return
    if (accessToken && !currentUser) return

    const owner = currentUser?.id ?? SIGNED_OUT
    try {
      const draft = readLocalDraft(owner) ?? readLocalDraft(SIGNED_OUT)
      if (
        draft &&
        contentKey(getValues()) === contentKey(EMPTY_LESSON as LessonFormInput)
      ) {
        reset(draft as LessonFormInput)
      }
      if (owner !== SIGNED_OUT) {
        window.localStorage.removeItem(draftKey(SIGNED_OUT))
      }
    } catch {
      setActionError("The draft saved on this device could not be read.")
    }
    setLocalOwner(owner)
  }, [
    accessToken,
    currentUser,
    getValues,
    isAuthLoading,
    lesson,
    localOwner,
    reset,
  ])

  const keepOnDevice = !savedLesson && !isBlank
  useEffect(() => {
    if (!localOwner) return
    try {
      if (keepOnDevice) {
        window.localStorage.setItem(
          draftKey(localOwner),
          JSON.stringify(getValues())
        )
      } else {
        window.localStorage.removeItem(draftKey(localOwner))
      }
      setIsOnDevice(keepOnDevice)
    } catch {
      setIsOnDevice(false)
    }
  }, [currentKey, getValues, keepOnDevice, localOwner])

  useEffect(() => {
    if (focusPanel.current) {
      focusPanel.current = false
      panelRef.current?.focus()
    }
  }, [step])

  function showStep(next: number) {
    if (next === step) {
      return
    }
    focusPanel.current = true
    setStep(next)
    setFurthestStep((furthest) => Math.max(furthest, next))
  }

  async function goToStep(target: number) {
    for (let current = step; current < target; current++) {
      const fields = LESSON_STEPS[current - 1]?.fields ?? []
      if (!(await trigger(fields, { shouldFocus: true }))) {
        showStep(current)
        return
      }
    }
    showStep(target)
  }

  const saveOnServer = useCallback(
    (body: LessonWriteBody): Promise<Lesson> => {
      const save = async () => {
        if (!accessToken) {
          throw new Error(
            "Your session expired. Sign in again to save this lesson."
          )
        }
        setSaveState("saving")
        setActionError(null)
        try {
          const id = lessonId.current
          const next = id
            ? await updateLesson(id, body, accessToken)
            : await createLesson(body, accessToken)
          lessonId.current = next.id
          if (localOwner) {
            window.localStorage.removeItem(draftKey(localOwner))
          }
          setSavedLesson(next)
          setSaveState("saved")
          if (!id && isMounted.current) {
            window.history.replaceState(
              null,
              "",
              `/dashboard/lessons/${encodeURIComponent(next.id)}/edit`
            )
          }
          return next
        } catch (error) {
          if (error instanceof ApiError && error.code === "LESSON_NOT_FOUND") {
            lessonId.current = null
            setSavedLesson(null)
          }
          setSaveState("failed")
          throw error
        }
      }

      const result = saveQueue.current.then(save, save)
      saveQueue.current = result.catch(() => undefined)
      return result
    },
    [accessToken, localOwner]
  )

  const cancelAutosave = useCallback(() => {
    if (pendingAutosave.current) {
      clearTimeout(pendingAutosave.current.timer)
      pendingAutosave.current = null
    }
  }, [])

  useEffect(() => {
    isMounted.current = true
    return () => {
      isMounted.current = false
      const pending = pendingAutosave.current
      if (pending) {
        clearTimeout(pending.timer)
        pending.run()
      }
    }
  }, [])

  useEffect(() => {
    if (isLive || isSaved || isSavingNow || !accessToken) return
    const draft = lessonSchema.safeParse(getValues())
    if (!draft.success) return

    const run = () => {
      pendingAutosave.current = null
      saveOnServer(draft.data).catch((error: unknown) =>
        setActionError(describeLessonError(error))
      )
    }
    pendingAutosave.current = { timer: setTimeout(run, AUTOSAVE_DELAY), run }
    return cancelAutosave
  }, [
    accessToken,
    cancelAutosave,
    currentKey,
    getValues,
    isLive,
    isSaved,
    isSavingNow,
    saveOnServer,
  ])

  const wouldLoseEdits = savedLesson !== null && !isSaved
  useEffect(() => {
    if (!wouldLoseEdits) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [wouldLoseEdits])

  const wouldLoseOnLeave =
    wouldLoseEdits && (isLive || !isComplete || !accessToken)
  useEffect(() => {
    if (!wouldLoseOnLeave) return
    const guard = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return
      }
      const link =
        event.target instanceof Element ? event.target.closest("a[href]") : null
      if (
        !(link instanceof HTMLAnchorElement) ||
        link.target === "_blank" ||
        link.origin !== window.location.origin ||
        link.pathname === window.location.pathname
      ) {
        return
      }
      if (
        !window.confirm(
          isLive
            ? "Your changes to this lesson aren’t saved. Leave without saving?"
            : "Your last changes can’t be saved until the title, category and description are complete. Leave anyway?"
        )
      ) {
        event.preventDefault()
        event.stopPropagation()
      }
    }
    document.addEventListener("click", guard, true)
    return () => document.removeEventListener("click", guard, true)
  }, [isLive, wouldLoseOnLeave])

  function showFirstInvalidStep(invalid: object) {
    const index = LESSON_STEPS.findIndex(({ fields }) =>
      fields.some((field) => field in invalid)
    )
    if (index >= 0) showStep(index + 1)
  }

  async function saveNow(data: LessonFormValues) {
    setIsSavingNow(true)
    cancelAutosave()
    try {
      return await saveOnServer(data)
    } catch (error) {
      const message = describeLessonError(error)
      setActionError(message)
      toast.error(message)
      return null
    } finally {
      setIsSavingNow(false)
    }
  }

  async function onPublish(data: LessonFormValues) {
    const saved = await saveNow(data)
    if (!saved || !accessToken) return
    try {
      await publishLesson(saved.id, accessToken)
      finishTutorial("create-lesson")
      toast.success("Your lesson is live in Discover.")
      router.push("/dashboard/lessons")
    } catch (error) {
      const message = describeLessonError(error)
      setActionError(message)
      toast.error(message)
    }
  }

  const onSave = () =>
    handleSubmit(async (data) => {
      const saved = await saveNow(data)
      if (!saved) return
      toast.success(isLive ? "Changes saved." : "Draft saved.")
      router.push("/dashboard/lessons")
    }, showFirstInvalidStep)()

  async function onSaveChanges(data: LessonFormValues) {
    const saved = await saveNow(data)
    if (!saved) return
    toast.success("Changes saved. Learners now see the new version.")
    router.push("/dashboard/lessons")
  }

  const isActive = savedLesson?.status === "ACTIVE"

  function onFormSubmit(event: React.FormEvent<HTMLFormElement>) {
    if (step < REVIEW_STEP) {
      event.preventDefault()
      void goToStep(step + 1)
      return
    }
    void handleSubmit(async (data) => {
      if (isActive) await onSaveChanges(data)
      else await onPublish(data)
    }, showFirstInvalidStep)(event)
  }

  const openCalendar = () => setCalendarOpen(true)
  const isBusy = isSubmitting || isSavingNow
  const descriptionLength = values.description?.length ?? 0
  const status = describeSaveState()

  function describeSaveState() {
    if (saveState === "saving") {
      return isLive ? "Saving changes…" : "Saving draft…"
    }
    if (isLive) {
      if (!isSaved) return "You have unsaved changes."
      return saveState === "saved" ? "Changes saved." : null
    }
    if (isSaved) return "Draft saved to My lessons."
    if (!savedLesson && isBlank) return null

    const place = savedLesson
      ? "Your last changes aren’t saved."
      : isOnDevice
        ? "Saved on this device only."
        : "Not saved yet."
    if (!isComplete) {
      return `${place} Complete the title, category and description to save ${savedLesson ? "them" : "it to My lessons"}.`
    }
    if (isAuthLoading || !accessToken) return place
    return saveState === "failed" ? place : "Saving draft…"
  }

  return (
    <>
      <form noValidate onSubmit={onFormSubmit}>
        <Stepper
          value={step}
          onValueChange={(next) => void goToStep(next)}
          indicators={{ completed: <CheckIcon weight="bold" /> }}
          className="flex flex-col gap-6"
        >
          <p className="sr-only" aria-live="polite">
            Step {step} of {LESSON_STEPS.length}:{" "}
            {LESSON_STEPS[step - 1]?.title}
          </p>
          <StepperNav aria-label="Lesson steps">
            {LESSON_STEPS.map(({ title, fields }, index) => {
              const number = index + 1
              return (
                <StepperItem
                  key={title}
                  step={number}
                  completed={
                    number !== step &&
                    number < REVIEW_STEP &&
                    number <= furthestStep &&
                    isStepValid(number, values) &&
                    !fields.some((field) => errors[field])
                  }
                >
                  <StepperTrigger disabled={isBusy}>
                    <StepperIndicator>{number}</StepperIndicator>
                    <StepperTitle className="sr-only sm:not-sr-only">
                      {title}
                    </StepperTitle>
                  </StepperTrigger>
                  {number < LESSON_STEPS.length && (
                    <StepperSeparator
                      className={cn(
                        "mx-3 transition-colors",
                        number < step && "bg-primary"
                      )}
                    />
                  )}
                </StepperItem>
              )
            })}
          </StepperNav>

          <div className="flex flex-col gap-6 lg:grid lg:grid-cols-5 lg:items-start">
            <div className="col-span-3 flex flex-col gap-6">
              <div
                ref={panelRef}
                tabIndex={-1}
                className="scroll-mt-24 outline-none"
              >
                <StepperPanel>
                  <StepperContent value={1}>
                    <Card className="gap-6 px-(--card-spacing)">
                      <SectionHeader
                        title="Lesson basics"
                        description="What you will teach and who it is for."
                      />

                      <Field
                        data-tutorial="lesson-title"
                        data-invalid={!!errors.title}
                        className="gap-1.5"
                      >
                        <FieldLabel htmlFor={ids.title}>
                          Lesson title <Required />
                        </FieldLabel>
                        <Input
                          id={ids.title}
                          placeholder="e.g. Intro to TypeScript"
                          autoComplete="off"
                          maxLength={TITLE_MAX}
                          aria-invalid={!!errors.title}
                          aria-required
                          className="h-10"
                          {...register("title")}
                        />
                        <FieldDescription>
                          Keep it short. Learners search for this.
                        </FieldDescription>
                        <FieldError errors={[errors.title]} />
                      </Field>

                      <Field
                        data-tutorial="lesson-category"
                        data-invalid={!!errors.category}
                        className="gap-1.5"
                      >
                        <FieldLabel htmlFor={ids.category}>
                          Category <Required />
                        </FieldLabel>
                        <Controller
                          control={control}
                          name="category"
                          render={({ field }) => (
                            <Select
                              name={field.name}
                              value={field.value ?? null}
                              onValueChange={(value) =>
                                field.onChange(value ?? undefined)
                              }
                              onOpenChange={(open) => !open && field.onBlur()}
                            >
                              <SelectTrigger
                                id={ids.category}
                                ref={field.ref}
                                aria-invalid={!!errors.category}
                                className="h-10 w-full data-[size=default]:h-10"
                              >
                                <SelectValue placeholder="Pick a category">
                                  {(category: string | null) =>
                                    category
                                      ? formatCategory(category)
                                      : "Pick a category"
                                  }
                                </SelectValue>
                              </SelectTrigger>
                              <SelectContent>
                                {LESSON_CATEGORIES.map((category) => (
                                  <SelectItem key={category} value={category}>
                                    {formatCategory(category)}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          )}
                        />
                        <FieldDescription>
                          Learners can filter Discover by category.
                        </FieldDescription>
                        <FieldError errors={[errors.category]} />
                      </Field>

                      <Field
                        data-tutorial="lesson-description"
                        data-invalid={!!errors.description}
                        className="gap-1.5"
                      >
                        <FieldLabel htmlFor={ids.description}>
                          Short description <Required />
                        </FieldLabel>
                        <textarea
                          id={ids.description}
                          rows={3}
                          maxLength={DESCRIPTION_MAX}
                          placeholder="e.g. Types, interfaces and generics, building a small typed utility library."
                          aria-invalid={!!errors.description}
                          aria-required
                          aria-describedby={`${ids.description}-count`}
                          className="min-h-24 w-full resize-y rounded-md border border-input bg-input/30 px-2.5 py-2 text-base shadow-xs transition-[color,box-shadow] outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive/50 aria-invalid:ring-3 aria-invalid:ring-destructive/40 md:text-sm"
                          {...register("description")}
                        />
                        <FieldDescription id={`${ids.description}-count`}>
                          <span className="font-heading">
                            {descriptionLength} / {DESCRIPTION_MAX}
                          </span>
                          . Shown on your card in Discover.
                        </FieldDescription>
                        <FieldError errors={[errors.description]} />
                      </Field>
                    </Card>
                  </StepperContent>

                  <StepperContent value={2}>
                    <Card className="gap-6 px-(--card-spacing)">
                      <SectionHeader
                        title="When and how you teach"
                        description="Choose whether sessions include a video call and screen sharing. Your time slots come from your calendar."
                      />

                      <FieldSet data-tutorial="lesson-room" className="gap-1.5">
                        <FieldLegend variant="label" className="mb-1">
                          Session room
                        </FieldLegend>
                        <label className="group flex cursor-pointer items-center gap-3 rounded-lg border border-border p-4 transition-colors hover:bg-muted/50 has-checked:border-primary has-checked:bg-primary/10 has-focus-visible:ring-3 has-focus-visible:ring-ring/50">
                          <input
                            type="checkbox"
                            className="sr-only"
                            {...register("videoCall")}
                          />
                          <span className="flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground group-has-checked:bg-primary group-has-checked:text-primary-foreground">
                            <VideoCameraIcon className="size-4" />
                          </span>
                          <span className="flex flex-col">
                            <span className="text-sm font-medium">
                              Video call and screen sharing
                            </span>
                            <span className="text-sm text-muted-foreground">
                              Talk face to face and share your screen
                            </span>
                          </span>
                          <CheckIcon
                            weight="bold"
                            className="ml-auto hidden size-4 text-primary group-has-checked:block"
                          />
                        </label>
                        <FieldDescription>
                          Chat and canvas are available in every session.
                        </FieldDescription>
                      </FieldSet>

                      <LessonAvailability onEdit={openCalendar} />
                    </Card>
                  </StepperContent>

                  <StepperContent
                    value={REVIEW_STEP}
                    className="flex flex-col gap-6"
                  >
                    <Card className="gap-6 px-(--card-spacing)">
                      <SectionHeader
                        title="Review your lesson"
                        description={
                          isActive
                            ? "Learners see these details in Discover."
                            : "Check everything before learners can see it."
                        }
                      />
                      <LessonReview
                        values={values}
                        freeSlots={freeSlots}
                        onEdit={showStep}
                        onEditAvailability={openCalendar}
                      />
                    </Card>
                    {!isActive && <AfterYouPublish />}
                  </StepperContent>
                </StepperPanel>
              </div>

              <div
                className="flex flex-wrap items-center gap-2"
                onMouseDown={(event) => event.preventDefault()}
              >
                {step > 1 && (
                  <Button
                    type="button"
                    variant="outline"
                    className="h-10 bg-transparent px-4"
                    onClick={() => showStep(step - 1)}
                    disabled={isBusy}
                  >
                    <CaretLeftIcon />
                    Back
                  </Button>
                )}
                {!(isActive && step === REVIEW_STEP) && (
                  <Button
                    type="button"
                    variant="ghost"
                    className="ml-auto h-10 px-4"
                    onClick={() => void onSave()}
                    disabled={isBusy || isSaved}
                  >
                    {isLive ? "Save changes" : "Save draft"}
                  </Button>
                )}
                <Button
                  type="submit"
                  data-tutorial={
                    step < REVIEW_STEP
                      ? `lesson-continue-${step}`
                      : "lesson-publish"
                  }
                  className={cn(
                    "h-10 px-4",
                    isActive && step === REVIEW_STEP && "ml-auto"
                  )}
                  disabled={
                    isBusy || (isActive && step === REVIEW_STEP && isSaved)
                  }
                  onClick={(event) => {
                    if (event.detail > 1) {
                      event.preventDefault()
                    }
                  }}
                >
                  {step < REVIEW_STEP ? (
                    <>
                      Continue
                      <CaretRightIcon />
                    </>
                  ) : isActive ? (
                    isBusy ? (
                      "Saving…"
                    ) : (
                      "Save changes"
                    )
                  ) : isSubmitting ? (
                    "Publishing…"
                  ) : isLive ? (
                    "Save and publish"
                  ) : (
                    "Publish lesson"
                  )}
                </Button>
              </div>
              {status && (
                <p role="status" className="text-sm text-muted-foreground">
                  {status}
                </p>
              )}
              {actionError && (
                <p role="alert" className="text-sm text-destructive">
                  {actionError}
                </p>
              )}
            </div>

            <aside className="lg:sticky lg:top-4 lg:col-span-2">
              <LessonPreview
                values={values}
                teacher={currentUser}
                nextSlot={freeSlots?.[0]}
              />
            </aside>
          </div>
        </Stepper>
      </form>
      <AvailabilityDialog open={calendarOpen} onOpenChange={setCalendarOpen} />
    </>
  )
}

function describeLessonError(error: unknown) {
  if (error instanceof ApiError) {
    const knownMessages: Record<string, string> = {
      UNAUTHENTICATED:
        "Your session expired. Sign in again to save this lesson.",
      LESSON_TITLE_LENGTH: "Lesson titles must be between 3 and 60 characters.",
      LESSON_CATEGORY_REQUIRED: "Choose a lesson category.",
      LESSON_DESCRIPTION_LENGTH:
        "Lesson descriptions must be between 20 and 160 characters.",
      LESSON_ALREADY_ACTIVE: "This lesson is already published.",
      LESSON_NOT_FOUND:
        "This lesson was deleted. Saving again creates a new draft.",
    }
    return (
      knownMessages[error.code] ??
      `The lesson request failed (${error.code}). Try again.`
    )
  }
  if (error instanceof TypeError) {
    return "Could not reach the server. Check your connection and try again."
  }
  if (error instanceof Error) {
    return error.message
  }
  return "Could not save this lesson. Try again."
}

function AfterYouPublish() {
  return (
    <Card className="gap-6 px-(--card-spacing)">
      <SectionHeader
        title="After you publish"
        description="What to expect once your lesson is live."
      />
      <div className="flex gap-3">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted">
          <MagnifyingGlassIcon className="size-4" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-sm font-medium">Learners can find it</span>
          <span className="text-sm text-muted-foreground">
            Your lesson appears in Discover, and people can book your open
            calendar slots.
          </span>
        </div>
      </div>
    </Card>
  )
}
