import { Link } from 'react-router'
import { CalendarRange } from 'lucide-react'
import { useAuth } from '@/auth/AuthProvider'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'

export function Header() {
  const { session, signOut } = useAuth()
  const meta = session?.user.user_metadata

  return (
    <header className="border-b">
      <div className="mx-auto flex h-14 w-full max-w-3xl items-center justify-between px-4">
        <Link to="/" className="flex items-center gap-2 font-semibold">
          <CalendarRange className="size-5" />
          Friend Polling
        </Link>
        {session && (
          <div className="flex items-center gap-3">
            <Avatar className="size-8">
              <AvatarImage src={meta?.avatar_url ?? meta?.picture} />
              <AvatarFallback>
                {(meta?.full_name ?? meta?.name ?? session.user.email ?? '?')
                  .slice(0, 1)
                  .toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <Button variant="ghost" size="sm" onClick={() => void signOut()}>
              Sign out
            </Button>
          </div>
        )}
      </div>
    </header>
  )
}
