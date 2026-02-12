import { useRef, useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Checkbox } from '@/components/ui/checkbox'
import { Separator } from '@/components/ui/separator'
import { Plus, Trash2, ShoppingCart, PackagePlus, Package } from 'lucide-react'
import {
  useShoppingListItems,
  useAddShoppingListItem,
  useToggleShoppingListItem,
  useDeleteShoppingListItem,
  useAddSuppliesFromLowStock,
} from '@/features/shopping/shopping.queries'
import { useSupplies } from '@/features/supplies/supplies.queries'
import type { ShoppingList, Supply } from '@/types/app'
import { Skeleton } from '@/components/ui/skeleton'
import { SupplyStatusBadge } from '@/features/supplies/components/supply-status-badge'

export function ShoppingListDetail({ list }: { list: ShoppingList }) {
  const [newItemName, setNewItemName] = useState('')
  const [newItemQty, setNewItemQty] = useState('')
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [selectedIndex, setSelectedIndex] = useState(-1)
  const inputRef = useRef<HTMLInputElement>(null)
  const suggestionsRef = useRef<HTMLDivElement>(null)

  const { data: items, isLoading } = useShoppingListItems(list.id)
  const { data: supplies } = useSupplies()
  const addItem = useAddShoppingListItem()
  const toggleItem = useToggleShoppingListItem()
  const deleteItem = useDeleteShoppingListItem()
  const addFromLowStock = useAddSuppliesFromLowStock()

  const unchecked = items?.filter((i) => !i.is_checked) ?? []
  const checked = items?.filter((i) => i.is_checked) ?? []

  // Filter supplies that match the search text
  const filteredSupplies: Supply[] =
    newItemName.trim().length > 0 && supplies
      ? supplies.filter((s) =>
          s.name.toLowerCase().includes(newItemName.toLowerCase().trim())
        )
      : []

  useEffect(() => {
    setSelectedIndex(-1)
  }, [filteredSupplies.length, newItemName])

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (
        suggestionsRef.current &&
        !suggestionsRef.current.contains(e.target as Node) &&
        inputRef.current &&
        !inputRef.current.contains(e.target as Node)
      ) {
        setShowSuggestions(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  async function handleAddItem(e: React.FormEvent) {
    e.preventDefault()
    if (!newItemName.trim()) return

    await addItem.mutateAsync({
      shopping_list_id: list.id,
      name: newItemName.trim(),
      quantity: newItemQty.trim() || undefined,
    })
    setNewItemName('')
    setNewItemQty('')
    setShowSuggestions(false)
  }

  async function handleSelectSupply(supply: Supply) {
    await addItem.mutateAsync({
      shopping_list_id: list.id,
      name: supply.name,
      quantity: supply.quantity || undefined,
      supply_id: supply.id,
    })
    setNewItemName('')
    setNewItemQty('')
    setShowSuggestions(false)
    inputRef.current?.focus()
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (!showSuggestions || filteredSupplies.length === 0) return

    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelectedIndex((prev) =>
        prev < filteredSupplies.length - 1 ? prev + 1 : 0
      )
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelectedIndex((prev) =>
        prev > 0 ? prev - 1 : filteredSupplies.length - 1
      )
    } else if (e.key === 'Enter' && selectedIndex >= 0) {
      e.preventDefault()
      handleSelectSupply(filteredSupplies[selectedIndex])
    } else if (e.key === 'Escape') {
      setShowSuggestions(false)
    }
  }

  return (
    <div className="space-y-4">
      {/* Quick add form with supply search */}
      <div className="relative">
        <form onSubmit={handleAddItem} className="flex gap-2">
          <div className="relative flex-1">
            <Input
              ref={inputRef}
              placeholder="Add an item or search supplies..."
              value={newItemName}
              onChange={(e) => {
                setNewItemName(e.target.value)
                setShowSuggestions(true)
              }}
              onFocus={() => setShowSuggestions(true)}
              onKeyDown={handleKeyDown}
              autoComplete="off"
            />

            {showSuggestions && filteredSupplies.length > 0 && (
              <div
                ref={suggestionsRef}
                className="absolute top-full left-0 right-0 z-50 mt-1 max-h-48 overflow-auto rounded-md border bg-popover shadow-md"
              >
                <div className="p-1">
                  <p className="px-2 py-1 text-xs font-medium text-muted-foreground">
                    Your supplies
                  </p>
                  {filteredSupplies.slice(0, 8).map((supply, idx) => (
                    <button
                      key={supply.id}
                      type="button"
                      className={`flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-sm cursor-pointer transition-colors ${
                        idx === selectedIndex
                          ? 'bg-accent text-accent-foreground'
                          : 'hover:bg-accent/50'
                      }`}
                      onMouseEnter={() => setSelectedIndex(idx)}
                      onClick={() => handleSelectSupply(supply)}
                    >
                      <Package className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                      <span className="flex-1 text-left truncate">{supply.name}</span>
                      {supply.quantity && (
                        <span className="text-xs text-muted-foreground shrink-0">
                          {supply.quantity}
                        </span>
                      )}
                      <SupplyStatusBadge status={supply.status} />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
          <Input
            placeholder="Qty"
            value={newItemQty}
            onChange={(e) => setNewItemQty(e.target.value)}
            className="w-20"
          />
          <Button type="submit" size="icon" disabled={addItem.isPending || !newItemName.trim()}>
            <Plus className="h-4 w-4" />
          </Button>
        </form>
      </div>

      {/* Add from low stock */}
      <Button
        variant="outline"
        size="sm"
        className="gap-1.5"
        onClick={() => addFromLowStock.mutate(list.id)}
        disabled={addFromLowStock.isPending}
      >
        <PackagePlus className="h-4 w-4" />
        {addFromLowStock.isPending ? 'Adding...' : 'Add low/out supplies'}
      </Button>

      {/* Items */}
      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </div>
      ) : items && items.length > 0 ? (
        <div className="space-y-1">
          {unchecked.map((item) => (
            <div key={item.id} className="flex items-center gap-3 rounded-md p-2 hover:bg-accent/50">
              <Checkbox
                checked={false}
                onCheckedChange={() =>
                  toggleItem.mutate({
                    id: item.id,
                    is_checked: true,
                    shopping_list_id: list.id,
                  })
                }
              />
              <div className="flex-1 min-w-0">
                <span className="font-medium">{item.name}</span>
                {item.quantity && (
                  <span className="ml-2 text-sm text-muted-foreground">({item.quantity})</span>
                )}
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-muted-foreground hover:text-destructive"
                onClick={() => deleteItem.mutate({ id: item.id, shopping_list_id: list.id })}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          ))}

          {checked.length > 0 && unchecked.length > 0 && (
            <Separator className="my-2" />
          )}

          {checked.length > 0 && (
            <div>
              <p className="text-xs font-medium text-muted-foreground mb-1 px-2">
                Completed ({checked.length})
              </p>
              {checked.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-3 rounded-md p-2 hover:bg-accent/50 opacity-60"
                >
                  <Checkbox
                    checked={true}
                    onCheckedChange={() =>
                      toggleItem.mutate({
                        id: item.id,
                        is_checked: false,
                        shopping_list_id: list.id,
                      })
                    }
                  />
                  <div className="flex-1 min-w-0">
                    <span className="line-through">{item.name}</span>
                    {item.quantity && (
                      <span className="ml-2 text-sm text-muted-foreground">({item.quantity})</span>
                    )}
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-muted-foreground hover:text-destructive"
                    onClick={() => deleteItem.mutate({ id: item.id, shopping_list_id: list.id })}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <ShoppingCart className="h-10 w-10 text-muted-foreground/50" />
          <p className="mt-2 text-sm text-muted-foreground">
            This list is empty. Add items above or pull from low supplies.
          </p>
        </div>
      )}
    </div>
  )
}
