import { useQuery } from '@tanstack/react-query'
import { useHousehold } from '@/features/household/household.context'
import { fetchFamilyMembers, type FamilyMember } from '@/features/family/family.api'

export function useFamilyMembers() {
  const { household } = useHousehold()

  return useQuery<FamilyMember[]>({
    queryKey: ['family-members', household?.id],
    queryFn: () => fetchFamilyMembers(household!.id),
    enabled: !!household,
  })
}
