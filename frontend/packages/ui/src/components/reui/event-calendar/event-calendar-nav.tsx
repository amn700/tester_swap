"use client"

import { useState, type ReactNode } from "react"
import {
  useEventCalendarNavigation,
  useEventCalendarSelector,
  useEventCalendarSettings,
  useEventCalendarView,
  useEventCalendarViewConfig,
} from "@workspace/ui/components/reui/event-calendar/event-calendar"
import { toZoned } from "@workspace/ui/components/reui/event-calendar/event-calendar-lib"
import type { CalendarView } from "@workspace/ui/components/reui/event-calendar/event-calendar-types"
import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import { format } from "date-fns"

import { cn } from "cn"
import { Button } from "@workspace/ui/components/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@workspace/ui/components/tooltip"
import {
  CaretLeftIcon,
  CaretRightIcon,
  CaretDownIcon,
} from "@phosphor-icons/react"

function useNavButtonProps(): {
  variant: "ghost" | "outline" | "secondary" | "default"
  size: "sm" | "default"
  iconSize: "icon-sm" | "icon"
  className: string | undefined
} {
  const viewConfig = useEventCalendarViewConfig()
  return {
    variant: viewConfig.navButtonVariant,
    size: viewConfig.navButtonSize,
    iconSize: viewConfig.navButtonSize === "sm" ? "icon-sm" : "icon",
    className: viewConfig.classNames?.navButton,
  }
}

function useNavTooltipConfig(): {
  disabled: boolean
  side: "top" | "bottom" | "left" | "right"
  delay: number
  closeDelay: number
  timeout: number
  className: string | undefined
} {
  const viewConfig = useEventCalendarViewConfig()
  const config =
    viewConfig.navTooltips === false ? undefined : viewConfig.navTooltips
  return {
    disabled: viewConfig.navTooltips === false,
    side: config?.side ?? "top",
    delay: config?.delay ?? 600,
    closeDelay: config?.closeDelay ?? 0,
    timeout: config?.timeout ?? 300,
    className: viewConfig.classNames?.navTooltip,
  }
}

type NavButtonProps = Omit<useRender.ComponentProps<"button">, "children"> & {
  children?: ReactNode
  tooltip?: ReactNode | null
}

function NavTooltip({
  content,
  children,
}: {
  content: ReactNode | null
  children: React.ReactElement
}) {
  const tooltips = useNavTooltipConfig()
  if (tooltips.disabled || content === null || content === undefined)
    return children
  return (
    <Tooltip>
      <TooltipTrigger render={children} />
      <TooltipContent side={tooltips.side} className={tooltips.className}>
        {content}
      </TooltipContent>
    </Tooltip>
  )
}

function EventCalendarNavToday({
  className,
  render,
  children,
  tooltip,
  ...props
}: NavButtonProps) {
  const { today, isToday } = useEventCalendarNavigation()
  const settings = useEventCalendarSettings()
  const nav = useNavButtonProps()
  const defaultTooltip = useEventCalendarSelector(() =>
    format(
      toZoned(new Date(), settings.timeZone),
      settings.i18n.formats.dayTitle,
      { locale: settings.locale }
    )
  )
  return (
    <NavTooltip content={tooltip === undefined ? defaultTooltip : tooltip}>
      <Button
        variant={nav.variant}
        size={nav.size}
        data-slot="event-calendar-nav-today"
        data-active={isToday || undefined}
        className={cn(nav.className, className)}
        onClick={today}
        render={render}
        {...props}
      >
        {children ?? settings.i18n.labels.today}
      </Button>
    </NavTooltip>
  )
}

function EventCalendarNavPrev({
  className,
  render,
  children,
  tooltip,
  ...props
}: NavButtonProps) {
  const { prev } = useEventCalendarNavigation()
  const settings = useEventCalendarSettings()
  const nav = useNavButtonProps()
  return (
    <NavTooltip
      content={tooltip === undefined ? settings.i18n.labels.previous : tooltip}
    >
      <Button
        variant={nav.variant}
        size={nav.iconSize}
        data-slot="event-calendar-nav-prev"
        aria-label={settings.i18n.labels.previous}
        className={cn(nav.className, className)}
        onClick={prev}
        render={render}
        {...props}
      >
        {children ?? <CaretLeftIcon className="size-4" aria-hidden="true" />}
      </Button>
    </NavTooltip>
  )
}

function EventCalendarNavNext({
  className,
  render,
  children,
  tooltip,
  ...props
}: NavButtonProps) {
  const { next } = useEventCalendarNavigation()
  const settings = useEventCalendarSettings()
  const nav = useNavButtonProps()
  return (
    <NavTooltip
      content={tooltip === undefined ? settings.i18n.labels.next : tooltip}
    >
      <Button
        variant={nav.variant}
        size={nav.iconSize}
        data-slot="event-calendar-nav-next"
        aria-label={settings.i18n.labels.next}
        className={cn(nav.className, className)}
        onClick={next}
        render={render}
        {...props}
      >
        {children ?? <CaretRightIcon className="size-4" aria-hidden="true" />}
      </Button>
    </NavTooltip>
  )
}

interface EventCalendarTitleProps extends useRender.ComponentProps<"div"> {
  format?: (ctx: { title: string }) => ReactNode
}

function EventCalendarTitle({
  className,
  render,
  format: formatTitle,
  ...props
}: EventCalendarTitleProps) {
  const { title } = useEventCalendarNavigation()
  const viewConfig = useEventCalendarViewConfig()
  const defaultProps = {
    "data-slot": "event-calendar-title",
    "aria-live": "polite" as const,
    className: cn(
      "min-w-0 truncate text-sm font-semibold",
      viewConfig.classNames?.title,
      className
    ),
    children: formatTitle?.({ title }) ?? title,
  }
  return useRender({
    defaultTagName: "div",
    render,
    props: mergeProps<"div">(defaultProps, props),
  })
}

interface EventCalendarViewSwitcherProps extends Omit<
  useRender.ComponentProps<"button">,
  "children"
> {
  children?: ReactNode
  tooltip?: ReactNode | null
}

function EventCalendarViewSwitcher({
  className,
  render,
  children,
  tooltip,
  ...props
}: EventCalendarViewSwitcherProps) {
  const { view, dayCount, availableViews, setView } = useEventCalendarView()
  const settings = useEventCalendarSettings()
  const viewConfig = useEventCalendarViewConfig()
  const nav = useNavButtonProps()
  const tooltips = useNavTooltipConfig()
  const labels = settings.i18n.labels
  const [open, setOpen] = useState(false)
  const [tipOpen, setTipOpen] = useState(false)

  const selectView = (v: CalendarView, opts?: { dayCount?: number }) => {
    setOpen(false)
    setView(v, opts)
  }

  const viewLabel = (v: CalendarView) =>
    v === "days"
      ? settings.i18n.viewNames.days(dayCount)
      : settings.i18n.viewNames[v]

  return (
    <DropdownMenu
      open={open}
      onOpenChange={(next: boolean) => {
        setOpen(next)
        if (next) setTipOpen(false)
      }}
    >
      <Tooltip
        open={tipOpen && !open}
        onOpenChange={(next: boolean, details: { reason?: string }) => {
          if (next && details?.reason !== "trigger-hover") return
          setTipOpen(next)
        }}
      >
        <DropdownMenuTrigger
          render={
            <TooltipTrigger
              render={
                <Button
                  variant={nav.variant}
                  size={nav.size}
                  data-slot="event-calendar-view-switcher"
                  aria-label={labels.selectView}
                  className={cn("gap-1", nav.className, className)}
                  render={render}
                />
              }
            />
          }
          {...props}
        >
          {children ?? (
            <>
              {viewLabel(view)}
              <CaretDownIcon className="size-4 opacity-60" aria-hidden="true" />
            </>
          )}
        </DropdownMenuTrigger>
        {tipOpen && !open && tooltip !== null && !tooltips.disabled && (
          <TooltipContent side={tooltips.side} className={tooltips.className}>
            {tooltip ?? labels.selectView}
          </TooltipContent>
        )}
      </Tooltip>
      <DropdownMenuContent
        align="start"
        className={cn("min-w-44", viewConfig.classNames?.viewSwitcherContent)}
      >
        <DropdownMenuGroup>
          <DropdownMenuLabel
            className={cn(
              "font-normal text-muted-foreground",
              viewConfig.classNames?.viewSwitcherLabel
            )}
          >
            {settings.i18n.labels.selectView}
          </DropdownMenuLabel>
          {availableViews.map((v) =>
            v === "days" ? (
              viewConfig.dayCountPresets.map((count) => (
                <DropdownMenuItem
                  key={`days-${count}`}
                  data-active={
                    (view === "days" && dayCount === count) || undefined
                  }
                  onClick={() => selectView("days", { dayCount: count })}
                >
                  {settings.i18n.viewNames.days(count)}
                  {viewConfig.enableShortcuts && (
                    <EventCalendarViewShortcut>
                      {count}
                    </EventCalendarViewShortcut>
                  )}
                </DropdownMenuItem>
              ))
            ) : (
              <DropdownMenuItem
                key={v}
                data-active={view === v || undefined}
                onClick={() => selectView(v)}
              >
                {viewLabel(v)}
                {viewConfig.enableShortcuts && (
                  <EventCalendarViewShortcut>
                    {labels.viewShortcuts[v]}
                  </EventCalendarViewShortcut>
                )}
              </DropdownMenuItem>
            )
          )}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function EventCalendarViewShortcut({ children }: { children: ReactNode }) {
  const viewConfig = useEventCalendarViewConfig()
  return (
    <kbd
      data-slot="event-calendar-view-shortcut"
      className={cn(
        "ms-auto inline-flex size-5 shrink-0 items-center justify-center rounded-sm border font-sans text-xs text-muted-foreground",
        viewConfig.classNames?.viewShortcut
      )}
    >
      {children}
    </kbd>
  )
}

export {
  EventCalendarNavNext,
  EventCalendarNavPrev,
  EventCalendarNavToday,
  EventCalendarTitle,
  EventCalendarViewSwitcher,
}
export type {
  EventCalendarTitleProps,
  EventCalendarViewSwitcherProps,
}
