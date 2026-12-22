import { CameraIcon, FileTextIcon, ImageIcon, MicIcon } from 'lucide-react'
import { useState } from 'react'
import { SpeedDial } from '@/components/ui/speed-dial'

const items = [
  { id: 'note', label: 'New note', icon: <FileTextIcon /> },
  { id: 'photo', label: 'Take a photo', icon: <CameraIcon /> },
  { id: 'image', label: 'Add an image', icon: <ImageIcon /> },
  { id: 'voice', label: 'Record audio', icon: <MicIcon /> },
]

export default function SpeedDialDemo() {
  const [picked, setPicked] = useState<string | null>(null)
  return (
    <div className="flex w-full flex-col items-center gap-4">
      <div className="grid w-full max-w-xl grid-cols-2 gap-4">
        {(['vertical', 'radial'] as const).map((layout) => (
          <div
            key={layout}
            className="relative flex h-80 items-end justify-end rounded-xl border bg-muted/40 p-4"
          >
            <span className="absolute top-3 left-3 text-muted-foreground text-xs">{layout}</span>
            <SpeedDial items={items} onSelect={setPicked} layout={layout} />
          </div>
        ))}
      </div>
      <p className="text-muted-foreground text-sm" aria-live="polite">
        {picked ? `Picked: ${items.find((i) => i.id === picked)?.label}` : 'Open a button'}
      </p>
    </div>
  )
}
