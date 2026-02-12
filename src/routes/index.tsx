import { createFileRoute, Link } from '@tanstack/react-router'
import { Package, ShoppingCart, AlertTriangle, CircleAlert } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useSupplies } from '@/features/supplies/supplies.queries'
import { useShoppingLists } from '@/features/shopping/shopping.queries'
import { useHousehold } from '@/features/household/household.context'
import { SupplyStatusBadge } from '@/features/supplies/components/supply-status-badge'

export const Route = createFileRoute('/')({
  component: DashboardPage,
})

function DashboardPage() {
  const { household, loading: householdLoading } = useHousehold()
  const { data: supplies, isLoading: suppliesLoading } = useSupplies()
  const { data: shoppingLists, isLoading: listsLoading } = useShoppingLists()

  const isLoading = householdLoading || suppliesLoading || listsLoading

  const lowSupplies = supplies?.filter((s) => s.status === 'low') ?? []
  const outSupplies = supplies?.filter((s) => s.status === 'out') ?? []
  const needsAttention = [...outSupplies, ...lowSupplies]
  const totalSupplies = supplies?.length ?? 0
  const activeListCount = shoppingLists?.length ?? 0

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          {household?.name ?? 'Dashboard'}
        </h1>
        <p className="text-muted-foreground">
          Here's what's happening at home.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Supplies</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalSupplies}</div>
            <p className="text-xs text-muted-foreground">items tracked</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Needs Attention</CardTitle>
            <AlertTriangle className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{needsAttention.length}</div>
            <p className="text-xs text-muted-foreground">
              {outSupplies.length} out, {lowSupplies.length} running low
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Shopping Lists</CardTitle>
            <ShoppingCart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{activeListCount}</div>
            <p className="text-xs text-muted-foreground">active lists</p>
          </CardContent>
        </Card>
      </div>

      {needsAttention.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <CircleAlert className="h-5 w-5 text-amber-500" />
                Needs Attention
              </CardTitle>
              <Button variant="outline" size="sm" asChild>
                <Link to="/supplies">View all supplies</Link>
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {needsAttention.slice(0, 10).map((supply) => (
                <div
                  key={supply.id}
                  className="flex items-center justify-between rounded-md border p-2.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-medium truncate">{supply.name}</span>
                    {supply.quantity && (
                      <span className="text-sm text-muted-foreground">({supply.quantity})</span>
                    )}
                  </div>
                  <SupplyStatusBadge status={supply.status} />
                </div>
              ))}
              {needsAttention.length > 10 && (
                <p className="text-sm text-muted-foreground text-center pt-1">
                  and {needsAttention.length - 10} more...
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {needsAttention.length === 0 && totalSupplies > 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-8">
            <div className="text-4xl mb-2">&#10003;</div>
            <h3 className="text-lg font-semibold">Everything is stocked!</h3>
            <p className="text-sm text-muted-foreground">All your supplies are in good shape.</p>
          </CardContent>
        </Card>
      )}

      {totalSupplies === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Package className="h-12 w-12 text-muted-foreground/50" />
            <h3 className="mt-4 text-lg font-semibold">Welcome to HomeBase!</h3>
            <p className="mt-1 text-sm text-muted-foreground text-center max-w-md">
              Start by adding some supplies to track. You can then create shopping lists
              and check off items as you shop.
            </p>
            <div className="flex gap-3 mt-4">
              <Button asChild>
                <Link to="/supplies">Add Supplies</Link>
              </Button>
              <Button variant="outline" asChild>
                <Link to="/shopping">Shopping Lists</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
