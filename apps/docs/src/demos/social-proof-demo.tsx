import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { SocialProof } from '@/components/ui/social-proof'

const minute = 60_000
// Times count back from whenever the page is opened, so they always read as recent.
const opened = Date.now()
const events = [
  {
    name: 'Ana',
    location: 'Lisbon',
    flag: '🇵🇹',
    action: 'started a trial',
    time: opened - 2 * minute,
  },
  {
    name: 'Kenji',
    location: 'Osaka',
    flag: '🇯🇵',
    action: 'upgraded to Pro',
    time: opened - 14 * minute,
    avatar: '/img/gallery-2.png',
  },
  {
    name: 'Lucía',
    location: 'Córdoba',
    flag: '🇦🇷',
    action: 'invited 3 teammates',
    time: opened - 65 * minute,
  },
]

export default function SocialProofDemo() {
  const [key, setKey] = useState(0)

  return (
    <div className="flex w-full max-w-2xl flex-col items-center gap-4">
      <div className="relative h-64 w-full overflow-hidden rounded-lg border bg-background">
        <div className="flex h-full items-center justify-center text-muted-foreground text-sm">
          Your page
        </div>
        <SocialProof
          key={key}
          events={events}
          interval={2500}
          duration={4000}
          max={10}
          storageKey="docs-demo"
          className="absolute"
        />
      </div>
      <Button
        variant="outline"
        size="sm"
        onClick={() => {
          for (const name of ['shown', 'closed'])
            window.sessionStorage.removeItem(`uiness-social-proof:docs-demo:${name}`)
          setKey(key + 1)
        }}
      >
        Start over
      </Button>
    </div>
  )
}
