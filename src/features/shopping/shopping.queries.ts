import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useHousehold } from '@/features/household/household.context'
import { useAuth } from '@/contexts/auth'
import {
  fetchShoppingLists,
  fetchShoppingList,
  fetchShoppingListItems,
  createShoppingList,
  updateShoppingList,
  archiveShoppingList,
  deleteShoppingList,
  copyShoppingList,
  addShoppingListItem,
  toggleShoppingListItem,
  bulkToggleShoppingListItems,
  deleteShoppingListItem,
  addSuppliesFromLowStock,
} from '@/features/shopping/shopping.api'
import type { ShoppingList, ShoppingListItem } from '@/types/app'

// ── Queries ──

export function useShoppingLists() {
  const { household } = useHousehold()

  return useQuery<ShoppingList[]>({
    queryKey: ['shopping-lists', household?.id],
    queryFn: () => fetchShoppingLists(household!.id),
    enabled: !!household,
  })
}

export function useShoppingList(listId: string) {
  return useQuery<ShoppingList>({
    queryKey: ['shopping-list', listId],
    queryFn: () => fetchShoppingList(listId),
    enabled: !!listId,
  })
}

export function useShoppingListItems(listId: string) {
  return useQuery<ShoppingListItem[]>({
    queryKey: ['shopping-list-items', listId],
    queryFn: () => fetchShoppingListItems(listId),
    enabled: !!listId,
  })
}

// ── Mutations – Shopping Lists ──

export function useCreateShoppingList() {
  const qc = useQueryClient()
  const { household } = useHousehold()
  const { user } = useAuth()

  return useMutation({
    mutationFn: async (name: string) => {
      if (!household || !user) throw new Error('No household')
      return createShoppingList({ householdId: household.id, userId: user.id, name })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['shopping-lists', household?.id] })
    },
  })
}

export function useUpdateShoppingList() {
  const qc = useQueryClient()
  const { household } = useHousehold()

  return useMutation({
    mutationFn: async (input: { id: string; name: string }) => {
      return updateShoppingList(input)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['shopping-lists', household?.id] })
    },
  })
}

export function useArchiveShoppingList() {
  const qc = useQueryClient()
  const { household } = useHousehold()

  return useMutation({
    mutationFn: async (id: string) => archiveShoppingList(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['shopping-lists', household?.id] })
    },
  })
}

export function useDeleteShoppingList() {
  const qc = useQueryClient()
  const { household } = useHousehold()

  return useMutation({
    mutationFn: async (id: string) => deleteShoppingList(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['shopping-lists', household?.id] })
    },
  })
}

export function useCopyShoppingList() {
  const qc = useQueryClient()
  const { household } = useHousehold()
  const { user } = useAuth()

  return useMutation({
    mutationFn: async (sourceListId: string) => {
      if (!household || !user) throw new Error('No household')
      return copyShoppingList({ sourceListId, householdId: household.id, userId: user.id })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['shopping-lists', household?.id] })
    },
  })
}

// ── Mutations – Shopping List Items ──

export function useAddShoppingListItem() {
  const qc = useQueryClient()
  const { household } = useHousehold()
  const { user } = useAuth()

  return useMutation({
    mutationFn: async (input: {
      shopping_list_id: string
      name: string
      quantity?: string
      supply_id?: string
    }) => {
      if (!household || !user) throw new Error('No household')
      return addShoppingListItem({
        ...input,
        householdId: household.id,
        userId: user.id,
      })
    },
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: ['shopping-list-items', variables.shopping_list_id] })
    },
  })
}

export function useToggleShoppingListItem() {
  const qc = useQueryClient()
  const { user } = useAuth()

  return useMutation({
    mutationFn: async ({ id, is_checked, shopping_list_id }: { id: string; is_checked: boolean; shopping_list_id: string }) => {
      await toggleShoppingListItem({ id, is_checked, userId: user?.id ?? null })
      return { shopping_list_id }
    },
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: ['shopping-list-items', variables.shopping_list_id] })
    },
  })
}

export function useBulkToggleShoppingListItems() {
  const qc = useQueryClient()
  const { user } = useAuth()

  return useMutation({
    mutationFn: async ({ shopping_list_id, is_checked }: { shopping_list_id: string; is_checked: boolean }) => {
      await bulkToggleShoppingListItems({ shopping_list_id, is_checked, userId: user?.id ?? null })
      return { shopping_list_id }
    },
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: ['shopping-list-items', variables.shopping_list_id] })
    },
  })
}

export function useDeleteShoppingListItem() {
  const qc = useQueryClient()

  return useMutation({
    mutationFn: async ({ id, shopping_list_id }: { id: string; shopping_list_id: string }) => {
      await deleteShoppingListItem(id)
      return { shopping_list_id }
    },
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: ['shopping-list-items', variables.shopping_list_id] })
    },
  })
}

export function useAddSuppliesFromLowStock() {
  const qc = useQueryClient()
  const { household } = useHousehold()
  const { user } = useAuth()

  return useMutation({
    mutationFn: async (shoppingListId: string) => {
      if (!household || !user) throw new Error('No household')
      return addSuppliesFromLowStock({
        shoppingListId,
        householdId: household.id,
        userId: user.id,
      })
    },
    onSuccess: (_data, shoppingListId) => {
      qc.invalidateQueries({ queryKey: ['shopping-list-items', shoppingListId] })
    },
  })
}
