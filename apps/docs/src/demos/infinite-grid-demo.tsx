import { useState } from 'react'
import { InfiniteGrid } from '@/components/ui/infinite-grid'

const photos = [
  { src: '/img/gallery-1.png', alt: 'Harbor at dusk' },
  { src: '/img/gallery-2.png', alt: 'Low tide' },
  { src: '/img/gallery-3.png', alt: 'Northern hills' },
  { src: '/img/gallery-4.png', alt: 'Paper moons' },
  { src: '/img/gallery-5.png', alt: 'Slow weather' },
]

export default function InfiniteGridDemo() {
  const [opened, setOpened] = useState<string | null>(null)

  return (
    <div className="flex w-full flex-col items-center gap-3">
      <InfiniteGrid
        items={photos}
        tileSize={160}
        onOpen={(photo) => setOpened(photo.alt)}
        className="h-[28rem] w-full"
      />
      <p className="text-muted-foreground text-sm" aria-live="polite">
        {opened ? `Opened: ${opened}` : 'Drag, flick or scroll. Click a tile to open it.'}
      </p>
    </div>
  )
}
