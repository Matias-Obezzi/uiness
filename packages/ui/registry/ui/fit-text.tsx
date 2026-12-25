'use client'

import * as React from 'react'
import { cn } from '@/lib/utils'

const useIsoLayoutEffect = typeof window === 'undefined' ? React.useEffect : React.useLayoutEffect

export interface FitTextProps extends React.ComponentProps<'h2'> {
  /** The heading level. Default h2. */
  as?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6'
  /** The text. Each line, split on `\n`, is sized to span the full width. */
  children: string
  /** Smallest font size in pixels. Default 12. */
  min?: number
  /** Largest font size in pixels. Default 480. */
  max?: number
}

// Text width grows in step with font size, so one measurement at this size gives the fit.
const PROBE = 100

/**
 * A heading whose every line fills the width of its container. Each line gets its own font
 * size, measured after mount, on resize and once web fonts load. The server renders a guess
 * from the line's length in container units, so the first paint is close. It stays one real
 * heading: selectable and read as plain text.
 */
function FitText({
  as: Comp = 'h2',
  children,
  min = 12,
  max = 480,
  className,
  ...props
}: FitTextProps) {
  const ref = React.useRef<HTMLHeadingElement>(null)
  const lines = children.split('\n')

  useIsoLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    let width = -1
    const measure = (force: boolean) => {
      const style = getComputedStyle(el)
      const w = el.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
      // Font sizes change the height, never the width: skip the echo from our own writes.
      if (w <= 0 || (w === width && !force)) return
      width = w
      const spans = Array.from(el.children) as HTMLElement[]
      // Write all, read all, write all: two layouts however many lines.
      for (const span of spans) span.style.fontSize = `${PROBE}px`
      const natural = spans.map((span) => span.getBoundingClientRect().width)
      spans.forEach((span, i) => {
        const size = natural[i] ? (w / (natural[i] ?? 1)) * PROBE : max
        // Floored to a tenth of a pixel so rounding never pushes a line past the edge.
        span.style.fontSize = `${Math.floor(Math.min(max, Math.max(min, size)) * 10) / 10}px`
      })
    }
    measure(true)
    const observer = new ResizeObserver(() => measure(false))
    observer.observe(el)
    let live = true
    document.fonts?.ready.then(() => live && measure(true))
    return () => {
      live = false
      observer.disconnect()
    }
  }, [children, min, max])

  return (
    <Comp
      ref={ref}
      data-slot="fit-text"
      className={cn('@container leading-[0.95]', className)}
      {...props}
    >
      {lines.map((line, i) => (
        <React.Fragment
          // biome-ignore lint/suspicious/noArrayIndexKey: lines are positional
          key={i}
        >
          {/* shortcut: a line too long for `min` overflows instead of wrapping; wrap it yourself if that matters. */}
          <span
            data-slot="fit-text-line"
            className="block w-max whitespace-nowrap"
            style={{
              // A first guess from the character count, until the line is measured.
              fontSize: `clamp(${min}px, ${(180 / Math.max(line.length, 1)).toFixed(2)}cqi, ${max}px)`,
            }}
          >
            {line}
          </span>
          {/* Keeps lines apart as words when read or copied; collapses between blocks. */}
          {i < lines.length - 1 && ' '}
        </React.Fragment>
      ))}
    </Comp>
  )
}

export { FitText }
