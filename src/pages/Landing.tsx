import { Link } from 'react-router'
import { useAuth } from '@/auth/AuthProvider'
import { Button } from '@/components/ui/button'

export function Landing() {
  const { session, loading, signInWithGoogle } = useAuth()

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col items-center gap-6 px-4 pt-24 text-center">
      <h1 className="text-4xl font-bold tracking-tight">
        Find a time that works for everyone
      </h1>
      <p className="text-muted-foreground text-lg">
        Make an event, throw out some times, send your friends one link.
        They vote yes / maybe / no — the best slot wins.
      </p>
      {loading ? null : session ? (
        <Button size="lg" asChild>
          <Link to="/new">Create an event</Link>
        </Button>
      ) : (
        <Button size="lg" onClick={() => signInWithGoogle({ returnTo: '/new' })}>
          Continue with Google
        </Button>
      )}
    </div>
  )
}
