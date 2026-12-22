import { RotateCcw } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { StaggerGrid, type StaggerOrigin } from '@/components/ui/stagger-grid'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'

const origins: StaggerOrigin[] = ['top-left', 'center', 'bottom-right']

export default function StaggerGridDemo() {
  const [origin, setOrigin] = React.useState<StaggerOrigin>('center')
  const [run, setRun] = React.useState(0)

  return (
    <div className="flex w-full max-w-md flex-col items-center gap-4">
      <div className="flex items-center gap-2">
        <ToggleGroup
          type="single"
          variant="outline"
          value={origin}
          onValueChange={(value) => {
            if (!value) return
            setOrigin(value as StaggerOrigin)
            setRun((n) => n + 1)
          }}
          aria-label="Origin"
        >
          {origins.map((o) => (
            <ToggleGroupItem key={o} value={o}>
              {o}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <Button
          variant="outline"
          size="icon"
          aria-label="Replay"
          onClick={() => setRun((n) => n + 1)}
        >
          <RotateCcw />
        </Button>
      </div>
      <StaggerGrid origin={origin} trigger={run} ripple className="w-full grid-cols-6 gap-2">
        {Array.from({ length: 36 }, (_, i) => (
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: cells are positional
            key={i}
            className="aspect-square rounded-md bg-primary/15 transition-colors hover:bg-primary/30"
          />
        ))}
      </StaggerGrid>
      <p className="text-muted-foreground text-sm">Click a cell to send a ripple.</p>
    </div>
  )
}
