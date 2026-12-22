import * as React from 'react'
import { Button } from '@/components/ui/button'
import { VirtualList, type VirtualListApi } from '@/components/ui/virtual-list'

const names = ['Ada', 'Grace', 'Alan', 'Linus', 'Margaret', 'Dennis', 'Barbara', 'Ken']
const people = Array.from({ length: 10_000 }, (_, i) => ({
  id: i,
  name: `${names[i % names.length]} ${i + 1}`,
  email: `user${i + 1}@example.com`,
}))

export default function VirtualListDemo() {
  const api = React.useRef<VirtualListApi>(null)
  const [picked, setPicked] = React.useState(0)
  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <div className="flex gap-2">
        <Button size="sm" variant="outline" onClick={() => api.current?.scrollToIndex(0)}>
          Top
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => api.current?.scrollToIndex(4999, 'center')}
        >
          Row 5,000
        </Button>
        <Button size="sm" variant="outline" onClick={() => api.current?.scrollToIndex(9999)}>
          Bottom
        </Button>
      </div>
      <VirtualList
        apiRef={api}
        items={people}
        getKey={(p) => p.id}
        itemSize={48}
        aria-label="People"
        onSelect={(p) => setPicked(p.id)}
        isSelected={(p) => p.id === picked}
        className="h-72 rounded-lg border"
        renderItem={(p) => (
          <div className="grid min-w-0">
            <span className="truncate font-medium">{p.name}</span>
            <span className="truncate text-muted-foreground text-xs">{p.email}</span>
          </div>
        )}
      />
      <p className="text-muted-foreground text-sm">
        10,000 rows, about a dozen in the page. Picked: {people[picked]?.name}
      </p>
    </div>
  )
}
