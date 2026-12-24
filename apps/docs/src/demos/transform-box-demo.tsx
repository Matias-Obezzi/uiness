'use client'

import * as React from 'react'
import { TransformBox, type TransformValue } from '@/components/ui/transform-box'

export default function TransformBoxDemo() {
  const [photo, setPhoto] = React.useState<TransformValue>({
    x: 24,
    y: 32,
    width: 180,
    height: 120,
    rotation: -6,
  })

  return (
    <div className="flex w-full max-w-xl flex-col gap-3">
      <div className="relative h-80 w-full overflow-hidden rounded-xl border bg-muted/40">
        <TransformBox value={photo} onValueChange={setPhoto} bounds="parent" defaultSelected>
          <img
            src="/img/gallery-2.png"
            alt="Rolling hills"
            draggable={false}
            className="size-full rounded-md object-cover shadow-md"
          />
        </TransformBox>
        <TransformBox
          defaultValue={{ x: 260, y: 150, width: 150, height: 90, rotation: 8 }}
          bounds="parent"
          lockAspect
        >
          <div className="flex size-full items-center justify-center rounded-md bg-primary p-3 text-center font-semibold text-primary-foreground text-sm shadow-md">
            Keeps its shape
          </div>
        </TransformBox>
      </div>
      <p className="text-muted-foreground text-xs tabular-nums">
        x {Math.round(photo.x)}, y {Math.round(photo.y)}, {Math.round(photo.width)} ×{' '}
        {Math.round(photo.height)}, {Math.round(photo.rotation)}°
      </p>
    </div>
  )
}
