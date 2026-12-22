'use client'

import * as React from 'react'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/utils'

interface HoverImageListContextValue {
  /** Show an image for a row: trailing the pointer at `point`, or beside the row without one. */
  show: (src: string, row: HTMLElement, point?: { x: number; y: number }) => void
  hide: () => void
}

const HoverImageListContext = React.createContext<HoverImageListContextValue | null>(null)

/** How much of the gap to the pointer the image closes each frame. Lower trails further behind. */
const FOLLOW = 0.14
/** Degrees of tilt per pixel per frame of sideways speed, and the most it ever tilts. */
const TILT = 0.4
const MAX_TILT = 12

export interface HoverImageListProps extends React.ComponentProps<'ul'> {
  /** Classes for the box around the list, which the image floats in. */
  className?: string
  /** Classes for the floating image, for its size and shape. */
  imageClassName?: string
}

/**
 * A list of big text rows, a project index for example. Pointing at a row brings up its image,
 * which trails the pointer with a little lag and leans the way it moves; moving to another row
 * cross-fades to that row's image. A row reached with the keyboard shows its image beside it,
 * and on touch screens every row shows its image inline. With reduced motion the image does not
 * follow the pointer: it sits beside the row and swaps without fading.
 */
function HoverImageList({ imageClassName, className, children, ...props }: HoverImageListProps) {
  const ref = React.useRef<HTMLDivElement>(null)
  const floatRef = React.useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const state = React.useRef({
    target: { x: 0, y: 0 },
    at: { x: 0, y: 0 },
    tilt: 0,
    follow: false,
    src: '',
    frame: 0,
    hiddenAt: 0,
  })

  React.useEffect(() => {
    const root = ref.current
    const s = state.current
    if (!root) return
    const move = (e: PointerEvent) => {
      const box = root.getBoundingClientRect()
      s.target = { x: e.clientX - box.left, y: e.clientY - box.top }
    }
    root.addEventListener('pointermove', move)
    return () => {
      root.removeEventListener('pointermove', move)
      cancelAnimationFrame(s.frame)
    }
  }, [])

  const context = React.useMemo<HoverImageListContextValue>(() => {
    const paint = () => {
      const s = state.current
      const el = floatRef.current
      if (!el) return
      el.style.transform = `translate(${s.at.x.toFixed(1)}px, ${s.at.y.toFixed(1)}px) translate(-50%, -50%) rotate(${s.tilt.toFixed(2)}deg)`
    }
    const tick = () => {
      const s = state.current
      const dx = (s.target.x - s.at.x) * FOLLOW
      s.at.x += dx
      s.at.y += (s.target.y - s.at.y) * FOLLOW
      s.tilt += (Math.max(-MAX_TILT, Math.min(MAX_TILT, dx * TILT)) - s.tilt) * 0.2
      paint()
      s.frame = requestAnimationFrame(tick)
    }
    const swap = (src: string) => {
      const el = floatRef.current
      const s = state.current
      if (!el || s.src === src) return
      s.src = src
      const img = document.createElement('img')
      img.src = src
      img.alt = ''
      img.className = 'absolute inset-0 size-full object-cover'
      el.append(img)
      const old = [...el.children].slice(0, -1)
      if (reduced) {
        for (const o of old) o.remove()
        return
      }
      img.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 250, easing: 'ease-out' })
      // The old images stay under the new one until it has faded in, then go.
      setTimeout(() => {
        for (const o of old) o.remove()
      }, 250)
    }
    return {
      show(src, row, point) {
        const root = ref.current
        const el = floatRef.current
        if (!root || !el) return
        const s = state.current
        const box = root.getBoundingClientRect()
        swap(src)
        el.dataset.visible = ''
        s.follow = !!point && !reduced
        if (point) {
          s.target = { x: point.x - box.left, y: point.y - box.top }
          // Start under the pointer rather than flying in from where it was last, unless it
          // is only crossing from one row to the next.
          if (performance.now() - s.hiddenAt > 150) s.at = { ...s.target }
        }
        if (s.follow) {
          if (!s.frame) s.frame = requestAnimationFrame(tick)
          return
        }
        cancelAnimationFrame(s.frame)
        s.frame = 0
        // Just past the end of the title, centred on the row, so the words stay readable.
        const r = row.getBoundingClientRect()
        const title = (row.firstElementChild ?? row).getBoundingClientRect()
        s.at = {
          x: title.right - box.left + 40 + el.offsetWidth / 2,
          y: r.top - box.top + r.height / 2,
        }
        s.tilt = 0
        paint()
      },
      hide() {
        const s = state.current
        const el = floatRef.current
        cancelAnimationFrame(s.frame)
        s.frame = 0
        s.follow = false
        s.hiddenAt = performance.now()
        if (el) delete el.dataset.visible
      },
    }
  }, [reduced])

  return (
    <HoverImageListContext.Provider value={context}>
      <div ref={ref} data-slot="hover-image-list" className={cn('relative', className)}>
        <ul className="flex flex-col" {...props}>
          {children}
        </ul>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 z-10 pointer-coarse:hidden"
        >
          <div
            ref={floatRef}
            data-slot="hover-image-list-image"
            className={cn(
              'aspect-[4/3] w-64 overflow-hidden rounded-lg opacity-0 shadow-xl transition-[opacity,scale] duration-(--duration-normal,200ms) ease-out [scale:0.85] data-visible:opacity-100 data-visible:[scale:1] motion-reduce:transition-none',
              imageClassName,
            )}
          />
        </div>
      </div>
    </HoverImageListContext.Provider>
  )
}

export interface HoverImageListItemProps extends React.ComponentProps<'a'> {
  /** The image shown for this row. */
  image: string
  /** Small text at the end of the row: a year, a client, a role. */
  meta?: React.ReactNode
}

/** One row of a `HoverImageList`: a link with big text and its image. */
function HoverImageListItem({
  image,
  meta,
  className,
  children,
  onPointerEnter,
  onPointerLeave,
  onFocus,
  onBlur,
  ...props
}: HoverImageListItemProps) {
  const ctx = React.useContext(HoverImageListContext)
  return (
    <li data-slot="hover-image-list-item" className="border-b">
      {/* biome-ignore lint/a11y/noStaticElementInteractions: a link, its href comes in with the props */}
      <a
        className={cn(
          'group/row flex flex-wrap items-baseline justify-between gap-x-6 gap-y-3 py-6 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
          className,
        )}
        onPointerEnter={(e) => {
          onPointerEnter?.(e)
          if (e.pointerType !== 'touch')
            ctx?.show(image, e.currentTarget, { x: e.clientX, y: e.clientY })
        }}
        onPointerLeave={(e) => {
          onPointerLeave?.(e)
          if (e.pointerType !== 'touch') ctx?.hide()
        }}
        onFocus={(e) => {
          onFocus?.(e)
          if (e.currentTarget.matches(':focus-visible')) ctx?.show(image, e.currentTarget)
        }}
        onBlur={(e) => {
          onBlur?.(e)
          ctx?.hide()
        }}
        {...props}
      >
        <span className="font-semibold text-3xl tracking-tight underline decoration-2 decoration-transparent underline-offset-8 transition-[translate,text-decoration-color] duration-(--duration-normal,200ms) group-hover/row:translate-x-3 group-hover/row:decoration-current group-focus-visible/row:translate-x-3 group-focus-visible/row:decoration-current motion-reduce:transition-none sm:text-5xl">
          {children}
        </span>
        {meta ? <span className="text-muted-foreground text-sm">{meta}</span> : null}
        <img
          src={image}
          alt=""
          loading="lazy"
          className="hidden aspect-[4/3] w-full rounded-lg object-cover pointer-coarse:block"
        />
      </a>
    </li>
  )
}

export { HoverImageList, HoverImageListItem }
