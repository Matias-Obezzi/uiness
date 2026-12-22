'use client'

import * as React from 'react'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { observeScrollProgress } from '@/hooks/use-scroll-driver'
import { cn } from '@/lib/utils'

/** Ready-made paths with the view box each is drawn in. Each runs left to right where text sits. */
const presets = {
  // Starts at the bottom and goes clockwise, so text centered on it sits upright along the top.
  circle: { d: 'M100 180a80 80 0 1 1 0-160a80 80 0 1 1 0 160', viewBox: '0 0 200 200' },
  wave: { d: 'M0 50C50 0 150 0 200 50S350 100 400 50', viewBox: '0 0 400 100' },
  arc: { d: 'M30 150A190 190 0 0 1 370 150', viewBox: '0 0 400 160' },
}

export interface TextPathProps extends Omit<React.ComponentProps<'svg'>, 'children'> {
  /** The text that runs along the path. */
  children: string
  /** A preset, or path data in the coordinate space of `viewBox`. Default `'circle'`. */
  path?: keyof typeof presets | (string & {})
  /**
   * `static` sits the text centered on the path. `loop` runs it along the path for ever, coming
   * back round at the start. `scroll` moves it along as the page scrolls past. Default `'static'`.
   */
  mode?: 'static' | 'loop' | 'scroll'
  /** Seconds one lap takes in `loop` mode. Default 10. */
  duration?: number
}

/**
 * Text set along an SVG path: a circle, a wave, an arc or any path. It can sit still, run along
 * the path on a loop, or follow the scroll. Screen readers hear the text once, from the label on
 * the SVG; the drawn text, which a loop draws twice, is hidden from them. With reduced motion the
 * text sits still. The text is filled with the current color and its size is in the units of the
 * view box.
 */
function TextPath({
  children,
  path = 'circle',
  mode = 'static',
  duration = 10,
  viewBox,
  className,
  ...props
}: TextPathProps) {
  const id = React.useId()
  const reduced = useReducedMotion()
  const ref = React.useRef<SVGSVGElement>(null)
  const preset = path in presets ? presets[path as keyof typeof presets] : undefined
  const moving = mode !== 'static' && !reduced

  React.useEffect(() => {
    const el = ref.current
    if (mode !== 'scroll' || reduced || !el) return
    return observeScrollProgress(el, { offset: ['start end', 'end start'] }, (progress) => {
      const [lead, trail] = el.querySelectorAll('textPath')
      lead?.setAttribute('startOffset', `${50 + progress * 100}%`)
      trail?.setAttribute('startOffset', `${progress * 100 - 50}%`)
    })
  }, [mode, reduced])

  // The lead copy goes from the middle past the end while the trailing one, a lap behind,
  // comes in at the start, so the text wraps round with no gap.
  const copy = (from: number) => (
    <textPath href={`#${id}`} startOffset={`${from}%`}>
      {children}
      {mode === 'loop' && moving ? (
        <animate
          attributeName="startOffset"
          from={`${from}%`}
          to={`${from + 100}%`}
          dur={`${duration}s`}
          repeatCount="indefinite"
        />
      ) : null}
    </textPath>
  )

  return (
    <svg
      ref={ref}
      role="img"
      aria-label={children}
      viewBox={viewBox ?? preset?.viewBox ?? '0 0 200 200'}
      data-slot="text-path"
      className={cn('w-64 overflow-visible fill-current', className)}
      {...props}
    >
      <defs>
        <path id={id} d={preset?.d ?? path} />
      </defs>
      <text aria-hidden textAnchor="middle" dominantBaseline="middle">
        {copy(50)}
        {moving ? copy(-50) : null}
      </text>
    </svg>
  )
}

export { TextPath }
