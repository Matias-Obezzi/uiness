'use client'

import * as React from 'react'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/utils'

/** How strongly a letter `distance` pixels from the pointer responds, 1 under it to 0 at `radius`. */
export function proximity(distance: number, radius: number) {
  const t = Math.max(0, 1 - distance / radius)
  return t * t * (3 - 2 * t)
}

export interface VariableTextProps extends Omit<React.ComponentProps<'span'>, 'children'> {
  /** The words. */
  text: string
  /** How far from the pointer a letter still responds, in pixels. Default 120. */
  radius?: number
  /** The `wght` axis at rest and under the pointer. Default `[400, 900]`. */
  weight?: [number, number]
  /** The `wdth` axis at rest and under the pointer. Fonts without it ignore it. Default `[100, 125]`. */
  width?: [number, number]
}

/**
 * Text whose letters swell toward the pointer: each grows bolder and wider along the font's
 * variable axes, and lifts a little, the closer the pointer comes. A font with no weight axis
 * scales its letters up instead. Screen readers read the text once, as plain words; with
 * reduced motion it stays still. The pointer is followed without re-rendering React.
 */
function VariableText({
  text,
  radius = 120,
  weight = [400, 900],
  width = [100, 125],
  className,
  ...props
}: VariableTextProps) {
  const reduced = useReducedMotion()
  const root = React.useRef<HTMLSpanElement>(null)
  const letters = React.useRef<(HTMLSpanElement | null)[]>([])
  const [wMin, wMax] = weight
  const [dMin, dMax] = width
  const rest = `'wght' ${wMin}, 'wdth' ${dMin}`

  React.useEffect(() => {
    const el = root.current
    if (reduced || !el) return
    // The same array all along: the letter refs fill it in place.
    const list = letters.current
    let variable = true
    let frame = 0
    let active = false
    let point = { x: 0, y: 0 }

    // A static font ignores the axes, so the same word comes out the same width at both ends.
    // shortcut: a variable font drawn at one width for every weight also passes as static; it then
    // scales up as well as thickening, which still reads fine. Compare glyph ink if that matters.
    const probe = document.createElement('span')
    probe.textContent = 'Hamburgefonstiv'
    probe.style.cssText = 'position:absolute;visibility:hidden;white-space:pre;pointer-events:none'
    const check = () => {
      if (!probe.isConnected) return
      probe.style.fontVariationSettings = rest
      const narrow = probe.getBoundingClientRect().width
      probe.style.fontVariationSettings = `'wght' ${wMax}, 'wdth' ${dMax}`
      variable = Math.abs(probe.getBoundingClientRect().width - narrow) > 0.5
    }
    el.append(probe)
    check()
    // A web font may still be loading, and the fallback font measured in its place.
    document.fonts?.ready.then(check)

    const paint = () => {
      frame = 0
      const box = el.getBoundingClientRect()
      const near =
        point.x > box.left - radius &&
        point.x < box.right + radius &&
        point.y > box.top - radius &&
        point.y < box.bottom + radius
      if (!near && !active) return
      active = near
      // Read every box first, then write, so the page lays out once per frame.
      const strength = list.map((letter) => {
        if (!letter || !near) return 0
        const r = letter.getBoundingClientRect()
        return proximity(
          Math.hypot(point.x - (r.left + r.width / 2), point.y - (r.top + r.height / 2)),
          radius,
        )
      })
      list.forEach((letter, i) => {
        if (!letter) return
        const t = strength[i] ?? 0
        const grow = variable ? 0.06 : 0.35
        // Set even when the font looks static: a static font ignores it.
        letter.style.fontVariationSettings = `'wght' ${wMin + (wMax - wMin) * t}, 'wdth' ${dMin + (dMax - dMin) * t}`
        letter.style.transform = t
          ? `translateY(${(-0.12 * t).toFixed(3)}em) scale(${(1 + grow * t).toFixed(3)})`
          : ''
      })
    }
    const move = (event: PointerEvent) => {
      point = { x: event.clientX, y: event.clientY }
      if (!frame) frame = requestAnimationFrame(paint)
    }
    window.addEventListener('pointermove', move, { passive: true })
    return () => {
      window.removeEventListener('pointermove', move)
      cancelAnimationFrame(frame)
      probe.remove()
      for (const letter of list) {
        if (!letter) continue
        letter.style.transform = ''
        letter.style.fontVariationSettings = rest
      }
    }
  }, [reduced, radius, rest, wMin, wMax, dMin, dMax])

  // Each word with the index of its first letter, so every letter has a slot in `letters`.
  const words: { word: string; start: number }[] = []
  let count = 0
  for (const word of text.split(/(\s+)/)) {
    words.push({ word, start: count })
    if (word.trim()) count += [...word].length
  }
  return (
    <span ref={root} data-slot="variable-text" className={cn('relative', className)} {...props}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {words.map(({ word, start }) =>
          word.trim() ? (
            // Letters of one word stay on one line together.
            <span key={start} className="inline-block whitespace-nowrap">
              {[...word].map((char, j) => (
                <span
                  // biome-ignore lint/suspicious/noArrayIndexKey: letters are positional
                  key={j}
                  ref={(letter) => {
                    letters.current[start + j] = letter
                  }}
                  className="inline-block origin-bottom transition-[font-variation-settings,transform] duration-(--duration-fast,150ms) ease-out"
                  style={{ fontVariationSettings: rest }}
                >
                  {char}
                </span>
              ))}
            </span>
          ) : (
            word
          ),
        )}
      </span>
    </span>
  )
}

export { VariableText }
