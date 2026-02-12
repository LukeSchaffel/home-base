import { supabase } from '@/lib/supabase'
import type { Supply, SupplyInsert, SupplyUpdate, SupplyCategory, SupplyStatus } from '@/types/app'

// ── Read ──

export async function fetchSupplyCategories(householdId: string): Promise<SupplyCategory[]> {
  const { data, error } = await supabase
    .from('supply_categories')
    .select('*')
    .eq('household_id', householdId)
    .order('sort_order')

  if (error) throw error
  return data
}

export async function fetchSupplies(householdId: string, categoryId?: string): Promise<Supply[]> {
  let query = supabase
    .from('supplies')
    .select('*')
    .eq('household_id', householdId)
    .order('name')

  if (categoryId) {
    query = query.eq('category_id', categoryId)
  }

  const { data, error } = await query
  if (error) throw error
  return data
}

// ── Write ──

export async function addSupply(input: {
  householdId: string
  userId: string
  name: string
  category_id?: string
  quantity?: string
  notes?: string
}): Promise<Supply> {
  const row: SupplyInsert = {
    household_id: input.householdId,
    name: input.name,
    category_id: input.category_id ?? null,
    quantity: input.quantity ?? null,
    notes: input.notes ?? null,
    status: 'stocked',
    updated_by: input.userId,
  }

  const { data, error } = await supabase
    .from('supplies')
    .insert(row)
    .select()
    .single()

  if (error) throw error
  return data as Supply
}

export async function updateSupply(input: {
  id: string
  userId: string
  updates: SupplyUpdate
}): Promise<Supply> {
  const { data, error } = await supabase
    .from('supplies')
    .update({ ...input.updates, updated_by: input.userId })
    .eq('id', input.id)
    .select()
    .single()

  if (error) throw error
  return data as Supply
}

export async function updateSupplyStatus(input: {
  id: string
  status: SupplyStatus
  userId: string
}): Promise<void> {
  const { error } = await supabase
    .from('supplies')
    .update({ status: input.status, updated_by: input.userId })
    .eq('id', input.id)

  if (error) throw error
}

export async function deleteSupply(id: string): Promise<void> {
  const { error } = await supabase
    .from('supplies')
    .delete()
    .eq('id', id)

  if (error) throw error
}
