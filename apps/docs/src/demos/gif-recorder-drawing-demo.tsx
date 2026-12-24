'use client'

import * as React from 'react'
import { GifRecorder } from '@/components/ui/gif-recorder'

export default function GifRecorderDrawingDemo() {
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const last = React.useRef<{ x: number; y: number } | null>(null)

  const point = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    return {
      x: ((e.clientX - r.left) / r.width) * e.currentTarget.width,
      y: ((e.clientY - r.top) / r.height) * e.currentTarget.height,
    }
  }

  return (
    <GifRecorder canvasRef={canvas} className="max-w-sm" fps={20} fileName="drawing.gif">
      <canvas
        ref={canvas}
        width={640}
        height={360}
        aria-label="Drawing area: press record, then draw with the pointer"
        className="aspect-video w-full touch-none rounded-xl border bg-background text-foreground"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          last.current = point(e)
        }}
        onPointerMove={(e) => {
          const from = last.current
          const ctx = e.currentTarget.getContext('2d')
          if (!from || !ctx) return
          const to = point(e)
          ctx.strokeStyle = getComputedStyle(e.currentTarget).color
          ctx.lineWidth = 6
          ctx.lineCap = 'round'
          ctx.beginPath()
          ctx.moveTo(from.x, from.y)
          ctx.lineTo(to.x, to.y)
          ctx.stroke()
          last.current = to
        }}
        onPointerUp={() => {
          last.current = null
        }}
      />
    </GifRecorder>
  )
}
