import { CheckIcon, CircleHelpIcon, XIcon } from 'lucide-react'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import type { EventSlot, VoteResponse } from '@/lib/types'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'

function formatRange(startsAt: string, endsAt: string) {
  const start = new Date(startsAt)
  const end = new Date(endsAt)
  const day = new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })
  const time = new Intl.DateTimeFormat(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  })
  return start.toDateString() === end.toDateString()
    ? `${day.format(start)} · ${time.format(start)} – ${time.format(end)}`
    : `${day.format(start)} ${time.format(start)} – ${day.format(end)} ${time.format(end)}`
}

const RESPONSES: {
  value: VoteResponse
  label: string
  icon: typeof CheckIcon
  tint: string
}[] = [
  { value: 'yes', label: 'Yes', icon: CheckIcon, tint: 'text-green-600' },
  { value: 'maybe', label: 'Maybe', icon: CircleHelpIcon, tint: 'text-amber-600' },
  { value: 'no', label: 'No', icon: XIcon, tint: 'text-red-600' },
]

interface SlotVoteRowProps {
  slot: EventSlot
  userId: string
  isWinning: boolean
  onChanged: () => void
}

export function SlotVoteRow({ slot, userId, isWinning, onChanged }: SlotVoteRowProps) {
  const myResponse = slot.slot_votes.find((v) => v.user_id === userId)?.response

  async function handleChange(value: string) {
    // Radix single toggle-group emits '' when the active item is re-clicked.
    const { error } = value
      ? await supabase
          .from('slot_votes')
          .upsert(
            { slot_id: slot.id, response: value as VoteResponse },
            { onConflict: 'slot_id,user_id' },
          )
      : await supabase
          .from('slot_votes')
          .delete()
          .match({ slot_id: slot.id, user_id: userId })
    if (error) toast.error(error.message)
    onChanged()
  }

  return (
    <Card className={isWinning ? 'border-green-600' : undefined}>
      <CardContent className="flex flex-col gap-3 py-4">
        <div className="flex items-center justify-between gap-2">
          <span className="font-medium">{formatRange(slot.starts_at, slot.ends_at)}</span>
          {isWinning && <Badge className="bg-green-600">Winning</Badge>}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <ToggleGroup
            type="single"
            variant="outline"
            value={myResponse ?? ''}
            onValueChange={(v: string) => void handleChange(v)}
          >
            {RESPONSES.map((r) => (
              <ToggleGroupItem key={r.value} value={r.value} aria-label={r.label}>
                <r.icon className="size-4" /> {r.label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          <div className="flex items-center gap-4">
            {RESPONSES.map((r) => {
              const voters = slot.slot_votes.filter((v) => v.response === r.value)
              if (voters.length === 0) return null
              return (
                <div key={r.value} className="flex items-center gap-1">
                  <r.icon className={`size-4 ${r.tint}`} />
                  <span className="text-muted-foreground text-sm">{voters.length}</span>
                  <div className="flex -space-x-2">
                    {voters.map((v) => (
                      <Avatar key={v.user_id} className="border-background size-6 border-2">
                        <AvatarImage src={v.profiles?.avatar_url ?? undefined} />
                        <AvatarFallback className="text-xs">
                          {(v.profiles?.display_name ?? '?').slice(0, 1).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
