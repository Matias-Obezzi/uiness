import { BlendIcon, RotateCwIcon } from 'lucide-react'
import { useState } from 'react'
import { ScrubInput } from '@/components/ui/scrub-input'

export default function ScrubInputDemo() {
  const [width, setWidth] = useState<number | null>(120)
  const [angle, setAngle] = useState<number | null>(0)
  const [opacity, setOpacity] = useState<number | null>(0.8)
  return (
    <div className="flex flex-col items-center gap-6">
      <div className="flex flex-wrap justify-center gap-2">
        <ScrubInput label="W" value={width} onValueChange={setWidth} min={16} max={240} />
        <ScrubInput
          label={
            <>
              <RotateCwIcon aria-hidden="true" />
              <span className="sr-only">Rotation</span>
            </>
          }
          value={angle}
          onValueChange={setAngle}
          min={-180}
          max={180}
          formatOptions={{ style: 'unit', unit: 'degree', unitDisplay: 'narrow' }}
        />
        <ScrubInput
          label={
            <>
              <BlendIcon aria-hidden="true" />
              <span className="sr-only">Opacity</span>
            </>
          }
          value={opacity}
          onValueChange={setOpacity}
          min={0}
          max={1}
          step={0.01}
          formatOptions={{ style: 'percent' }}
        />
      </div>
      <div className="flex h-60 items-center">
        <div
          aria-hidden="true"
          className="h-16 rounded-md bg-primary"
          style={{ width: width ?? 16, rotate: `${angle ?? 0}deg`, opacity: opacity ?? 1 }}
        />
      </div>
      <p className="text-muted-foreground text-sm">
        Drag a label sideways. Hold Shift for big steps, Alt for small ones.
      </p>
    </div>
  )
}
