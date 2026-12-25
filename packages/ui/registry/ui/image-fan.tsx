'use client'

import * as React from 'react'
import { useClickOutside } from '@/hooks/use-click-outside'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { useLabels } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface ImageFanLabels {
  /** Name of the group when no `aria-label` is given. */
  group: string
}

export const defaultImageFanLabels: ImageFanLabels = {
  group: 'Photos',
}

export interface ImageFanImage {
  src: string
  /** What the photo shows. Also the name of its button. */
  alt: string
}

export interface ImageFanProps extends Omit<React.ComponentProps<'div'>, 'onSelect'> {
  /** The photos, bottom of the pile first. Three to seven look best. */
  images: ImageFanImage[]
  /** The photo on top of the pile, controlled. */
  selected?: number
  /** The photo on top of the pile at first, uncontrolled. Default the last one. */
  defaultSelected?: number
  /** Called with the index of the photo that was picked. */
  onSelect?: (index: number) => void
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<ImageFanLabels>
}

// A tidy pile still looks hand-placed: fixed tilts, so the server and client agree.
const TILTS = [-6, 4, -2, 7, -4, 3, -7]

/**
 * Photos resting in a loose pile that fan out into an arc when pointed at, focused from the
 * keyboard, or tapped on a touch screen (tap again outside to close). Each photo is a button:
 * picking one calls `onSelect` and puts it on top of the pile. The arc is narrower in small
 * containers. With reduced motion the fan opens and closes without moving in between.
 */
function ImageFan({
  images,
  selected: selectedProp,
  defaultSelected,
  onSelect,
  labels: labelsProp,
  className,
  onPointerEnter,
  onPointerLeave,
  onPointerDown,
  onFocus,
  onBlur,
  ...props
}: ImageFanProps) {
  const ref = React.useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const labels = useLabels('image-fan', defaultImageFanLabels, labelsProp)
  const count = images.length
  const [own, setOwn] = React.useState(defaultSelected ?? count - 1)
  const selected = selectedProp ?? own
  const [hovered, setHovered] = React.useState(false)
  const [focused, setFocused] = React.useState(false)
  const [tapped, setTapped] = React.useState(false)
  const pointer = React.useRef('')
  const open = hovered || focused || tapped

  useClickOutside(ref, () => setTapped(false))

  const pick = (index: number) => {
    if (selectedProp === undefined) setOwn(index)
    onSelect?.(index)
  }

  const click = (index: number) => {
    // A tap on the closed pile opens it; a tap on an open fan picks a photo and closes it.
    if (pointer.current !== 'mouse' && pointer.current !== '' && !open) {
      setTapped(true)
      return
    }
    pick(index)
    setTapped(false)
  }

  const mid = (count - 1) / 2
  const step = `calc(var(--image-fan-arc) / ${Math.max(count - 1, 1)})`

  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset would bring its own box model
    <div
      ref={ref}
      role="group"
      aria-label={props['aria-label'] ?? labels.group}
      data-slot="image-fan"
      data-state={open ? 'open' : 'closed'}
      className={cn('@container flex w-full justify-center py-10', className)}
      onPointerEnter={(e) => {
        onPointerEnter?.(e)
        if (e.pointerType === 'mouse') setHovered(true)
      }}
      onPointerLeave={(e) => {
        onPointerLeave?.(e)
        if (e.pointerType === 'mouse') setHovered(false)
      }}
      onPointerDown={(e) => {
        onPointerDown?.(e)
        pointer.current = e.pointerType
      }}
      onFocus={(e) => {
        onFocus?.(e)
        // Focus from the keyboard opens the fan; focus from a press leaves that to the press.
        if (!pointer.current) setFocused(true)
      }}
      onBlur={(e) => {
        onBlur?.(e)
        pointer.current = ''
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false)
      }}
      onKeyDown={() => {
        pointer.current = ''
      }}
      {...props}
    >
      <div className="grid w-24 [--image-fan-arc:32deg] @lg:w-32 @lg:[--image-fan-arc:44deg] @3xl:w-40 @3xl:[--image-fan-arc:56deg]">
        {images.map((image, i) => {
          const top = i === selected
          const angle = open ? `calc(${i - mid} * ${step})` : '0deg'
          const tilt = open || top ? 0 : (TILTS[i % TILTS.length] ?? 0)
          return (
            <button
              // biome-ignore lint/suspicious/noArrayIndexKey: photos are positional
              key={i}
              type="button"
              aria-pressed={top}
              data-slot="image-fan-item"
              className="relative aspect-4/5 overflow-hidden rounded-xl border-4 border-card bg-muted shadow-lg outline-none [--lift:0px] [grid-area:1/1] z-(--z) hover:z-50 hover:[--lift:14px] focus-visible:z-50 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:[--lift:14px]"
              style={
                {
                  '--z': top ? count + 1 : i + 1,
                  // Turning about a point well below the card swings it along an arc.
                  transform: `translateY(220%) rotate(${angle}) translateY(-220%) rotate(${tilt}deg) translateY(calc(var(--lift) * -1))`,
                  transition: reduced
                    ? 'none'
                    : `transform 550ms cubic-bezier(0.34, 1.45, 0.64, 1) ${open ? i * 25 : 0}ms`,
                } as React.CSSProperties
              }
              onClick={() => click(i)}
            >
              <img
                src={image.src}
                alt={image.alt}
                draggable={false}
                className="size-full select-none object-cover"
              />
            </button>
          )
        })}
      </div>
    </div>
  )
}

export { ImageFan }
