import { useState, useRef, useEffect } from 'react'
import { formatDistanceToNow } from 'date-fns'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { MoreVertical, Pencil, Trash2, Check, X } from 'lucide-react'
import { useUpdateAnnouncement, useDeleteAnnouncement } from '@/features/announcements/announcements.queries'
import type { AnnouncementWithAuthor } from '@/features/announcements/announcements.api'

function getInitials(name: string) {
  return name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

export function AnnouncementCard({
  announcement,
  currentUserId,
}: {
  announcement: AnnouncementWithAuthor
  currentUserId: string | undefined
}) {
  const updateAnnouncement = useUpdateAnnouncement()
  const deleteAnnouncement = useDeleteAnnouncement()
  const [isEditing, setIsEditing] = useState(false)
  const [titleValue, setTitleValue] = useState(announcement.title)
  const [bodyValue, setBodyValue] = useState(announcement.body)
  const titleInputRef = useRef<HTMLInputElement>(null)

  const isAuthor = !!currentUserId && currentUserId === announcement.created_by

  useEffect(() => {
    if (isEditing) {
      titleInputRef.current?.focus()
    }
  }, [isEditing])

  function handleStartEdit() {
    setTitleValue(announcement.title)
    setBodyValue(announcement.body)
    setIsEditing(true)
  }

  function handleSave() {
    const titleTrimmed = titleValue.trim()
    const bodyTrimmed = bodyValue.trim()
    if (
      titleTrimmed &&
      bodyTrimmed &&
      (titleTrimmed !== announcement.title || bodyTrimmed !== announcement.body)
    ) {
      updateAnnouncement.mutate({
        id: announcement.id,
        title: titleTrimmed,
        body: bodyTrimmed,
      })
    }
    setIsEditing(false)
  }

  function handleCancel() {
    setTitleValue(announcement.title)
    setBodyValue(announcement.body)
    setIsEditing(false)
  }

  const relativeTime = formatDistanceToNow(new Date(announcement.created_at), { addSuffix: true })

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <Avatar className="h-9 w-9 shrink-0">
              <AvatarImage
                src={announcement.author_avatar_url ?? undefined}
                alt={announcement.author_display_name}
              />
              <AvatarFallback className="text-xs">
                {getInitials(announcement.author_display_name)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="text-sm font-medium">{announcement.author_display_name}</p>
              <p className="text-xs text-muted-foreground">{relativeTime}</p>
            </div>
          </div>
          {isAuthor && !isEditing && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0">
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={handleStartEdit}>
                  <Pencil className="mr-2 h-4 w-4" />
                  Edit
                </DropdownMenuItem>
                <DropdownMenuItem
                  className="text-destructive focus:text-destructive"
                  onClick={() => deleteAnnouncement.mutate(announcement.id)}
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-3 pt-0">
        {isEditing ? (
          <>
            <Input
              ref={titleInputRef}
              value={titleValue}
              onChange={(e) => setTitleValue(e.target.value)}
              placeholder="Title"
              className="font-semibold text-lg"
            />
            <textarea
              value={bodyValue}
              onChange={(e) => setBodyValue(e.target.value)}
              placeholder="Body"
              rows={4}
              className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            />
            <div className="flex gap-2">
              <Button size="sm" onClick={handleSave} disabled={updateAnnouncement.isPending}>
                <Check className="mr-1 h-4 w-4" />
                Save
              </Button>
              <Button size="sm" variant="outline" onClick={handleCancel}>
                <X className="mr-1 h-4 w-4" />
                Cancel
              </Button>
            </div>
          </>
        ) : (
          <>
            <h3 className="font-semibold text-lg leading-tight">{announcement.title}</h3>
            <p className="text-sm text-muted-foreground whitespace-pre-wrap">{announcement.body}</p>
          </>
        )}
      </CardContent>
    </Card>
  )
}
