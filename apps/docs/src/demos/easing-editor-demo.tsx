import { useState } from 'react'
import { EasingEditor, type EasingValue } from '@/components/ui/easing-editor'

export default function EasingEditorDemo() {
  const [easing, setEasing] = useState<EasingValue>({
    type: 'bezier',
    points: [0.34, 1.56, 0.64, 1],
  })
  return <EasingEditor value={easing} onValueChange={setEasing} className="max-w-2xl" />
}
