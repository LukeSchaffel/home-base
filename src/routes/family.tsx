import { createFileRoute } from '@tanstack/react-router'
import { Users, Crown } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { useFamilyMembers } from '@/features/family/family.queries'
import { InviteMemberDialog } from '@/features/invites/components/invite-member-dialog'
import type { FamilyMember } from '@/features/family/family.api'

export const Route = createFileRoute('/family')({
  component: FamilyPage,
})

function getInitials(name: string) {
  return name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

function FamilyPage() {
  const { data: members, isLoading } = useFamilyMembers()

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Family</h1>
          <p className="text-muted-foreground">
            Members of your household.
          </p>
        </div>
        <InviteMemberDialog />
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-40" />
          ))}
        </div>
      ) : members && members.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {members.map((member) => (
            <FamilyMemberCard key={member.user_id} member={member} />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <Users className="h-12 w-12 text-muted-foreground/50" />
          <h3 className="mt-4 text-lg font-semibold">No members yet</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Invite family members to your household.
          </p>
        </div>
      )}
    </div>
  )
}

function FamilyMemberCard({ member }: { member: FamilyMember }) {
  const joinedDate = new Date(member.joined_at).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })

  return (
    <Card>
      <CardContent className="flex flex-col items-center gap-3 pt-6 pb-5">
        <Avatar className="h-20 w-20 text-xl">
          <AvatarImage src={member.avatar_url ?? undefined} alt={member.display_name} />
          <AvatarFallback>{getInitials(member.display_name)}</AvatarFallback>
        </Avatar>

        <div className="text-center space-y-1">
          <h3 className="font-semibold text-lg leading-tight">{member.display_name}</h3>
          <Badge variant={member.role === 'owner' ? 'default' : 'secondary'} className="gap-1">
            {member.role === 'owner' && <Crown className="h-3 w-3" />}
            {member.role === 'owner' ? 'Owner' : 'Member'}
          </Badge>
        </div>

        <p className="text-xs text-muted-foreground">Joined {joinedDate}</p>
      </CardContent>
    </Card>
  )
}
