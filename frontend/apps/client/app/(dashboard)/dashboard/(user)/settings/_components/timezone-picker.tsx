"use client"

import { useMemo, useState } from "react"
import { Button } from "@workspace/ui/components/button"
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@workspace/ui/components/combobox"

type Zone = { id: string; label: string; offset: string; minutes: number }

function offsetOf(id: string, now: Date) {
  let name = "GMT"
  try {
    name =
      new Intl.DateTimeFormat("en", { timeZone: id, timeZoneName: "longOffset" })
        .formatToParts(now)
        .find((part) => part.type === "timeZoneName")?.value ?? "GMT"
  } catch {
  }
  const match = /GMT([+-])(\d{2}):(\d{2})/.exec(name)
  const minutes = match
    ? (match[1] === "-" ? -1 : 1) * (Number(match[2]) * 60 + Number(match[3]))
    : 0
  return { offset: name === "GMT" ? "GMT+00:00" : name, minutes }
}

function useZones(saved: string | null) {
  return useMemo(() => {
    const now = new Date()
    const ids = new Set(Intl.supportedValuesOf("timeZone"))
    if (saved) ids.add(saved)
    return [...ids]
      .map((id): Zone => ({
        id,
        label: id.replaceAll("_", " ").replaceAll("/", " / "),
        ...offsetOf(id, now),
      }))
      .sort((a, b) => a.minutes - b.minutes || a.label.localeCompare(b.label))
  }, [saved])
}

export function TimezonePicker({
  id,
  name,
  defaultValue,
  onChange,
}: {
  id: string
  name: string
  defaultValue: string | null
  onChange?: (zoneId: string | null) => void
}) {
  const zones = useZones(defaultValue)
  const byId = useMemo(
    () => new Map(zones.map((zone) => [zone.id, zone])),
    [zones]
  )
  const [value, setStoredValue] = useState<Zone | null>(
    (defaultValue && byId.get(defaultValue)) || null
  )
  const setValue = (zone: Zone | null) => {
    setStoredValue(zone)
    onChange?.(zone?.id ?? null)
  }
  const detected = byId.get(Intl.DateTimeFormat().resolvedOptions().timeZone)

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
      <Combobox
        items={zones}
        value={value}
        onValueChange={setValue}
        itemToStringLabel={(zone) => zone.label}
        itemToStringValue={(zone) => zone.id}
        isItemEqualToValue={(a, b) => a.id === b.id}
        autoHighlight
      >
        <ComboboxInput
          id={id}
          placeholder="Search a city or region"
          onFocus={(event) => event.currentTarget.select()}
          showClear={!!value}
          triggerLabel="Show time zones"
          clearLabel="Clear time zone"
          className="w-full rounded-(--client-control-radius) sm:flex-1"
        />
        <ComboboxContent>
          <ComboboxEmpty>No time zone matches.</ComboboxEmpty>
          <ComboboxList className="max-h-72">
            {(zone: Zone) => (
              <ComboboxItem key={zone.id} value={zone}>
                <span className="truncate">{zone.label}</span>
                <span className="ml-auto pl-3 text-muted-foreground tabular-nums">
                  {zone.offset}
                </span>
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
      <input type="hidden" name={name} value={value?.id ?? ""} />
      {detected && detected.id !== value?.id && (
        <Button
          type="button"
          variant="outline"
          onClick={() => setValue(detected)}
          className="shrink-0"
        >
          Use my time zone
        </Button>
      )}
    </div>
  )
}
