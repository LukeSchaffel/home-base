import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/auth'
import type { Household } from '@/types/app'

interface HouseholdContextValue {
  /** The user's current household, or null if they haven't joined/created one yet. */
  household: Household | null
  /** True while we're checking if the user has a household. */
  loading: boolean
  /** True when the user is authenticated but has no household. */
  needsOnboarding: boolean
  error: string | null
  /** Create a new household and join as owner. */
  createHousehold: (name: string) => Promise<void>
  /** Accept an invite token to join an existing household. */
  joinHousehold: (token: string) => Promise<void>
  /** Re-fetch the current household. */
  refresh: () => Promise<void>
}

const HouseholdContext = createContext<HouseholdContextValue | null>(null)

export function HouseholdProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [household, setHousehold] = useState<Household | null>(null)
  const [loading, setLoading] = useState(true)
  const [needsOnboarding, setNeedsOnboarding] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchHousehold = useCallback(async () => {
    if (!user) {
      setHousehold(null)
      setNeedsOnboarding(false)
      setLoading(false)
      return
    }

    setLoading(true)
    setError(null)

    try {
      const { data: membership, error: memberError } = await supabase
        .from('household_members')
        .select('household_id')
        .eq('user_id', user.id)
        .limit(1)
        .maybeSingle()

      if (memberError) throw memberError

      if (membership) {
        const { data: h, error: hError } = await supabase
          .from('households')
          .select('*')
          .eq('id', membership.household_id)
          .single()

        if (hError) throw hError
        setHousehold(h)
        setNeedsOnboarding(false)
      } else {
        setHousehold(null)
        setNeedsOnboarding(true)
      }
    } catch (err) {
      console.error('Household error:', err)
      setError(err instanceof Error ? err.message : 'Failed to load household')
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => {
    fetchHousehold()
  }, [fetchHousehold])

  const createHousehold = useCallback(
    async (name: string) => {
      if (!user) throw new Error('Not authenticated')

      setError(null)
      try {
        const { data: newHousehold, error: createError } = await supabase
          .from('households')
          .insert({ name, created_by: user.id })
          .select()
          .single()

        if (createError) throw createError

        const { error: memberError } = await supabase
          .from('household_members')
          .insert({
            household_id: newHousehold.id,
            user_id: user.id,
            role: 'owner',
          })

        if (memberError) throw memberError

        setHousehold(newHousehold)
        setNeedsOnboarding(false)
      } catch (err) {
        console.error('Create household error:', err)
        const message = err instanceof Error ? err.message : 'Failed to create household'
        setError(message)
        throw new Error(message)
      }
    },
    [user]
  )

  const joinHousehold = useCallback(
    async (token: string) => {
      if (!user) throw new Error('Not authenticated')

      setError(null)
      try {
        const { data, error: rpcError } = await supabase.rpc('accept_invite', {
          invite_token: token,
        })

        if (rpcError) throw rpcError

        const householdId = (data as { household_id: string }).household_id

        const { data: h, error: hError } = await supabase
          .from('households')
          .select('*')
          .eq('id', householdId)
          .single()

        if (hError) throw hError

        setHousehold(h)
        setNeedsOnboarding(false)
      } catch (err) {
        console.error('Join household error:', err)
        const message = err instanceof Error ? err.message : 'Failed to join household'
        setError(message)
        throw new Error(message)
      }
    },
    [user]
  )

  return (
    <HouseholdContext.Provider
      value={{
        household,
        loading,
        needsOnboarding,
        error,
        createHousehold,
        joinHousehold,
        refresh: fetchHousehold,
      }}
    >
      {children}
    </HouseholdContext.Provider>
  )
}

export function useHousehold() {
  const ctx = useContext(HouseholdContext)
  if (!ctx) {
    throw new Error('useHousehold must be used within a HouseholdProvider')
  }
  return ctx
}
