import { Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export interface SlotDraft {
  start: string // datetime-local value, zoneless
  durationMins: number
}

const DURATIONS = [
  { label: '30 min', value: 30 },
  { label: '1 hour', value: 60 },
  { label: '2 hours', value: 120 },
  { label: '3 hours', value: 180 },
  { label: 'All day', value: 1440 },
]

interface SlotEditorProps {
  slots: SlotDraft[]
  onChange: (slots: SlotDraft[]) => void
}

export function SlotEditor({ slots, onChange }: SlotEditorProps) {
  function update(index: number, patch: Partial<SlotDraft>) {
    onChange(slots.map((s, i) => (i === index ? { ...s, ...patch } : s)))
  }

  function addRow() {
    const last = slots[slots.length - 1]
    onChange([...slots, last ? { ...last } : { start: '', durationMins: 120 }])
  }

  function removeRow(index: number) {
    onChange(slots.filter((_, i) => i !== index))
  }

  return (
    <div className="space-y-2">
      {slots.map((slot, i) => (
        <div key={i} className="flex items-center gap-2">
          <Input
            type="datetime-local"
            value={slot.start}
            onChange={(e) => update(i, { start: e.target.value })}
            className="flex-1"
            required
          />
          <select
            value={slot.durationMins}
            onChange={(e) => update(i, { durationMins: Number(e.target.value) })}
            className="border-input bg-transparent h-9 rounded-md border px-2 text-sm shadow-xs"
          >
            {DURATIONS.map((d) => (
              <option key={d.value} value={d.value}>
                {d.label}
              </option>
            ))}
          </select>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => removeRow(i)}
            disabled={slots.length === 1}
            aria-label="Remove time"
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      ))}
      <Button type="button" variant="outline" size="sm" onClick={addRow}>
        <Plus className="size-4" /> Add another time
      </Button>
    </div>
  )
}
