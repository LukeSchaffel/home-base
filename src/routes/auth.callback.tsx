import { useEffect, useState } from 'react'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { supabase } from '@/lib/supabase'
import { Skeleton } from '@/components/ui/skeleton'

export const Route = createFileRoute('/auth/callback')({
  component: AuthCallbackPage,
})

function AuthCallbackPage() {
  const navigate = useNavigate()
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading')

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const code = params.get('code')
    const next = params.get('next') ?? '/'

    if (code) {
      supabase.auth
        .exchangeCodeForSession(code)
        .then(() => {
          setStatus('success')
          navigate({ to: next })
        })
        .catch((err) => {
          console.error('Auth callback error:', err)
          setStatus('error')
          navigate({ to: '/login' })
        })
    } else {
      // No code: might be hash-based (implicit) or already handled by detectSessionInUrl
      supabase.auth.getSession().then(({ data: { session } }) => {
        if (session) {
          setStatus('success')
          navigate({ to: next })
        } else {
          setStatus('error')
          navigate({ to: '/login' })
        }
      })
    }
  }, [navigate])

  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-4">
      {status === 'loading' && (
        <>
          <Skeleton className="h-8 w-48" />
          <p className="text-sm text-muted-foreground">Completing sign in…</p>
        </>
      )}
      {status === 'error' && (
        <p className="text-sm text-destructive">Something went wrong. Redirecting to sign in.</p>
      )}
    </div>
  )
}
