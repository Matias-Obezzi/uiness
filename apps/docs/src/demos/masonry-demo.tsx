import { PlusIcon, ShuffleIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Masonry } from '@/components/ui/masonry'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'

type Kind = 'photo' | 'note'
interface Card {
  id: number
  kind: Kind
  /** A photo's aspect ratio, or a note's number of lines. */
  size: number
}

const notes = [
  'Ship the small version first.',
  'Measure before you guess. The numbers usually tell a different story than the hunch did.',
  'Good defaults beat options.',
  'Write it down while it is still fresh, then sleep on it and read it again in the morning.',
]
const ratios = [0.75, 1.3, 1, 1.6, 0.8]

const start: Card[] = Array.from({ length: 10 }, (_, i) => ({
  id: i,
  kind: i % 3 === 1 ? 'note' : 'photo',
  size: i % 3 === 1 ? i % notes.length : (ratios[i % ratios.length] as number),
}))

export default function MasonryDemo() {
  const [cards, setCards] = React.useState(start)
  const [show, setShow] = React.useState<'all' | Kind>('all')
  const visible = show === 'all' ? cards : cards.filter((c) => c.kind === show)

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <ToggleGroup
          type="single"
          variant="outline"
          value={show}
          onValueChange={(value) => value && setShow(value as typeof show)}
          aria-label="Show"
        >
          <ToggleGroupItem value="all">All</ToggleGroupItem>
          <ToggleGroupItem value="photo">Photos</ToggleGroupItem>
          <ToggleGroupItem value="note">Notes</ToggleGroupItem>
        </ToggleGroup>
        <Button
          variant="outline"
          onClick={() =>
            setCards((list) => [
              {
                id: list.length,
                kind: 'photo',
                size: ratios[list.length % ratios.length] as number,
              },
              ...list,
            ])
          }
        >
          <PlusIcon /> Add
        </Button>
        <Button
          variant="outline"
          onClick={() => setCards((list) => [...list].sort(() => Math.random() - 0.5))}
        >
          <ShuffleIcon /> Shuffle
        </Button>
      </div>
      <Masonry columnWidth={160} gap={12}>
        {visible.map((card) =>
          card.kind === 'photo' ? (
            <img
              key={card.id}
              src={`/img/gallery-${(card.id % 5) + 1}.png`}
              alt=""
              className="w-full rounded-lg bg-muted object-cover"
              style={{ aspectRatio: `1 / ${card.size}` }}
            />
          ) : (
            <p key={card.id} className="rounded-lg border bg-card p-4 text-sm">
              {notes[card.size]}
            </p>
          ),
        )}
      </Masonry>
    </div>
  )
}
