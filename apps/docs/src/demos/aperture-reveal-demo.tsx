import { RotateCcwIcon } from 'lucide-react'
import * as React from 'react'
import { ApertureReveal, type ApertureShape } from '@/components/ui/aperture-reveal'
import { Button } from '@/components/ui/button'

const shots: { shape: ApertureShape; src: string; alt: string }[] = [
  { shape: 'iris', src: '/img/gallery-1.png', alt: 'Gallery photo one' },
  { shape: 'window', src: '/img/gallery-2.png', alt: 'Gallery photo two' },
  { shape: 'blinds', src: '/img/gallery-3.png', alt: 'Gallery photo three' },
]

export default function ApertureRevealDemo() {
  // Starts on the scroll trigger; the button then takes over.
  const [open, setOpen] = React.useState<boolean>()

  return (
    <div className="@container flex w-full flex-col items-center gap-4">
      <div className="grid w-full grid-cols-[minmax(0,1fr)] gap-3 @md:grid-cols-3">
        {shots.map((shot) => (
          <figure key={shot.shape} className="flex flex-col gap-1.5">
            <ApertureReveal
              shape={shot.shape}
              open={open}
              className="aspect-[4/3] overflow-hidden rounded-xl"
            >
              <img src={shot.src} alt={shot.alt} className="size-full object-cover" />
            </ApertureReveal>
            <figcaption className="text-muted-foreground text-xs">{shot.shape}</figcaption>
          </figure>
        ))}
      </div>
      <Button variant="outline" size="sm" onClick={() => setOpen(open === false)}>
        <RotateCcwIcon /> {open === false ? 'Open' : 'Close'}
      </Button>
    </div>
  )
}
