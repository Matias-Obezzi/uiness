import { useState } from 'react'
import { GradientPicker, type GradientValue } from '@/components/ui/gradient-picker'

export default function GradientPickerDemo() {
  const [gradient, setGradient] = useState<GradientValue>({
    type: 'linear',
    angle: 135,
    center: { x: 50, y: 50 },
    space: 'oklch',
    stops: [
      { color: '#f97316', position: 0 },
      { color: '#ec4899', position: 50 },
      { color: '#8b5cf6', position: 100 },
    ],
  })
  return <GradientPicker value={gradient} onValueChange={setGradient} className="max-w-2xl" />
}
