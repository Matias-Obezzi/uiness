'use client'

import * as React from 'react'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/utils'

/** How far a hover lifts the corner, as a share of width plus height. */
const HOVER_PEEL = 0.12
const STIFFNESS = 320
const DAMPING = 18
/** Far enough past every edge that clip paths built from it never cut the sticker. */
const FAR = 5000

/**
 * A white die-cut border that hugs the shape of the content, transparent parts of an image
 * included: four hard shadows, each one pushing the outline out a few pixels more.
 */
const dieCut =
  'drop-shadow(3px 0 0 #fff) drop-shadow(-3px 0 0 #fff) drop-shadow(0 3px 0 #fff) drop-shadow(0 -3px 0 #fff)'

/**
 * Where the fold line sits when the bottom right corner is dragged to (x, y), measured as x + y
 * along the line: the fold runs at 45 degrees, halfway between the corner and the pointer. It
 * stops halfway across the sticker, where the flap covers what is left.
 */
export function foldAt(x: number, y: number, width: number, height: number) {
  const full = width + height
  return Math.min(full, Math.max(full / 2, (x + y + full) / 2))
}

export type StickerPeelProps = React.ComponentProps<'div'>

/**
 * A sticker: any image or content with a white die-cut border and a soft shadow. Hovering
 * lifts its bottom right corner a little, and dragging peels it back to show the paper behind,
 * which springs back flat when let go. The flap is the content drawn a second time as a white
 * silhouette and mirrored across the fold, so it keeps the sticker's shape. On touch screens
 * drag from the corner; the rest of the sticker still scrolls the page. The peel is decoration:
 * the content keeps its own meaning, and the mirrored copy is hidden from screen readers. With
 * reduced motion it stays flat and only lifts a little on hover.
 */
function StickerPeel({ className, style, children, ...props }: StickerPeelProps) {
  const ref = React.useRef<HTMLDivElement>(null)
  const frontRef = React.useRef<HTMLDivElement>(null)
  const flapRef = React.useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()

  React.useEffect(() => {
    const el = ref.current
    const front = frontRef.current
    const flap = flapRef.current
    if (!el || !front || !flap || reduced) return
    const full = () => el.offsetWidth + el.offsetHeight
    // Past the corner, border included: a fold here shows nothing.
    const rest = () => full() + 12
    let fold = 0
    let speed = 0
    let target = 0
    let resting = true
    let frame = 0
    let last = 0
    let drag: number | null = null
    let hover = false

    const paint = () => {
      if (resting) {
        front.style.clipPath = ''
        flap.style.display = ''
        return
      }
      const f = `${fold.toFixed(1)}px`
      front.style.clipPath = `polygon(-${FAR}px -${FAR}px, calc(${f} + ${FAR}px) -${FAR}px, -${FAR}px calc(${f} + ${FAR}px))`
      flap.style.clipPath = `polygon(${FAR}px ${FAR}px, ${FAR}px calc(${f} - ${FAR}px), calc(${f} - ${FAR}px) ${FAR}px)`
      // Mirror across the line x + y = fold: (x, y) lands on (fold - y, fold - x).
      flap.style.transform = `translate(${f}, ${f}) matrix(0, -1, -1, 0, 0, 0)`
      flap.style.display = 'block'
    }
    const tick = (now: number) => {
      const dt = Math.min(0.032, (now - last) / 1000)
      last = now
      speed += (STIFFNESS * (target - fold) - DAMPING * speed) * dt
      fold += speed * dt
      if (Math.abs(target - fold) < 0.5 && Math.abs(speed) < 10) {
        fold = target
        speed = 0
        frame = 0
        resting = target >= rest()
      } else frame = requestAnimationFrame(tick)
      paint()
    }
    const go = (to: number) => {
      if (resting) fold = rest()
      resting = false
      target = to
      if (frame) return
      last = performance.now()
      frame = requestAnimationFrame(tick)
    }
    const settle = () => go(hover ? full() * (1 - HOVER_PEEL) : rest())

    const enter = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      hover = true
      if (drag === null) settle()
    }
    const leave = () => {
      hover = false
      if (drag === null) settle()
    }
    const move = (e: PointerEvent) => {
      // Once captured, events land on the sticker itself, and their offsets are in its own
      // frame: right even when it, or something around it, is rotated.
      if (drag !== e.pointerId || e.target !== el) return
      cancelAnimationFrame(frame)
      frame = 0
      resting = false
      speed = 0
      fold = target = foldAt(e.offsetX, e.offsetY, el.offsetWidth, el.offsetHeight)
      paint()
    }
    const down = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return
      // A finger anywhere but the corner is scrolling the page, not peeling.
      const handle = (e.target as Element).closest('[data-slot=sticker-peel-handle]')
      if (e.pointerType === 'touch' && !handle) return
      el.setPointerCapture?.(e.pointerId)
      drag = e.pointerId
    }
    const stopDrag = (e: Event) => e.preventDefault()
    const up = (e: PointerEvent) => {
      if (drag !== e.pointerId) return
      drag = null
      settle()
    }

    el.addEventListener('pointerenter', enter)
    el.addEventListener('pointerleave', leave)
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', up)
    // A dragged image would carry itself off instead of peeling.
    el.addEventListener('dragstart', stopDrag)
    return () => {
      cancelAnimationFrame(frame)
      el.removeEventListener('pointerenter', enter)
      el.removeEventListener('pointerleave', leave)
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
      el.removeEventListener('dragstart', stopDrag)
      resting = true
      paint()
    }
  }, [reduced])

  return (
    <div
      ref={ref}
      data-slot="sticker-peel"
      className={cn(
        'relative inline-block w-fit select-none [filter:drop-shadow(0_4px_6px_rgb(0_0_0/0.25))]',
        reduced
          ? 'transition-[translate,filter] duration-(--duration-normal,200ms) hover:-translate-y-1 hover:[filter:drop-shadow(0_10px_12px_rgb(0_0_0/0.25))]'
          : 'cursor-grab active:cursor-grabbing',
        className,
      )}
      style={style}
      {...props}
    >
      <div ref={frontRef} data-slot="sticker-peel-front" style={{ filter: dieCut }}>
        {children}
      </div>
      <div
        ref={flapRef}
        aria-hidden="true"
        inert
        data-slot="sticker-peel-back"
        className="pointer-events-none absolute inset-0 hidden origin-top-left"
        // The paper behind: the content as a white silhouette, a shade darker than the border.
        style={{ filter: `brightness(0) invert(1) ${dieCut} brightness(0.92)` }}
      >
        {children}
      </div>
      {!reduced && (
        <span
          aria-hidden="true"
          data-slot="sticker-peel-handle"
          className="absolute right-0 bottom-0 size-[max(44px,35%)] touch-none"
        />
      )}
    </div>
  )
}

export { StickerPeel }
