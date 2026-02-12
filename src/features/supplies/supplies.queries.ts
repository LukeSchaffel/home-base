import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useHousehold } from '@/features/household/household.context'
import { useAuth } from '@/contexts/auth'
import {
  fetchSupplyCategories,
  fetchSupplies,
  addSupply,
  updateSupply,
  updateSupplyStatus,
  deleteSupply,
} from '@/features/supplies/supplies.api'
import type { Supply, SupplyCategory, SupplyUpdate, SupplyStatus } from '@/types/app'

// ── Queries ──

export function useSupplyCategories() {
  const { household } = useHousehold()

  return useQuery<SupplyCategory[]>({
    queryKey: ['supply-categories', household?.id],
    queryFn: () => fetchSupplyCategories(household!.id),
    enabled: !!household,
  })
}

export function useSupplies(categoryId?: string) {
  const { household } = useHousehold()

  return useQuery<Supply[]>({
    queryKey: ['supplies', household?.id, categoryId],
    queryFn: () => fetchSupplies(household!.id, categoryId),
    enabled: !!household,
  })
}

// ── Mutations ──

export function useAddSupply() {
  const qc = useQueryClient()
  const { household } = useHousehold()
  const { user } = useAuth()

  return useMutation({
    mutationFn: async (input: { name: string; category_id?: string; quantity?: string; notes?: string }) => {
      if (!household || !user) throw new Error('No household')
      return addSupply({ householdId: household.id, userId: user.id, ...input })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['supplies', household?.id] })
    },
  })
}

export function useUpdateSupply() {
  const qc = useQueryClient()
  const { household } = useHousehold()
  const { user } = useAuth()

  return useMutation({
    mutationFn: async ({ id, ...updates }: SupplyUpdate & { id: string }) => {
      if (!user) throw new Error('No user')
      return updateSupply({ id, userId: user.id, updates })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['supplies', household?.id] })
    },
  })
}

export function useUpdateSupplyStatus() {
  const qc = useQueryClient()
  const { household } = useHousehold()
  const { user } = useAuth()

  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: SupplyStatus }) => {
      if (!user) throw new Error('No user')
      return updateSupplyStatus({ id, status, userId: user.id })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['supplies', household?.id] })
    },
  })
}

export function useDeleteSupply() {
  const qc = useQueryClient()
  const { household } = useHousehold()

  return useMutation({
    mutationFn: async (id: string) => deleteSupply(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['supplies', household?.id] })
    },
  })
}
