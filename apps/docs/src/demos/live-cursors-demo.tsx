import * as React from 'react'
import { Kbd } from '@/components/ui/kbd'
import {
  type CursorPoint,
  type LiveCursor,
  LiveCursors,
  useLocalCursor,
} from '@/components/ui/live-cursors'

// Three people on paths of their own, sending a position only every 120ms, the way a real
// connection would. The cursors glide between those sparse points.
const people = [
  { id: 'ana', name: 'Ana', color: '#7c3aed', speed: 0.7, phase: 0 },
  { id: 'ben', name: 'Ben', color: '#0284c7', speed: 0.5, phase: 2 },
  { id: 'cleo', name: 'Cleo', color: '#db2777', speed: 0.9, phase: 4 },
]
const lines = ['Love this', 'Can we move it left?', 'Ship it']

export default function LiveCursorsDemo() {
  const ref = React.useRef<HTMLDivElement>(null)
  const [cursors, setCursors] = React.useState<LiveCursor[]>([])
  const [echo, setEcho] = React.useState<LiveCursor | null>(null)
  const message = React.useRef('')

  React.useEffect(() => {
    const start = performance.now()
    const id = setInterval(() => {
      const t = (performance.now() - start) / 1000
      setCursors(
        people.map((p, i) => {
          const s = t * p.speed + p.phase
          const talking = Math.floor(t / 4) % 3 === i && t % 4 < 2.5
          return {
            id: p.id,
            name: p.name,
            color: p.color,
            x: 0.5 + 0.38 * Math.sin(s),
            y: 0.5 + 0.34 * Math.sin(s * 1.7 + i),
            message: talking ? lines[i] : undefined,
            click: Math.floor(s / 2.5),
          }
        }),
      )
    }, 120)
    return () => clearInterval(id)
  }, [])

  // Your own pointer, throttled, comes back as "You" a moment later, as if from the server.
  const send = (update: (prev: LiveCursor | null) => LiveCursor | null) =>
    setTimeout(() => setEcho(update), 250)
  useLocalCursor(ref, {
    onMove: (point: CursorPoint | null) =>
      send(() =>
        point
          ? {
              id: 'you',
              name: 'You',
              color: '#16a34a',
              ...point,
              message: message.current || undefined,
            }
          : null,
      ),
    onClick: () => send((prev) => prev && { ...prev, click: Date.now() }),
  })

  return (
    <div className="grid w-full gap-3">
      <div
        ref={ref}
        className="relative h-80 w-full overflow-hidden rounded-xl border bg-muted/30 bg-[radial-gradient(var(--border)_1px,transparent_1px)] [background-size:16px_16px]"
      >
        <div className="absolute top-10 left-[12%] w-36 rotate-[-3deg] rounded-md bg-amber-200 p-3 text-amber-950 text-sm shadow-sm">
          Launch checklist
        </div>
        <div className="absolute right-[14%] bottom-12 w-40 rotate-2 rounded-md bg-sky-200 p-3 text-sky-950 text-sm shadow-sm">
          New onboarding flow
        </div>
        <img
          src="/img/gallery-3.png"
          alt=""
          className="absolute top-1/2 left-1/2 h-28 w-44 -translate-x-1/2 -translate-y-1/2 rounded-lg object-cover shadow-md"
        />
        <LiveCursors
          cursors={echo ? [...cursors, echo] : cursors}
          color="#16a34a"
          onChat={(text) => {
            message.current = text
            setEcho((prev) => prev && { ...prev, message: text || undefined })
          }}
        />
      </div>
      <p className="text-center text-muted-foreground text-sm">
        Move over the board and press <Kbd>/</Kbd> to chat.
      </p>
    </div>
  )
}
