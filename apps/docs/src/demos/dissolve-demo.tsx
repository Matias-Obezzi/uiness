import { SendIcon, XIcon } from 'lucide-react'
import { useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dissolve, useDissolve } from '@/components/ui/dissolve'
import { Input } from '@/components/ui/input'

const cards = [
  { id: 'lake', title: 'Lake at dawn', image: '/img/gallery-1.png' },
  { id: 'notes', title: 'Meeting notes', text: 'Ship the beta on Friday.' },
  { id: 'dunes', title: 'Dunes', image: '/img/gallery-3.png' },
]

export default function DissolveDemo() {
  const [items, setItems] = useState(cards)
  const [going, setGoing] = useState<string[]>([])
  const [sent, setSent] = useState<string[]>([])
  const [text, setText] = useState('')
  const dissolve = useDissolve()
  const field = useRef<HTMLInputElement>(null)
  const restore = useRef<HTMLButtonElement>(null)

  return (
    <div className="flex w-full max-w-lg flex-col gap-6">
      <form
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          if (!text.trim()) return
          // Copy the words out before the field is cleared.
          dissolve(field.current)
          setSent((list) => [text, ...list].slice(0, 3))
          setText('')
        }}
      >
        <Input
          ref={field}
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Write something and send it"
          aria-label="Message"
        />
        <Button type="submit" size="icon" aria-label="Send">
          <SendIcon />
        </Button>
      </form>
      <p className="-mt-4 min-h-5 truncate text-muted-foreground text-sm" aria-live="polite">
        {sent[0] ? `Sent: ${sent[0]}` : ''}
      </p>

      <ul className="grid grid-cols-3 gap-3" aria-label="Cards">
        {items.map((card) => (
          <li key={card.id}>
            <Dissolve
              dissolving={going.includes(card.id)}
              onDone={() => {
                setItems((list) => list.filter((c) => c.id !== card.id))
                // The focused button is gone with its card: move focus somewhere that stays.
                restore.current?.focus()
              }}
            >
              <div className="relative overflow-hidden rounded-xl border bg-card text-card-foreground">
                {card.image ? (
                  <img src={card.image} alt="" className="aspect-square w-full object-cover" />
                ) : (
                  <p className="flex aspect-square items-center p-3 text-sm">{card.text}</p>
                )}
                <p className="truncate px-3 py-2 font-medium text-sm">{card.title}</p>
                <Button
                  variant="secondary"
                  size="icon"
                  aria-label={`Remove ${card.title}`}
                  className="absolute top-2 right-2 size-7 rounded-full"
                  onClick={() => setGoing((list) => [...list, card.id])}
                >
                  <XIcon />
                </Button>
              </div>
            </Dissolve>
          </li>
        ))}
      </ul>
      <Button
        ref={restore}
        variant="outline"
        className="self-center"
        onClick={() => {
          setItems(cards)
          setGoing([])
        }}
      >
        Bring them back
      </Button>
    </div>
  )
}
