import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Reasoning } from '@/components/ui/reasoning'
import { StreamingMarkdown } from '@/components/ui/streaming-markdown'

const thought = `The user wants a name for a coffee shop by the sea. It should be **short**, easy to say and hint at both things.

- *Tide & Grind* mixes the two, but the ampersand is hard on a sign
- *Saltbean* is one word and sounds friendly
- *Low Tide* is calm, though it says nothing about coffee

Saltbean fits best. I will offer it first and keep one backup.`

export default function ReasoningDemo() {
  const [length, setLength] = useState(0)
  const streaming = length < thought.length

  useEffect(() => {
    if (!streaming) return
    const timer = setTimeout(() => setLength(length + 1 + Math.floor(Math.random() * 4)), 45)
    return () => clearTimeout(timer)
  }, [length, streaming])

  return (
    <div className="flex w-full max-w-lg flex-col gap-4">
      <div className="flex min-h-72 flex-col gap-3 rounded-xl border bg-card p-4">
        <Reasoning streaming={streaming}>
          <StreamingMarkdown streaming={streaming}>{thought.slice(0, length)}</StreamingMarkdown>
        </Reasoning>
        {!streaming && (
          <p className="text-sm">
            Try <strong>Saltbean</strong>: one word, friendly, and it hints at both the sea and the
            coffee. If you want something calmer, <strong>Low Tide</strong> works too.
          </p>
        )}
      </div>
      <Button variant="outline" size="sm" className="self-start" onClick={() => setLength(0)}>
        Think again
      </Button>
    </div>
  )
}
