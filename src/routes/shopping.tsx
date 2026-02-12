import { useState, useRef, useEffect } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { ShoppingCart, Archive, Trash2, MoreVertical, CheckCircle2, Pencil, Copy } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Skeleton } from '@/components/ui/skeleton'
import {
  useShoppingLists,
  useShoppingListItems,
  useArchiveShoppingList,
  useDeleteShoppingList,
  useUpdateShoppingList,
  useCopyShoppingList,
  useBulkToggleShoppingListItems,
} from '@/features/shopping/shopping.queries'
import { CreateShoppingListDialog } from '@/features/shopping/components/create-shopping-list-dialog'
import { ShoppingListDetail } from '@/features/shopping/components/shopping-list-detail'
import type { ShoppingList } from '@/types/app'

export const Route = createFileRoute('/shopping')({
  component: ShoppingPage,
})

function ShoppingPage() {
  const { data: lists, isLoading } = useShoppingLists()
  const [expandedId, setExpandedId] = useState<string | null>(null)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Shopping Lists</h1>
          <p className="text-muted-foreground">
            Create shopping lists and check items off as you shop.
          </p>
        </div>
        <CreateShoppingListDialog onCreated={(id) => setExpandedId(id)} />
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
      ) : lists && lists.length > 0 ? (
        <div className="space-y-4">
          {lists.map((list) => (
            <ShoppingListCard
              key={list.id}
              list={list}
              isExpanded={expandedId === list.id}
              onExpand={() => setExpandedId(list.id)}
              onCollapse={() => setExpandedId(null)}
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <ShoppingCart className="h-12 w-12 text-muted-foreground/50" />
          <h3 className="mt-4 text-lg font-semibold">No shopping lists</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Create your first shopping list to get started.
          </p>
        </div>
      )}
    </div>
  )
}

function ShoppingListCard({
  list,
  isExpanded,
  onExpand,
  onCollapse,
}: {
  list: ShoppingList
  isExpanded: boolean
  onExpand: () => void
  onCollapse: () => void
}) {
  const archiveList = useArchiveShoppingList()
  const deleteList = useDeleteShoppingList()
  const updateList = useUpdateShoppingList()
  const copyList = useCopyShoppingList()
  const bulkToggle = useBulkToggleShoppingListItems()
  const { data: items } = useShoppingListItems(list.id)

  const [isRenaming, setIsRenaming] = useState(false)
  const [renameValue, setRenameValue] = useState(list.name)
  const renameInputRef = useRef<HTMLInputElement>(null)

  const totalItems = items?.length ?? 0
  const checkedCount = items?.filter((i) => i.is_checked).length ?? 0
  const isComplete = totalItems > 0 && checkedCount === totalItems
  const hasItems = totalItems > 0

  useEffect(() => {
    if (isRenaming) {
      renameInputRef.current?.focus()
      renameInputRef.current?.select()
    }
  }, [isRenaming])

  function handleListCheckboxChange() {
    bulkToggle.mutate({
      shopping_list_id: list.id,
      is_checked: !isComplete,
    })
  }

  function handleRenameSubmit() {
    const trimmed = renameValue.trim()
    if (trimmed && trimmed !== list.name) {
      updateList.mutate({ id: list.id, name: trimmed })
    }
    setIsRenaming(false)
  }

  function handleHeaderClick(e: React.MouseEvent) {
    // Only expand when collapsed; don't interfere with interactive elements
    if (!isExpanded) {
      onExpand()
    }
  }

  return (
    <Card className={isComplete ? 'opacity-70' : undefined}>
      <CardHeader
        className={`pb-3 ${!isExpanded ? 'cursor-pointer' : ''}`}
        onClick={handleHeaderClick}
      >
        <div className="flex items-center gap-3">
          {/* List-level completion checkbox */}
          <Checkbox
            checked={isComplete}
            disabled={!hasItems || bulkToggle.isPending}
            onCheckedChange={handleListCheckboxChange}
            onClick={(e) => e.stopPropagation()}
            className="shrink-0"
          />
          <div className="flex flex-1 items-center justify-between min-w-0">
            <div className="flex items-center gap-2 min-w-0">
              {isRenaming ? (
                <Input
                  ref={renameInputRef}
                  value={renameValue}
                  onChange={(e) => setRenameValue(e.target.value)}
                  onBlur={handleRenameSubmit}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleRenameSubmit()
                    if (e.key === 'Escape') {
                      setRenameValue(list.name)
                      setIsRenaming(false)
                    }
                  }}
                  onClick={(e) => e.stopPropagation()}
                  className="h-7 text-lg font-semibold"
                />
              ) : (
                <CardTitle
                  className={`text-lg truncate ${
                    isComplete ? 'line-through text-muted-foreground' : ''
                  }`}
                >
                  {list.name}
                </CardTitle>
              )}
              {hasItems && !isRenaming && (
                <span className="text-xs text-muted-foreground shrink-0">
                  {isComplete ? (
                    <span className="flex items-center gap-1 text-emerald-600">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Done
                    </span>
                  ) : (
                    `${checkedCount}/${totalItems}`
                  )}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
              {isExpanded && (
                <Button variant="ghost" size="sm" onClick={onCollapse}>
                  Collapse
                </Button>
              )}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-8 w-8">
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem
                    onClick={() => {
                      setRenameValue(list.name)
                      setIsRenaming(true)
                    }}
                  >
                    <Pencil className="mr-2 h-4 w-4" />
                    Rename
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => copyList.mutate(list.id)}>
                    <Copy className="mr-2 h-4 w-4" />
                    Copy List
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => archiveList.mutate(list.id)}>
                    <Archive className="mr-2 h-4 w-4" />
                    Archive
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    className="text-destructive focus:text-destructive"
                    onClick={() => deleteList.mutate(list.id)}
                  >
                    <Trash2 className="mr-2 h-4 w-4" />
                    Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>
      </CardHeader>
      {isExpanded && (
        <CardContent>
          <ShoppingListDetail list={list} />
        </CardContent>
      )}
    </Card>
  )
}
