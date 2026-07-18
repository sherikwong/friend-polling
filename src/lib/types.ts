export type VoteResponse = 'yes' | 'no' | 'maybe'

export interface Profile {
  display_name: string | null
  avatar_url: string | null
}

export interface SlotVote {
  user_id: string
  response: VoteResponse
  profiles: Profile | null
}

export interface EventSlot {
  id: string
  starts_at: string
  ends_at: string
  slot_votes: SlotVote[]
}

export interface PollEvent {
  id: string
  creator_id: string
  title: string
  description: string | null
  location: string | null
  creator: Profile | null
  event_slots: EventSlot[]
}
