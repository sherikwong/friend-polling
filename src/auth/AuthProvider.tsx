import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

interface SignInOptions {
  // v2 calendar sync will pass scopes + queryParams for incremental consent.
  scopes?: string
  queryParams?: Record<string, string>
  returnTo?: string
}

interface AuthContextValue {
  session: Session | null
  loading: boolean
  signInWithGoogle: (options?: SignInOptions) => Promise<void>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setLoading(false)
    })
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession)
    })
    return () => subscription.unsubscribe()
  }, [])

  async function signInWithGoogle(options?: SignInOptions) {
    // Returning to the current path is what makes shared /e/:id links work:
    // a signed-out friend signs in and lands back on the poll.
    const returnTo = options?.returnTo ?? window.location.pathname
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin + returnTo,
        scopes: options?.scopes,
        queryParams: options?.queryParams,
      },
    })
  }

  async function signOut() {
    await supabase.auth.signOut()
  }

  return (
    <AuthContext.Provider value={{ session, loading, signInWithGoogle, signOut }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}

export function RequireAuth({ children }: { children: ReactNode }) {
  const { session, loading, signInWithGoogle } = useAuth()

  // Never redirect while loading — the post-OAuth PKCE code exchange is
  // still in flight and bouncing the user would clobber it.
  if (loading) {
    return (
      <div className="mx-auto mt-16 w-full max-w-md space-y-3 px-4">
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    )
  }

  if (!session) {
    return (
      <div className="mx-auto mt-16 w-full max-w-md px-4">
        <Card>
          <CardHeader>
            <CardTitle>Sign in to view this poll</CardTitle>
          </CardHeader>
          <CardContent>
            <Button className="w-full" onClick={() => signInWithGoogle()}>
              Continue with Google
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return <>{children}</>
}
