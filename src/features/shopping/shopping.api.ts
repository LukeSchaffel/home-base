import { supabase } from '@/lib/supabase'
import type { ShoppingList, ShoppingListItem } from '@/types/app'

// ── Shopping Lists – Read ──

export async function fetchShoppingLists(householdId: string): Promise<ShoppingList[]> {
  const { data, error } = await supabase
    .from('shopping_lists')
    .select('*')
    .eq('household_id', householdId)
    .eq('is_archived', false)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data
}

export async function fetchShoppingList(listId: string): Promise<ShoppingList> {
  const { data, error } = await supabase
    .from('shopping_lists')
    .select('*')
    .eq('id', listId)
    .single()

  if (error) throw error
  return data
}

// ── Shopping Lists – Write ──

export async function createShoppingList(input: {
  householdId: string
  userId: string
  name: string
}): Promise<ShoppingList> {
  const { data, error } = await supabase
    .from('shopping_lists')
    .insert({
      household_id: input.householdId,
      name: input.name,
      created_by: input.userId,
    })
    .select()
    .single()

  if (error) throw error
  return data as ShoppingList
}

export async function updateShoppingList(input: {
  id: string
  name: string
}): Promise<void> {
  const { error } = await supabase
    .from('shopping_lists')
    .update({ name: input.name })
    .eq('id', input.id)

  if (error) throw error
}

export async function archiveShoppingList(id: string): Promise<void> {
  const { error } = await supabase
    .from('shopping_lists')
    .update({ is_archived: true })
    .eq('id', id)

  if (error) throw error
}

export async function deleteShoppingList(id: string): Promise<void> {
  const { error } = await supabase
    .from('shopping_lists')
    .delete()
    .eq('id', id)

  if (error) throw error
}

export async function copyShoppingList(input: {
  sourceListId: string
  householdId: string
  userId: string
}): Promise<ShoppingList> {
  // Fetch the source list to get its name
  const { data: sourceList, error: listError } = await supabase
    .from('shopping_lists')
    .select('name')
    .eq('id', input.sourceListId)
    .single()

  if (listError) throw listError

  // Create the new list
  const { data: newList, error: createError } = await supabase
    .from('shopping_lists')
    .insert({
      household_id: input.householdId,
      name: `${sourceList.name} (copy)`,
      created_by: input.userId,
    })
    .select()
    .single()

  if (createError) throw createError

  // Fetch all items from the source list
  const { data: sourceItems, error: itemsError } = await supabase
    .from('shopping_list_items')
    .select('name, quantity, supply_id')
    .eq('shopping_list_id', input.sourceListId)

  if (itemsError) throw itemsError

  // Copy items to the new list (if any)
  if (sourceItems && sourceItems.length > 0) {
    const rows = sourceItems.map((item) => ({
      shopping_list_id: newList.id,
      household_id: input.householdId,
      name: item.name,
      quantity: item.quantity,
      supply_id: item.supply_id,
      added_by: input.userId,
    }))

    const { error: insertError } = await supabase
      .from('shopping_list_items')
      .insert(rows)

    if (insertError) throw insertError
  }

  return newList as ShoppingList
}

// ── Shopping List Items – Read ──

export async function fetchShoppingListItems(listId: string): Promise<ShoppingListItem[]> {
  const { data, error } = await supabase
    .from('shopping_list_items')
    .select('*')
    .eq('shopping_list_id', listId)
    .order('is_checked')
    .order('created_at', { ascending: true })

  if (error) throw error
  return data
}

// ── Shopping List Items – Write ──

export async function addShoppingListItem(input: {
  shopping_list_id: string
  householdId: string
  userId: string
  name: string
  quantity?: string
  supply_id?: string
}): Promise<ShoppingListItem> {
  const { data, error } = await supabase
    .from('shopping_list_items')
    .insert({
      shopping_list_id: input.shopping_list_id,
      household_id: input.householdId,
      name: input.name,
      quantity: input.quantity ?? null,
      supply_id: input.supply_id ?? null,
      added_by: input.userId,
    })
    .select()
    .single()

  if (error) throw error
  return data as ShoppingListItem
}

export async function toggleShoppingListItem(input: {
  id: string
  is_checked: boolean
  userId: string | null
}): Promise<void> {
  const { error } = await supabase
    .from('shopping_list_items')
    .update({
      is_checked: input.is_checked,
      checked_by: input.is_checked ? input.userId : null,
    })
    .eq('id', input.id)

  if (error) throw error
}

export async function bulkToggleShoppingListItems(input: {
  shopping_list_id: string
  is_checked: boolean
  userId: string | null
}): Promise<void> {
  const { error } = await supabase
    .from('shopping_list_items')
    .update({
      is_checked: input.is_checked,
      checked_by: input.is_checked ? input.userId : null,
    })
    .eq('shopping_list_id', input.shopping_list_id)

  if (error) throw error
}

export async function deleteShoppingListItem(id: string): Promise<void> {
  const { error } = await supabase
    .from('shopping_list_items')
    .delete()
    .eq('id', id)

  if (error) throw error
}

export async function addSuppliesFromLowStock(input: {
  shoppingListId: string
  householdId: string
  userId: string
}): Promise<ShoppingListItem[]> {
  const { data: lowSupplies, error: fetchError } = await supabase
    .from('supplies')
    .select('id, name, quantity')
    .eq('household_id', input.householdId)
    .in('status', ['low', 'out'])

  if (fetchError) throw fetchError
  if (!lowSupplies || lowSupplies.length === 0) return []

  const { data: existing } = await supabase
    .from('shopping_list_items')
    .select('supply_id')
    .eq('shopping_list_id', input.shoppingListId)
    .in('supply_id', lowSupplies.map((s) => s.id))

  const existingIds = new Set((existing ?? []).map((e) => e.supply_id))
  const toAdd = lowSupplies.filter((s) => !existingIds.has(s.id))

  if (toAdd.length === 0) return []

  const rows = toAdd.map((s) => ({
    shopping_list_id: input.shoppingListId,
    household_id: input.householdId,
    name: s.name,
    quantity: s.quantity,
    supply_id: s.id,
    added_by: input.userId,
  }))

  const { data, error } = await supabase
    .from('shopping_list_items')
    .insert(rows)
    .select()

  if (error) throw error
  return data as ShoppingListItem[]
}
