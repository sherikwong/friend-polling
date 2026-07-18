import { useRef } from 'react'
import FullCalendar from '@fullcalendar/react'
import timeGridPlugin from '@fullcalendar/timegrid'
import interactionPlugin from '@fullcalendar/interaction'
import type { EventApi, EventContentArg } from '@fullcalendar/core'
import { XIcon } from 'lucide-react'

export interface SlotDraft {
  id: string
  start: Date
  end: Date
  allDay: boolean
}

interface SlotCalendarProps {
  slots: SlotDraft[]
  onChange: (slots: SlotDraft[]) => void
  /** Duration (minutes) applied when a slot is created by a single click. */
  defaultDurationMinutes?: number
}

// FC's slotDuration — a click-select spans exactly one slot of this size.
const SLOT_DURATION_MS = 30 * 60 * 1000

const isMobile =
  typeof matchMedia !== 'undefined' && matchMedia('(max-width: 640px)').matches

function draftFromEventApi(e: EventApi): SlotDraft {
  return { id: e.id, start: e.start!, end: e.end!, allDay: e.allDay }
}

export function SlotCalendar({
  slots,
  onChange,
  defaultDurationMinutes = 60,
}: SlotCalendarProps) {
  const calendarRef = useRef<FullCalendar>(null)
  // Keep the latest slots in a ref so FC callbacks (bound once) never act on
  // a stale array.
  const slotsRef = useRef(slots)
  slotsRef.current = slots
  const defaultDurationRef = useRef(defaultDurationMinutes)
  defaultDurationRef.current = defaultDurationMinutes

  function renderEvent(arg: EventContentArg) {
    return (
      <div className="flex items-start justify-between gap-1 overflow-hidden px-1">
        <span className="truncate text-xs">{arg.timeText || 'All day'}</span>
        <button
          type="button"
          aria-label="Remove time"
          className="shrink-0 rounded-sm opacity-70 hover:opacity-100"
          onMouseDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation()
            onChange(slotsRef.current.filter((s) => s.id !== arg.event.id))
          }}
        >
          <XIcon className="size-3.5" />
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      <FullCalendar
        ref={calendarRef}
        plugins={[timeGridPlugin, interactionPlugin]}
        initialView={isMobile ? 'timeGridThreeDay' : 'timeGridWeek'}
        views={{ timeGridThreeDay: { type: 'timeGrid', duration: { days: 3 } } }}
        headerToolbar={{ left: 'prev,next today', center: 'title', right: '' }}
        height={600}
        scrollTime="08:00:00"
        nowIndicator
        allDaySlot
        dayHeaderFormat={{ weekday: 'short', day: 'numeric' }}
        selectable
        selectMirror
        editable
        forceEventDuration
        defaultAllDayEventDuration={{ days: 1 }}
        longPressDelay={250}
        selectLongPressDelay={250}
        eventLongPressDelay={250}
        events={slots.map((s) => ({
          id: s.id,
          start: s.start,
          end: s.end,
          allDay: s.allDay,
        }))}
        select={(info) => {
          // A single click selects exactly one 30-min slot; expand it to the
          // default duration. Drag selections keep their exact range.
          const isClick =
            !info.allDay &&
            info.end.getTime() - info.start.getTime() <= SLOT_DURATION_MS
          const end = isClick
            ? new Date(
                info.start.getTime() + defaultDurationRef.current * 60 * 1000,
              )
            : info.end
          onChange([
            ...slotsRef.current,
            {
              id: crypto.randomUUID(),
              start: info.start,
              end,
              allDay: info.allDay,
            },
          ])
          calendarRef.current?.getApi().unselect()
        }}
        eventDrop={(info) =>
          onChange(
            slotsRef.current.map((s) =>
              s.id === info.event.id ? draftFromEventApi(info.event) : s,
            ),
          )
        }
        eventResize={(info) =>
          onChange(
            slotsRef.current.map((s) =>
              s.id === info.event.id ? draftFromEventApi(info.event) : s,
            ),
          )
        }
        eventContent={renderEvent}
      />
      <p className="text-muted-foreground text-sm">
        Click to add a time with the default duration, or drag to pick an
        exact range. Drag blocks to move, edges to resize.
      </p>
    </div>
  )
}
