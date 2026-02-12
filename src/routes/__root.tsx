import {
  createRootRoute,
  Link,
  Navigate,
  Outlet,
  useLocation,
} from '@tanstack/react-router'
import { Home, LogOut, Package, ShoppingCart } from 'lucide-react'
import { AuthProvider, useAuth } from '@/contexts/auth'
import { HouseholdProvider, useHousehold } from '@/features/household/household.context'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { HouseholdOnboarding } from '@/features/household/components/household-onboarding'
import { InviteMemberDialog } from '@/features/invites/components/invite-member-dialog'

export const Route = createRootRoute({
  component: RootLayout,
})

function RootLayout() {
  return (
    <AuthProvider>
      <RootLayoutInner />
    </AuthProvider>
  )
}

const PUBLIC_PATHS = new Set(['/login', '/signup', '/auth/callback', '/auth/set-password'])

const NAV_ITEMS = [
  { to: '/' as const, label: 'Home', icon: Home },
  { to: '/supplies' as const, label: 'Supplies', icon: Package },
  { to: '/shopping' as const, label: 'Shopping', icon: ShoppingCart },
]

function RootLayoutInner() {
  const { user, loading } = useAuth()
  const location = useLocation()
  const isPublicRoute = PUBLIC_PATHS.has(location.pathname)

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Skeleton className="h-8 w-48" />
      </div>
    )
  }

  if (!user && !isPublicRoute) {
    return <Navigate to="/login" />
  }

  if (user && (location.pathname === '/login' || location.pathname === '/signup')) {
    return <Navigate to="/" />
  }

  if (location.pathname === '/auth/callback') {
    return (
      <main className="min-h-screen bg-background">
        <Outlet />
      </main>
    )
  }

  if (isPublicRoute) {
    return (
      <main className="min-h-screen bg-background">
        <Outlet />
      </main>
    )
  }

  return (
    <HouseholdProvider>
      <AuthenticatedShell />
    </HouseholdProvider>
  )
}

function AuthenticatedShell() {
  const { user, signOut } = useAuth()
  const { household, loading: householdLoading, needsOnboarding } = useHousehold()
  const location = useLocation()

  if (householdLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Skeleton className="h-8 w-48" />
      </div>
    )
  }

  if (needsOnboarding) {
    return (
      <div className="min-h-screen bg-background">
        <HouseholdOnboarding />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto flex h-14 items-center justify-between px-4">
          <div className="flex items-center gap-6">
            <Link to="/" className="flex items-center gap-2 hover:opacity-90">
              <Home className="h-5 w-5 text-primary" />
              <span className="font-semibold text-lg">HomeBase</span>
            </Link>
            <nav className="hidden sm:flex items-center gap-1">
              {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
                <Button
                  key={to}
                  variant={location.pathname === to ? 'secondary' : 'ghost'}
                  size="sm"
                  asChild
                >
                  <Link to={to} className="gap-1.5">
                    <Icon className="h-4 w-4" />
                    {label}
                  </Link>
                </Button>
              ))}
            </nav>
          </div>
          <div className="flex items-center gap-2">
            {household && <InviteMemberDialog />}
            {user && (
              <div className="flex items-center gap-2">
                <span className="hidden sm:inline text-sm text-muted-foreground">{user.email}</span>
                <Button variant="ghost" size="sm" onClick={() => signOut()} className="gap-1.5">
                  <LogOut className="h-4 w-4" />
                  <span className="hidden sm:inline">Sign out</span>
                </Button>
              </div>
            )}
          </div>
        </div>
      </header>

      <nav className="sm:hidden fixed bottom-0 left-0 right-0 z-40 border-t bg-background/95 backdrop-blur">
        <div className="flex justify-around py-2">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className={`flex flex-col items-center gap-0.5 px-3 py-1 text-xs ${
                location.pathname === to
                  ? 'text-primary font-medium'
                  : 'text-muted-foreground'
              }`}
            >
              <Icon className="h-5 w-5" />
              {label}
            </Link>
          ))}
        </div>
      </nav>

      <main className="container mx-auto px-4 py-6 pb-20 sm:pb-6">
        <Outlet />
      </main>
    </div>
  )
}
