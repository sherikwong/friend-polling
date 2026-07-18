import { useCallback, useEffect, useState } from 'react'
import { useParams } from 'react-router'
import { LinkIcon, MapPinIcon } from 'lucide-react'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import type { PollEvent } from '@/lib/types'
import { useAuth } from '@/auth/AuthProvider'
import { SlotVoteRow } from '@/components/SlotVoteRow'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'

function winningSlotIds(event: PollEvent): Set<string> {
  let best: { yes: number; maybe: number } | null = null
  const scores = event.event_slots.map((slot) => {
    const yes = slot.slot_votes.filter((v) => v.response === 'yes').length
    const maybe = slot.slot_votes.filter((v) => v.response === 'maybe').length
    return { id: slot.id, yes, maybe }
  })
  for (const s of scores) {
    if (s.yes === 0 && s.maybe === 0) continue
    if (!best || s.yes > best.yes || (s.yes === best.yes && s.maybe > best.maybe)) {
      best = { yes: s.yes, maybe: s.maybe }
    }
  }
  if (!best) return new Set()
  const target = best
  return new Set(
    scores.filter((s) => s.yes === target.yes && s.maybe === target.maybe).map((s) => s.id),
  )
}

export function EventPage() {
  const { id } = useParams<{ id: string }>()
  const { session } = useAuth()
  const [event, setEvent] = useState<PollEvent | null>(null)
  const [loading, setLoading] = useState(true)

  const fetchEvent = useCallback(async () => {
    const { data, error } = await supabase
      .from('events')
      .select(
        `id, creator_id, title, description, location,
         creator:profiles(display_name, avatar_url),
         event_slots(id, starts_at, ends_at,
           slot_votes(user_id, response, profiles(display_name, avatar_url)))`,
      )
      .eq('id', id!)
      .order('starts_at', { referencedTable: 'event_slots' })
      .single()
    setEvent(error ? null : (data as unknown as PollEvent))
    setLoading(false)
  }, [id])

  useEffect(() => {
    // setState only runs after the awaited fetch resolves, not synchronously.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchEvent()
  }, [fetchEvent])

  async function copyLink() {
    await navigator.clipboard.writeText(window.location.href)
    toast.success('Link copied — send it to your friends')
  }

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-xl space-y-3 px-4 py-8">
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    )
  }

  if (!event) {
    return (
      <div className="text-muted-foreground mx-auto w-full max-w-xl px-4 py-16 text-center">
        Poll not found.
      </div>
    )
  }

  const winners = winningSlotIds(event)

  return (
    <div className="mx-auto w-full max-w-xl space-y-4 px-4 py-8">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold">{event.title}</h1>
          <p className="text-muted-foreground text-sm">
            by {event.creator?.display_name ?? 'someone'}
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void copyLink()}>
          <LinkIcon className="size-4" /> Copy link
        </Button>
      </div>
      {event.description && <p>{event.description}</p>}
      {event.location && (
        <p className="text-muted-foreground flex items-center gap-1 text-sm">
          <MapPinIcon className="size-4" /> {event.location}
        </p>
      )}
      <Separator />
      <div className="space-y-3">
        {event.event_slots.map((slot) => (
          <SlotVoteRow
            key={slot.id}
            slot={slot}
            userId={session!.user.id}
            isWinning={winners.has(slot.id)}
            onChanged={() => void fetchEvent()}
          />
        ))}
      </div>
    </div>
  )
}
