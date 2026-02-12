import { createFileRoute } from '@tanstack/react-router'
import { Megaphone } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { useAuth } from '@/contexts/auth'
import { useAnnouncements } from '@/features/announcements/announcements.queries'
import { AnnouncementCard } from '@/features/announcements/components/announcement-card'
import { CreateAnnouncementDialog } from '@/features/announcements/components/create-announcement-dialog'

export const Route = createFileRoute('/announcements')({
  component: AnnouncementsPage,
})

function AnnouncementsPage() {
  const { user } = useAuth()
  const { data: announcements, isLoading } = useAnnouncements()

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Announcements</h1>
          <p className="text-muted-foreground">
            Share updates with your household.
          </p>
        </div>
        <CreateAnnouncementDialog />
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-40 w-full" />
          ))}
        </div>
      ) : announcements && announcements.length > 0 ? (
        <div className="space-y-4">
          {announcements.map((announcement) => (
            <AnnouncementCard
              key={announcement.id}
              announcement={announcement}
              currentUserId={user?.id}
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <Megaphone className="h-12 w-12 text-muted-foreground/50" />
          <h3 className="mt-4 text-lg font-semibold">No announcements yet</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Post an announcement to share with your family.
          </p>
          <div className="mt-4">
            <CreateAnnouncementDialog />
          </div>
        </div>
      )}
    </div>
  )
}
