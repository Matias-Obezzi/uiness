import { useState } from 'react'
import { type Reaction, ReactionBar, type ReactionUser } from '@/components/ui/reaction-bar'

const users: ReactionUser[] = [
  { id: 'me', name: 'Jordan Blake' },
  { id: 'aiyana', name: 'Aiyana Brooks' },
  { id: 'felix', name: 'Felix Wagner' },
  { id: 'mei', name: 'Mei Tanaka' },
]

export default function ReactionBarDemo() {
  const [reactions, setReactions] = useState<Reaction[]>([
    { emoji: '👍', userIds: ['aiyana', 'felix', 'me'] },
    { emoji: '🎉', userIds: ['mei'] },
    { emoji: '👀', userIds: ['felix', 'aiyana'] },
  ])

  return (
    <div className="w-full max-w-md rounded-lg border p-4">
      <p className="font-medium text-sm">Aiyana Brooks</p>
      <p className="mt-1 text-sm">The new onboarding flow is live. Thanks everyone!</p>
      <ReactionBar
        className="mt-3"
        reactions={reactions}
        users={users}
        currentUserId="me"
        onToggle={(emoji, added) =>
          setReactions((list) => {
            const next = list.map((r) =>
              r.emoji === emoji
                ? {
                    ...r,
                    userIds: added ? [...r.userIds, 'me'] : r.userIds.filter((id) => id !== 'me'),
                  }
                : r,
            )
            return list.some((r) => r.emoji === emoji)
              ? next
              : [...next, { emoji, userIds: ['me'] }]
          })
        }
      />
    </div>
  )
}
