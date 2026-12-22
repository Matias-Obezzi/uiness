'use client'

import * as React from 'react'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { useLabels } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface CoverFlowLabels {
  /** Name of the carousel when no `aria-label` is given. */
  region: string
  /** What the carousel is announced as. */
  carousel: string
  /** What each item is announced as. */
  slide: string
  /** Name of each item, also read out when the centered one changes. */
  position: (index: number, count: number) => string
}

export const defaultCoverFlowLabels: CoverFlowLabels = {
  region: 'Cover flow',
  carousel: 'carousel',
  slide: 'slide',
  position: (index, count) => `${index} of ${count}`,
}

export interface CoverFlowProps extends React.ComponentProps<'section'> {
  /** Degrees the items beside the centered one turn away. Default 50. */
  angle?: number
  /** Pixels the items beside the centered one sink back. Default 120. */
  depth?: number
  /** Percent of an item's width between neighbors on each side. Default 30. */
  spacing?: number
  /** Items shown on each side of the centered one. Default 3. */
  visible?: number
  /** Mirror each item on the floor below it. Leave room under the carousel for it. */
  reflection?: boolean
  /** Milliseconds an item takes to move into place. Default 500. */
  duration?: number
  /** Called with the index of the item that comes to the center. */
  onIndexChange?: (index: number) => void
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<CoverFlowLabels>
}

type Drag = {
  x: number
  from: number
  step: number
  moved: boolean
  t: number
  p: number
  v: number
}

/**
 * A row of items where the centered one faces forward and the rest turn away in perspective.
 * Drag or swipe it (a flick carries on and snaps to the nearest item), scroll it sideways with a
 * wheel or trackpad, use the arrow keys, Home and End while it has focus, or click an item to
 * bring it to the center. Only the centered item is exposed to assistive tech, and the new one is
 * read out when it changes. With reduced motion the items lie flat and simply slide.
 */
function CoverFlow({
  angle = 50,
  depth = 120,
  spacing = 30,
  visible = 3,
  reflection = false,
  duration = 500,
  onIndexChange,
  labels: labelsProp,
  className,
  children,
  onKeyDown,
  onPointerDown,
  onClickCapture,
  ...props
}: CoverFlowProps) {
  const ref = React.useRef<HTMLElement>(null)
  const reduced = useReducedMotion()
  const labels = useLabels('cover-flow', defaultCoverFlowLabels, labelsProp)
  const items = React.Children.toArray(children)
  const count = items.length
  const [selected, setSelected] = React.useState(0)
  const index = Math.max(0, Math.min(selected, count - 1))
  // Where the row sits, in items, while a finger or the mouse holds it. Null when it rests.
  const [held, setHeld] = React.useState<number | null>(null)
  // Nothing is announced until the reader moves it, so the page does not talk on load.
  const [moved, setMoved] = React.useState(false)
  const drag = React.useRef<Drag | null>(null)
  const dragged = React.useRef(false)

  // The latest onIndexChange and go, for the wheel listener that is added once.
  const changeRef = React.useRef(onIndexChange)
  const go = (next: number) => {
    const n = Math.max(0, Math.min(count - 1, next))
    setMoved(true)
    if (n === index) return
    setSelected(n)
    changeRef.current?.(n)
  }
  const goRef = React.useRef(go)
  React.useLayoutEffect(() => {
    changeRef.current = onIndexChange
    goRef.current = go
  })

  // A native listener: React's wheel handler is passive and could not keep the page from moving.
  React.useEffect(() => {
    const el = ref.current
    if (!el) return
    let sum = 0
    const onWheel = (e: WheelEvent) => {
      // Sideways only, or Shift with a plain wheel: a vertical wheel keeps scrolling the page.
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.shiftKey ? e.deltaY : 0
      if (!d) return
      e.preventDefault()
      sum += d
      if (Math.abs(sum) < 40) return
      goRef.current(index + Math.sign(sum))
      sum = 0
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [index])

  const pointerDown = (e: React.PointerEvent<HTMLElement>) => {
    onPointerDown?.(e)
    dragged.current = false
    if (e.button !== 0 || count < 2) return
    const item = ref.current?.querySelector<HTMLElement>('[data-slot="cover-flow-item"]')
    // Half an item's width of drag moves the row by one.
    const step = (item?.offsetWidth || 200) / 2
    drag.current = { x: e.clientX, from: index, step, moved: false, t: e.timeStamp, p: index, v: 0 }
  }

  const pointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const d = drag.current
    if (!d) return
    const dx = e.clientX - d.x
    if (!d.moved) {
      if (Math.abs(dx) < 5) return
      d.moved = true
      // Only once it is a drag: captured from the press, a click on an item would land on the row.
      e.currentTarget.setPointerCapture?.(e.pointerId)
    }
    let p = d.from - dx / d.step
    // Past either end the row gives a little, then resists.
    if (p < 0) p /= 3
    else if (p > count - 1) p = count - 1 + (p - count + 1) / 3
    const dt = e.timeStamp - d.t
    if (dt > 0) d.v = 0.8 * ((p - d.p) / dt) + 0.2 * d.v
    d.t = e.timeStamp
    d.p = p
    setHeld(p)
  }

  const pointerUp = (e: React.PointerEvent<HTMLElement>) => {
    const d = drag.current
    drag.current = null
    if (!d?.moved) return
    dragged.current = true
    setHeld(null)
    // A row held still before letting go stops where it is.
    const v = e.timeStamp - d.t > 100 ? 0 : d.v
    // A flick carries on as far as it would go in 200ms at the speed it was let go.
    go(Math.round(d.p + v * 200))
  }

  const keyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    onKeyDown?.(e)
    if (e.defaultPrevented) return
    const next = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: count - 1 }[e.key]
    if (next === undefined) return
    e.preventDefault()
    go(next)
  }

  const at = held ?? index
  const transition =
    held === null
      ? `transform ${duration}ms var(--easing-emphasized, cubic-bezier(0.16, 1, 0.3, 1)), opacity ${duration}ms ease-out`
      : 'none'

  return (
    <section
      ref={ref}
      aria-roledescription={labels.carousel}
      aria-label={props['aria-label'] ?? labels.region}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: the row takes focus so the arrow keys can move it
      tabIndex={0}
      data-slot="cover-flow"
      className={cn(
        // Perspective without preserve-3d: items keep a shared vanishing point but stack by z-index.
        'relative grid touch-pan-y select-none items-center justify-items-center overflow-hidden rounded-xl py-8 outline-none [perspective:1200px] focus-visible:ring-[3px] focus-visible:ring-ring/50',
        className,
      )}
      onKeyDown={keyDown}
      onPointerDown={pointerDown}
      onPointerMove={pointerMove}
      onPointerUp={pointerUp}
      onPointerCancel={pointerUp}
      onClickCapture={(e) => {
        onClickCapture?.(e)
        // The click that ends a drag must not also pick an item.
        if (!dragged.current) return
        dragged.current = false
        e.preventDefault()
        e.stopPropagation()
      }}
      onDragStart={(e) => e.preventDefault()}
      {...props}
    >
      {items.map((item, i) => {
        const d = i - at
        const away = Math.abs(d)
        const side = Math.sign(d)
        const near = Math.min(away, 1)
        const active = i === index
        const shown = away <= visible + 0.5
        const transform = reduced
          ? `translateX(${d * 105}%)`
          : `translateX(${side * (near * (50 + spacing) + Math.max(away - 1, 0) * spacing)}%) translateZ(${-near * depth}px) rotateY(${-side * near * angle}deg)`
        return (
          // biome-ignore lint/a11y/useSemanticElements: a fieldset would bring its own box model
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: items are positional
            key={i}
            role="group"
            aria-roledescription={labels.slide}
            aria-label={labels.position(i + 1, count)}
            aria-hidden={!active || undefined}
            data-slot="cover-flow-item"
            data-state={active ? 'active' : 'inactive'}
            className={cn(
              '[grid-area:1/1]',
              !active && 'cursor-pointer',
              !shown && 'pointer-events-none',
            )}
            style={{
              transform,
              zIndex: count - Math.round(away * 2),
              opacity: Math.max(0, Math.min(1, visible + 1 - away)),
              transition,
              WebkitBoxReflect: reflection
                ? 'below 4px linear-gradient(transparent 60%, rgb(0 0 0 / 0.3))'
                : undefined,
            }}
            onClick={active ? undefined : () => go(i)}
          >
            {/* Inert, not just hidden: links and buttons in items off center are out of the tab order. */}
            <div inert={!active || undefined}>{item}</div>
          </div>
        )
      })}
      <span data-slot="cover-flow-status" className="sr-only" aria-live="polite" aria-atomic>
        {moved && count > 1 ? labels.position(index + 1, count) : null}
      </span>
    </section>
  )
}

export { CoverFlow }
