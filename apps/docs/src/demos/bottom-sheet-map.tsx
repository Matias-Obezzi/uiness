import { useState } from 'react'
import {
  BottomSheet,
  BottomSheetBody,
  BottomSheetContent,
  BottomSheetHeader,
  BottomSheetTitle,
} from '@/components/ui/bottom-sheet'
import { Button } from '@/components/ui/button'

const places = [
  { name: 'Corner Bakery', detail: 'Bakery · 4 min walk' },
  { name: 'Riverside Park', detail: 'Park · 9 min walk' },
  { name: 'City Library', detail: 'Library · 12 min walk' },
  { name: 'Night Market', detail: 'Market · 15 min walk' },
  { name: 'Old Harbour', detail: 'Landmark · 20 min walk' },
]

export default function BottomSheetMap() {
  const [container, setContainer] = useState<HTMLDivElement | null>(null)
  const [recentered, setRecentered] = useState(0)
  return (
    <div
      ref={setContainer}
      className="relative h-[520px] w-full max-w-sm overflow-hidden rounded-xl border bg-[url(/img/gallery-3.png)] bg-center bg-cover"
    >
      <Button
        size="sm"
        className="absolute top-3 left-3"
        onClick={() => setRecentered((n) => n + 1)}
      >
        Recenter
      </Button>
      <p className="absolute top-4 right-3 rounded bg-background/80 px-2 py-1 text-xs">
        Recentered {recentered} times
      </p>
      {container && (
        <BottomSheet defaultOpen modal={false} dismissible={false} snapPoints={[0.2, 0.5, 0.92]}>
          <BottomSheetContent container={container} aria-describedby={undefined}>
            <BottomSheetHeader>
              <BottomSheetTitle>Nearby</BottomSheetTitle>
            </BottomSheetHeader>
            <BottomSheetBody>
              <ul className="divide-y">
                {places.map((place) => (
                  <li key={place.name} className="py-3">
                    <p className="font-medium text-sm">{place.name}</p>
                    <p className="text-muted-foreground text-xs">{place.detail}</p>
                  </li>
                ))}
              </ul>
            </BottomSheetBody>
          </BottomSheetContent>
        </BottomSheet>
      )}
    </div>
  )
}
