import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { Package } from 'lucide-react'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Skeleton } from '@/components/ui/skeleton'
import { useSupplies, useSupplyCategories } from '@/features/supplies/supplies.queries'
import { AddSupplyDialog } from '@/features/supplies/components/add-supply-dialog'
import { SupplyCard } from '@/features/supplies/components/supply-card'

export const Route = createFileRoute('/supplies')({
  component: SuppliesPage,
})

function SuppliesPage() {
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const { data: categories, isLoading: catsLoading } = useSupplyCategories()
  const { data: supplies, isLoading: suppliesLoading } = useSupplies(
    selectedCategory === 'all' ? undefined : selectedCategory
  )

  const isLoading = catsLoading || suppliesLoading

  const stocked = supplies?.filter((s) => s.status === 'stocked').length ?? 0
  const low = supplies?.filter((s) => s.status === 'low').length ?? 0
  const out = supplies?.filter((s) => s.status === 'out').length ?? 0

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Supplies</h1>
          <p className="text-muted-foreground">
            Track your household supplies and know when you're running low.
          </p>
        </div>
        <AddSupplyDialog />
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="rounded-lg border bg-card p-4 text-center">
          <p className="text-2xl font-bold text-emerald-600">{stocked}</p>
          <p className="text-sm text-muted-foreground">Stocked</p>
        </div>
        <div className="rounded-lg border bg-card p-4 text-center">
          <p className="text-2xl font-bold text-amber-600">{low}</p>
          <p className="text-sm text-muted-foreground">Running Low</p>
        </div>
        <div className="rounded-lg border bg-card p-4 text-center">
          <p className="text-2xl font-bold text-red-600">{out}</p>
          <p className="text-sm text-muted-foreground">Out</p>
        </div>
      </div>

      {!catsLoading && categories && categories.length > 0 && (
        <Tabs value={selectedCategory} onValueChange={setSelectedCategory}>
          <TabsList className="flex-wrap h-auto gap-1 p-1">
            <TabsTrigger value="all">All</TabsTrigger>
            {categories.map((cat) => (
              <TabsTrigger key={cat.id} value={cat.id}>
                {cat.name}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      )}

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      ) : supplies && supplies.length > 0 ? (
        <div className="space-y-2">
          {supplies.map((supply) => (
            <SupplyCard key={supply.id} supply={supply} />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <Package className="h-12 w-12 text-muted-foreground/50" />
          <h3 className="mt-4 text-lg font-semibold">No supplies yet</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Add your first supply to start tracking inventory.
          </p>
        </div>
      )}
    </div>
  )
}
