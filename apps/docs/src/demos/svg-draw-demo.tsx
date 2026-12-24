import { Heart, Rocket, RotateCcw, Sparkles } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { SvgDraw } from '@/components/ui/svg-draw'

export default function SvgDrawDemo() {
  const [run, setRun] = React.useState(0)
  return (
    <div className="flex w-full flex-col items-center gap-6 p-6">
      {/* A new key mounts it again, which draws it again. */}
      <div key={run} className="flex flex-wrap items-center justify-center gap-10">
        <SvgDraw trigger="mount" duration={1.6} stagger={0.4} className="text-primary">
          <svg
            role="img"
            aria-label="Mountains under the sun"
            viewBox="0 0 120 80"
            className="w-40"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M5 70H115" />
            <path d="M8 70L38 30L52 48L72 20L112 70" />
            <circle cx="96" cy="22" r="8" fill="currentColor" fillOpacity={0.25} />
          </svg>
        </SvgDraw>
        <SvgDraw trigger="mount" duration={2.4} stagger={0.6} easing="ease-out">
          <svg
            role="img"
            aria-label="Signature"
            viewBox="0 0 150 80"
            className="w-44"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M10 50C20 10 35 10 30 45S45 70 55 35S70 20 75 45S90 60 100 30L110 45C115 55 130 50 140 35" />
            <path d="M15 64C50 58 100 68 145 60" />
          </svg>
        </SvgDraw>
        <SvgDraw
          trigger="mount"
          duration={1}
          stagger={0.12}
          className="flex gap-4 text-muted-foreground [&_svg]:size-8"
        >
          <Heart aria-hidden />
          <Rocket aria-hidden />
          <Sparkles aria-hidden />
        </SvgDraw>
      </div>
      <Button variant="outline" size="sm" onClick={() => setRun((n) => n + 1)}>
        <RotateCcw aria-hidden />
        Replay
      </Button>
    </div>
  )
}
