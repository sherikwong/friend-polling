# Friend Polling

A lightweight Doodle alternative for friend groups: sign in with Google, create an event, propose time slots, and share one link. Friends vote **yes / maybe / no** on each slot and the best time wins.

**Stack:** Vite + React + TypeScript · shadcn/ui + Tailwind CSS v4 · Supabase (Google OAuth, Postgres + RLS — zero backend code) · Vercel.

## Local setup

```bash
npm install
cp .env.example .env.local   # then fill in your Supabase values
npm run dev                  # http://localhost:5173
```

### 1. Google Cloud Console

1. Create a project at [console.cloud.google.com](https://console.cloud.google.com).
2. **APIs & Services → OAuth consent screen**: External, add an app name and your email.
   While the app is in "Testing" status, only listed test users can sign in — add your
   friends as test users, or publish the app (no verification needed for basic
   email/profile scopes).
3. **Credentials → Create OAuth client ID → Web application**:
   - **Authorized redirect URI:** `https://YOUR-PROJECT-REF.supabase.co/auth/v1/callback`
     (copy the exact value from the Supabase Google provider panel — this is Supabase's
     callback, *not* localhost and *not* your Vercel URL).
4. Copy the Client ID and Client Secret.

### 2. Supabase

1. Create a free project at [supabase.com](https://supabase.com); copy the Project URL
   and anon key into `.env.local`.
2. **Authentication → Providers → Google**: enable, paste Client ID + Secret.
3. **Authentication → URL Configuration**:
   - Site URL: `http://localhost:5173` (switch to your production URL after deploying).
   - Redirect URLs: add `http://localhost:5173/**` — the `/**` wildcard is required or
     path-preserving redirects (returning friends to `/e/:id` after sign-in) silently break.
4. **SQL Editor**: run [supabase/schema.sql](supabase/schema.sql).

### 3. Deploy (Vercel)

1. Push this repo to GitHub, then import it in Vercel (Vite preset is auto-detected).
2. Add env vars `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (the anon key is public
   by design — row-level security is the boundary).
3. `vercel.json` already contains the SPA rewrite so deep links like `/e/:id` don't 404.
4. Back in Supabase URL Configuration: set Site URL to your Vercel URL and add
   `https://YOUR-APP.vercel.app/**` to Redirect URLs. Do the same later for a custom domain.

## How it works

- `events.id` is an unguessable UUID that doubles as the share-link capability; every
  table is behind RLS and readable only by signed-in users.
- A Postgres trigger copies each new Google user's name and avatar into `profiles`.
- One response per person per slot is enforced by a composite primary key; voting is an
  upsert, and re-clicking your active choice clears it.
- Winning slot = most **yes** votes, **maybe** as the tiebreaker.

## Roadmap (v2)

- **Google Calendar sync**: opt-in `calendar.readonly` scope via incremental consent;
  a Supabase Edge Function stores/refreshes the Google token and calls the FreeBusy API
  so slots that conflict with your calendar show as "busy" for you.
- **Attendee-suggested slots**: `event_slots.created_by` already exists, so this is just
  a widened RLS insert policy plus a "Suggest a time" button.
