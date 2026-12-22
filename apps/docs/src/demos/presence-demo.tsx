import * as React from 'react'
import { Presence, type PresenceUser, TypingIndicator } from '@/components/ui/presence'

const users: PresenceUser[] = [
  { id: 'ana', name: 'Ana Lima', color: '#7c3aed', src: '/img/gallery-1.png' },
  { id: 'ben', name: 'Ben Cho', color: '#0284c7' },
  { id: 'cleo', name: 'Cleo Park', color: '#db2777', src: '/img/gallery-2.png', status: 'away' },
  { id: 'dev', name: 'Dev Rao', color: '#ea580c' },
  { id: 'eli', name: 'Eli Moss', color: '#16a34a', src: '/img/gallery-4.png' },
  { id: 'fay', name: 'Fay Wu', color: '#0d9488', status: 'away' },
  { id: 'gus', name: 'Gus Hale', color: '#ca8a04' },
]

// Who is typing cycles, so the line goes through one, two and three names.
const turns = [[], ['Ana'], ['Ana', 'Ben'], ['Ana', 'Ben', 'Dev'], ['Ben']]

export default function PresenceDemo() {
  const [following, setFollowing] = React.useState<string | null>(null)
  const [turn, setTurn] = React.useState(1)

  React.useEffect(() => {
    const id = setInterval(() => setTurn((t) => (t + 1) % turns.length), 2200)
    return () => clearInterval(id)
  }, [])

  const followed = users.find((u) => u.id === following)

  return (
    <div className="grid justify-items-center gap-5">
      <Presence users={users} following={following} onFollow={setFollowing} />
      <p className="h-5 text-muted-foreground text-sm">
        {followed ? `Following ${followed.name}` : 'Click someone to follow them'}
      </p>
      <TypingIndicator names={turns[turn] ?? []} />
    </div>
  )
}
