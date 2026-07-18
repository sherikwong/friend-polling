import { useState } from 'react'
import FullCalendar from '@fullcalendar/react'
import timeGridPlugin from '@fullcalendar/timegrid'
import type { EventSlot } from '@/lib/types'
import {
  Popover,
  PopoverAnchor,
  PopoverContent,
} from '@/components/ui/popover'
import { SlotVotePanel } from '@/components/SlotVotePanel'

const DAY_MS = 86_400_000

const isMobile =
  typeof matchMedia !== 'undefined' && matchMedia('(max-width: 640px)').matches

interface VoteCalendarProps {
  slots: EventSlot[] // ordered by starts_at
  userId: string
  winners: Set<string>
  onChanged: () => void
}

export function VoteCalendar({ slots, userId, winners, onChanged }: VoteCalendarProps) {
  const [active, setActive] = useState<{ slotId: string; rect: DOMRect } | null>(null)
  const activeSlot = active && slots.find((s) => s.id === active.slotId)

  const earliest = slots[0] ? new Date(slots[0].starts_at) : new Date()
  const scrollHour = Math.max(0, earliest.getHours() - 1)

  return (
    <>
      <FullCalendar
        plugins={[timeGridPlugin]}
        initialView={isMobile ? 'timeGridThreeDay' : 'timeGridWeek'}
        views={{ timeGridThreeDay: { type: 'timeGrid', duration: { days: 3 } } }}
        headerToolbar={{ left: 'prev,next today', center: 'title', right: '' }}
        height={600}
        initialDate={slots[0]?.starts_at}
        scrollTime={`${String(scrollHour).padStart(2, '0')}:00:00`}
        allDaySlot
        dayHeaderFormat={{ weekday: 'short', day: 'numeric' }}
        events={slots.map((s) => {
          const myVote = s.slot_votes.find((v) => v.user_id === userId)?.response
          return {
            id: s.id,
            start: s.starts_at,
            end: s.ends_at,
            allDay: Date.parse(s.ends_at) - Date.parse(s.starts_at) >= DAY_MS,
            classNames: [
              myVote ? `vote-${myVote}` : 'vote-none',
              ...(winners.has(s.id) ? ['slot-winning'] : []),
            ],
          }
        })}
        eventClick={(info) =>
          setActive({
            slotId: info.event.id,
            rect: info.el.getBoundingClientRect(),
          })
        }
      />
      <Popover open={!!activeSlot} onOpenChange={(open) => !open && setActive(null)}>
        <PopoverAnchor
          virtualRef={{
            current: { getBoundingClientRect: () => active?.rect ?? new DOMRect() },
          }}
        />
        <PopoverContent className="w-80">
          {activeSlot && (
            <SlotVotePanel
              slot={activeSlot}
              userId={userId}
              isWinning={winners.has(activeSlot.id)}
              onChanged={onChanged}
            />
          )}
        </PopoverContent>
      </Popover>
    </>
  )
}
