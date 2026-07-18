import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { SlotEditor, type SlotDraft } from '@/components/SlotEditor'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

export function NewEvent() {
  const navigate = useNavigate()
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [location, setLocation] = useState('')
  const [slots, setSlots] = useState<SlotDraft[]>([
    { start: '', durationMins: 120 },
  ])
  const [saving, setSaving] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const validSlots = slots.filter((s) => s.start)
    if (validSlots.length === 0) {
      toast.error('Add at least one time slot')
      return
    }
    setSaving(true)
    try {
      const { data: event, error } = await supabase
        .from('events')
        .insert({
          title,
          description: description || null,
          location: location || null,
        })
        .select('id')
        .single()
      if (error) throw error

      const { error: slotsError } = await supabase.from('event_slots').insert(
        validSlots.map((s) => {
          // datetime-local is zoneless; Date() interprets it in the creator's
          // local zone, toISOString() stores the real instant.
          const start = new Date(s.start)
          const end = new Date(start.getTime() + s.durationMins * 60_000)
          return {
            event_id: event.id,
            starts_at: start.toISOString(),
            ends_at: end.toISOString(),
          }
        }),
      )
      if (slotsError) throw slotsError

      navigate(`/e/${event.id}`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Something went wrong')
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-xl px-4 py-8">
      <Card>
        <CardHeader>
          <CardTitle>Create an event</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="title">Title</Label>
              <Input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Pizza night"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description (optional)</Label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What's the plan?"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="location">Location (optional)</Label>
              <Input
                id="location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Tony's on 5th"
              />
            </div>
            <div className="space-y-2">
              <Label>Proposed times</Label>
              <SlotEditor slots={slots} onChange={setSlots} />
            </div>
            <Button type="submit" className="w-full" disabled={saving}>
              {saving ? 'Creating…' : 'Create poll'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
