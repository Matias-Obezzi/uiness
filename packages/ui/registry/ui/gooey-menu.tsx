'use client'

import { PlusIcon } from 'lucide-react'
import * as React from 'react'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { useLabels } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface GooeyMenuItem {
  id: string
  /** Read out by screen readers and shown as a tooltip. */
  label: string
  icon: React.ReactNode
}

export interface GooeyMenuLabels {
  /** The name of the round button that opens the menu. */
  trigger: string
}

export const defaultGooeyMenuLabels: GooeyMenuLabels = {
  trigger: 'Actions',
}

export interface GooeyMenuProps extends Omit<React.ComponentProps<'div'>, 'onSelect'> {
  items: GooeyMenuItem[]
  onSelect: (id: string) => void
  /** Fan the actions out in a half circle above the button, or stack them straight up. Default radial. */
  layout?: 'radial' | 'linear'
  /** The icon on the button. It turns an eighth of a turn while open. Default a plus. */
  icon?: React.ReactNode
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<GooeyMenuLabels>
}

/** Pixels from the button's centre to each action: the fan's radius, or the step between stacked ones. */
const RADIUS = 84
const STEP = 60
const springy = 'linear(0, 0.4 20%, 1.1 50%, 0.96 70%, 1)'

/** Where each action rests, from the button's centre: a half circle left to right, or a column. */
export function gooeyOffsets(count: number, layout: 'radial' | 'linear') {
  return Array.from({ length: count }, (_, i) => {
    if (layout === 'linear') return { x: 0, y: -(i + 1) * STEP }
    const angle = count === 1 ? Math.PI / 2 : Math.PI - (i * Math.PI) / (count - 1)
    return { x: Math.round(Math.cos(angle) * RADIUS), y: -Math.round(Math.sin(angle) * RADIUS) }
  })
}

/**
 * A round action button that opens into a few more, which pull out of it like drops of liquid
 * and spring into place. The liquid is an SVG filter: blur the blobs together, then sharpen the
 * blur's edge back, so blobs close to each other merge. Only plain coloured circles go through
 * it; the icons sit on a layer above, so they stay crisp. It is a menu button: the arrows move
 * between the actions, Escape and Tab close it. With reduced motion there is no liquid and the
 * actions fade in where they rest.
 */
function GooeyMenu({
  items,
  onSelect,
  layout = 'radial',
  icon,
  labels: labelsProp,
  className,
  ...props
}: GooeyMenuProps) {
  const labels = useLabels('gooey-menu', defaultGooeyMenuLabels, labelsProp)
  const reduced = useReducedMotion()
  const [open, setOpen] = React.useState(false)
  const root = React.useRef<HTMLDivElement>(null)
  const trigger = React.useRef<HTMLButtonElement>(null)
  const menu = React.useRef<HTMLDivElement>(null)
  const id = React.useId()
  const filterId = `${id}-goo`
  const offsets = gooeyOffsets(items.length, layout)
  // The goo layer must hold every blob: a filter paints nothing outside its element's box.
  const reach = (layout === 'linear' ? items.length * STEP : RADIUS) + 48

  const focusItem = (index: number) => {
    const list = menu.current?.querySelectorAll<HTMLElement>('[role=menuitem]')
    if (!list?.length) return
    list[(index + list.length) % list.length]?.focus()
  }

  const show = (index: number) => {
    setOpen(true)
    // The menu is inert until the render that opens it, so focus moves on the next frame.
    requestAnimationFrame(() => focusItem(index))
  }

  const close = (refocus: boolean) => {
    setOpen(false)
    if (refocus) trigger.current?.focus()
  }

  React.useEffect(() => {
    if (!open) return
    const down = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', down)
    return () => document.removeEventListener('pointerdown', down)
  }, [open])

  const blob = 'absolute top-1/2 left-1/2 -mt-6 -ml-6 size-12 rounded-full'
  const place = (i: number) => {
    const o = offsets[i] ?? { x: 0, y: 0 }
    const out = open || reduced
    return {
      transform: out ? `translate(${o.x}px, ${o.y}px)` : 'translate(0, 0) scale(0.5)',
      transitionDelay: reduced ? '0ms' : `${(open ? i : items.length - 1 - i) * 40}ms`,
      transitionTimingFunction: open ? springy : 'ease-in',
    }
  }
  const motion = reduced
    ? 'transition-opacity duration-(--duration-normal,200ms)'
    : 'transition-[transform,opacity] duration-(--duration-slow,500ms)'

  return (
    <div
      ref={root}
      data-slot="gooey-menu"
      data-state={open ? 'open' : 'closed'}
      className={cn('relative inline-grid size-14 place-items-center', className)}
      {...props}
    >
      <svg aria-hidden="true" className="absolute size-0">
        <filter id={filterId} colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceGraphic" stdDeviation="8" result="blur" />
          <feColorMatrix in="blur" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -9" />
        </filter>
      </svg>
      <div
        aria-hidden="true"
        data-slot="gooey-menu-goo"
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-1/2 text-primary"
        style={{
          width: reach * 2,
          height: reach * 2,
          filter: reduced ? undefined : `url(#${filterId})`,
        }}
      >
        {items.map((item, i) => (
          <span
            key={item.id}
            className={cn(blob, motion, 'bg-current', !open && 'opacity-0')}
            style={place(i)}
          />
        ))}
        <span className={cn(blob, '-mt-7 -ml-7 size-14 bg-current')} />
      </div>
      <div
        ref={menu}
        id={`${id}-menu`}
        role="menu"
        aria-labelledby={`${id}-trigger`}
        aria-orientation={layout === 'linear' ? 'vertical' : 'horizontal'}
        aria-hidden={!open || undefined}
        inert={!open}
        data-slot="gooey-menu-content"
        className="absolute inset-0"
        onKeyDown={(e) => {
          const list = [...e.currentTarget.querySelectorAll<HTMLElement>('[role=menuitem]')]
          const at = list.indexOf(document.activeElement as HTMLElement)
          // The arrow pointing the way the actions run goes to the next one.
          const next = layout === 'linear' ? 'ArrowUp' : 'ArrowRight'
          const back = layout === 'linear' ? 'ArrowDown' : 'ArrowLeft'
          if (e.key === 'Tab') {
            close(false)
            return
          }
          if (e.key === next) focusItem(at + 1)
          else if (e.key === back) focusItem(at - 1)
          else if (e.key === 'Home') focusItem(0)
          else if (e.key === 'End') focusItem(-1)
          else if (e.key === 'Escape') close(true)
          else return
          e.preventDefault()
        }}
      >
        {items.map((item, i) => (
          <button
            key={item.id}
            type="button"
            role="menuitem"
            tabIndex={-1}
            title={item.label}
            aria-label={item.label}
            data-slot="gooey-menu-item"
            className={cn(
              blob,
              motion,
              'inline-flex items-center justify-center text-primary-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 [&_svg]:size-5',
              !open && 'opacity-0',
            )}
            style={place(i)}
            onClick={() => {
              close(true)
              onSelect(item.id)
            }}
          >
            {item.icon}
          </button>
        ))}
      </div>
      <button
        ref={trigger}
        id={`${id}-trigger`}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={`${id}-menu`}
        aria-label={labels.trigger}
        data-slot="gooey-menu-trigger"
        className="relative inline-flex size-14 items-center justify-center rounded-full text-primary-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 [&_svg]:size-6"
        onClick={() => (open ? close(false) : show(0))}
        onKeyDown={(e) => {
          // The APG menu button keys: Down opens on the first action, Up on the last.
          if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return
          e.preventDefault()
          show(e.key === 'ArrowDown' ? 0 : -1)
        }}
      >
        <span
          aria-hidden="true"
          className={cn(
            'inline-flex transition-transform duration-(--duration-slow,300ms) motion-reduce:transition-none',
            open && 'rotate-45',
          )}
        >
          {icon ?? <PlusIcon />}
        </span>
      </button>
    </div>
  )
}

export { GooeyMenu }
