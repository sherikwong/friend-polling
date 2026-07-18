import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { SlotCalendar, type SlotDraft } from '@/components/SlotCalendar'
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
  const [slots, setSlots] = useState<SlotDraft[]>([])
  const [saving, setSaving] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (slots.length === 0) {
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
        slots.map((s) => ({
          event_id: event.id,
          starts_at: s.start.toISOString(),
          ends_at: s.end.toISOString(),
        })),
      )
      if (slotsError) throw slotsError

      navigate(`/e/${event.id}`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Something went wrong')
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8">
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
              <SlotCalendar slots={slots} onChange={setSlots} />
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
