import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { ContextMap } from '@/components/ui/context-map'

export default function ContextMapDemo() {
  const [turns, setTurns] = useState(52_000)
  return (
    <div className="flex w-full max-w-lg flex-col gap-3">
      <ContextMap
        limit={200_000}
        segments={[
          { label: 'System prompt', tokens: 6_200 },
          { label: 'Tools', tokens: 9_400 },
          { label: 'Memory', tokens: 3_100 },
          { label: 'Conversation', tokens: turns },
          {
            label: 'Files',
            children: [
              { label: 'checkout.ts', tokens: 11_800 },
              { label: 'pay.ts', tokens: 7_300 },
              { label: 'cart.tsx', tokens: 5_600 },
              { label: 'README.md', tokens: 2_600 },
            ],
          },
        ]}
      />
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={() => setTurns(turns + 20_000)}>
          Keep chatting (+20K)
        </Button>
        <Button variant="ghost" size="sm" onClick={() => setTurns(8_000)}>
          Compact
        </Button>
      </div>
    </div>
  )
}
