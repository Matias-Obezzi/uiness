import { useState } from 'react'
import { Whiteboard, type WhiteboardShape } from '@/components/ui/whiteboard'

const START: WhiteboardShape[] = [
  { id: 'box', type: 'rectangle', color: '#3b82f6', size: 4, from: [120, 60], to: [320, 170] },
  { id: 'title', type: 'text', color: 'currentColor', size: 4, x: 140, y: 100, text: 'Idea' },
  { id: 'arrow', type: 'arrow', color: '#ef4444', size: 4, from: [330, 115], to: [470, 115] },
  { id: 'goal', type: 'ellipse', color: '#22c55e', size: 4, from: [480, 60], to: [660, 170] },
  { id: 'label', type: 'text', color: 'currentColor', size: 4, x: 530, y: 100, text: 'Ship' },
]

export default function WhiteboardDemo() {
  const [shapes, setShapes] = useState(START)
  return (
    <div className="flex w-full flex-col gap-2">
      <Whiteboard value={shapes} onChange={setShapes} />
      <p className="text-muted-foreground text-xs">
        {shapes.length} shapes, {JSON.stringify(shapes).length} characters of JSON
      </p>
    </div>
  )
}
