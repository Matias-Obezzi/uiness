import * as React from 'react'
import { VirtualList } from '@/components/ui/virtual-list'

const words =
  'Shipped the new onboarding flow. Fixed a flaky test in the billing suite. Reviewed the design for the settings page and left a few notes about spacing. Deployed.'.split(
    ' ',
  )

// Notes of different lengths, so some rows wrap onto two or three lines.
const makeNotes = (from: number, count: number) =>
  Array.from({ length: count }, (_, i) => {
    const n = from + i
    return { id: n, text: words.slice(0, 6 + ((n * 7) % words.length)).join(' ') }
  })

export default function VirtualListInfinite() {
  const [notes, setNotes] = React.useState(() => makeNotes(0, 30))
  const [loading, setLoading] = React.useState(false)

  const loadMore = () => {
    if (notes.length >= 300) return
    setLoading(true)
    setTimeout(() => {
      setNotes((prev) => [...prev, ...makeNotes(prev.length, 30)])
      setLoading(false)
    }, 800)
  }

  return (
    <VirtualList
      items={notes}
      getKey={(n) => n.id}
      measure
      itemSize={56}
      loading={loading}
      onEndReached={loadMore}
      aria-label="Notes"
      className="h-80 w-full max-w-sm rounded-lg border"
      renderItem={(n) => (
        <p className="border-b py-3 text-sm">
          <span className="mr-2 font-medium tabular-nums">#{n.id + 1}</span>
          {n.text}
        </p>
      )}
    />
  )
}
