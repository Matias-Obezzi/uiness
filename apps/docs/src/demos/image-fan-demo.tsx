import * as React from 'react'
import { ImageFan } from '@/components/ui/image-fan'

const photos = [
  { src: '/img/gallery-1.png', alt: 'Gallery photo one' },
  { src: '/img/gallery-2.png', alt: 'Gallery photo two' },
  { src: '/img/gallery-3.png', alt: 'Gallery photo three' },
  { src: '/img/gallery-4.png', alt: 'Gallery photo four' },
  { src: '/img/gallery-5.png', alt: 'Gallery photo five' },
]

export default function ImageFanDemo() {
  const [picked, setPicked] = React.useState(photos.length - 1)
  return (
    <div className="flex w-full flex-col items-center gap-2">
      <ImageFan images={photos} selected={picked} onSelect={setPicked} />
      <p className="text-muted-foreground text-sm" aria-live="polite">
        On top: {photos[picked]?.alt}
      </p>
    </div>
  )
}
