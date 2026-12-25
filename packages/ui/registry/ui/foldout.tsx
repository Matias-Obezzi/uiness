'use client'

import * as React from 'react'
import { Button } from '@/components/ui/button'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { useLabels } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface FoldoutLabels {
  /** The button while folded. */
  open: string
  /** The button while unfolded. */
  close: string
}

export const defaultFoldoutLabels: FoldoutLabels = {
  open: 'Unfold',
  close: 'Fold',
}

export interface FoldoutProps extends React.ComponentProps<'div'> {
  /** Unfolded, controlled. */
  open?: boolean
  /** Unfolded at first, uncontrolled. */
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  /** An image to split across the panels, instead of one child per panel. */
  src?: string
  /** What the image shows. */
  alt?: string
  /** How many panels the image is split into. Default 3. */
  panels?: number
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<FoldoutLabels>
}

// Even in and out, so the creases are seen turning rather than snapping flat.
const EASE = 'cubic-bezier(0.65, 0, 0.35, 1)'

/**
 * A strip of panels folded like a paper leaflet: the first panel shows, the rest are
 * accordion-folded behind it with shaded creases. The button unfolds them into a panorama,
 * sideways, or downwards in containers narrower than 32rem. It is a disclosure: folded panels
 * are inert and hidden from assistive tech. Each child is a panel, or pass `src` to split one
 * image across `panels`. Panels are `--foldout-height` tall (16rem); set it with a class.
 * With reduced motion the panels fade in instead of unfolding.
 */
function Foldout({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  src,
  alt = '',
  panels = 3,
  labels: labelsProp,
  className,
  style,
  children,
  ...props
}: FoldoutProps) {
  const reduced = useReducedMotion()
  const labels = useLabels('foldout', defaultFoldoutLabels, labelsProp)
  const id = React.useId()
  const [own, setOwn] = React.useState(defaultOpen)
  const open = openProp ?? own
  const items = src
    ? Array.from({ length: panels }, (_, k) => (
        <img
          // biome-ignore lint/suspicious/noArrayIndexKey: slices are positional
          key={k}
          src={src}
          // One image, described once.
          alt={k === 0 ? alt : ''}
          draggable={false}
          className="absolute top-0 left-[calc(var(--k)*-100%)] h-full w-[calc(var(--n)*100%)] max-w-none object-cover @max-lg:top-[calc(var(--k)*-100%)] @max-lg:left-0 @max-lg:h-[calc(var(--n)*100%)] @max-lg:w-full"
          style={{ '--k': k } as React.CSSProperties}
        />
      ))
    : React.Children.toArray(children)
  const count = items.length

  const toggle = () => {
    if (openProp === undefined) setOwn(!open)
    onOpenChange?.(!open)
  }

  const panel = (k: number): React.ReactNode => {
    if (k >= count) return null
    const nested = k > 0
    // Alternate creases fold back and forth, a little short of flat so the zig-zag shows.
    const fold = open ? 0 : k % 2 ? 160 : -160
    return (
      <div
        data-slot="foldout-panel"
        inert={(nested && !open) || undefined}
        aria-hidden={(nested && !open) || undefined}
        className={cn(
          '[transform-style:preserve-3d]',
          nested
            ? 'absolute top-0 left-full size-full origin-left [transform:rotateY(var(--fold))] @max-lg:top-full @max-lg:left-0 @max-lg:origin-top @max-lg:[transform:rotateX(calc(var(--fold)*-1))]'
            : 'relative h-(--foldout-height) w-[calc(100%/var(--n))] translate-x-(--shift) @max-lg:w-full @max-lg:translate-x-0',
        )}
        style={
          {
            '--fold': reduced ? '0deg' : `${fold}deg`,
            // Closed, the first panel sits in the middle of the space it will unfold into.
            '--shift': open ? '0%' : `${((count - 1) / 2) * 100}%`,
            opacity: reduced && nested && !open ? 0 : 1,
            transition: reduced
              ? 'opacity 300ms ease-out'
              : `transform 900ms ${EASE}, translate 900ms ${EASE}`,
          } as React.CSSProperties
        }
      >
        <div className="relative size-full overflow-hidden bg-card text-card-foreground">
          {items[k]}
          {nested && (
            <span
              aria-hidden
              className="pointer-events-none absolute inset-0 bg-linear-to-r from-black/50 to-black/10 @max-lg:bg-linear-to-b"
              style={{
                opacity: open ? 0 : k % 2 ? 1 : 0.5,
                transition: `opacity 900ms ${EASE}`,
              }}
            />
          )}
        </div>
        {panel(k + 1)}
      </div>
    )
  }

  return (
    <div
      data-slot="foldout"
      data-state={open ? 'open' : 'closed'}
      className={cn(
        '@container flex w-full flex-col items-center gap-4 [--foldout-height:16rem]',
        className,
      )}
      style={{ '--n': count, ...style } as React.CSSProperties}
      {...props}
    >
      <div
        id={id}
        data-slot="foldout-stage"
        className="w-full transition-[height] duration-900 ease-[cubic-bezier(0.65,0,0.35,1)] [perspective:1600px] motion-reduce:transition-none @max-lg:h-[calc(var(--foldout-height)*var(--rows))]"
        style={{ '--rows': open ? count : 1 } as React.CSSProperties}
      >
        {panel(0)}
      </div>
      <Button variant="outline" aria-expanded={open} aria-controls={id} onClick={toggle}>
        {open ? labels.close : labels.open}
      </Button>
    </div>
  )
}

export { Foldout }
