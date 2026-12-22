'use client'

import { PlusIcon, XIcon } from 'lucide-react'
import * as React from 'react'
import { useClickOutside } from '@/hooks/use-click-outside'
import { useLabels } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface SpeedDialItem {
  id: string
  /** Shown next to the action, and its accessible name. */
  label: string
  icon: React.ReactNode
}

export interface SpeedDialLabels {
  /** The name of the floating button that opens the actions. */
  trigger: string
}

export const defaultSpeedDialLabels: SpeedDialLabels = {
  trigger: 'Actions',
}

export interface SpeedDialProps extends Omit<React.ComponentProps<'div'>, 'onSelect'> {
  items: SpeedDialItem[]
  onSelect: (id: string) => void
  /**
   * Stack the actions above the button with their labels beside them, or fan them out in a
   * quarter circle with the label on hover and focus. Default vertical.
   */
  layout?: 'vertical' | 'radial'
  /** The icon on the button. It turns into a close icon while open. Default a plus. */
  icon?: React.ReactNode
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<SpeedDialLabels>
}

/** Pixels from the button's centre to each action in the fan. */
const RADIUS = 96

/** Where each action rests in the fan, from the button's centre: from straight up to the start side. */
export function speedDialOffsets(count: number) {
  return Array.from({ length: count }, (_, i) => {
    const angle = Math.PI / 2 + (count === 1 ? 0 : (i * Math.PI) / 2 / (count - 1))
    return { x: Math.round(Math.cos(angle) * RADIUS), y: -Math.round(Math.sin(angle) * RADIUS) }
  })
}

const touchArea =
  'pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))]'

/**
 * A floating action button that opens a short list of labelled actions, one after another.
 * Made for a button in the bottom end corner: the actions go up, and the fan and the labels
 * towards the start side, flipped in right to left pages. It is a menu button: the arrows move
 * between the actions, Escape, Tab, a press outside or picking one close it.
 */
function SpeedDial({
  items,
  onSelect,
  layout = 'vertical',
  icon,
  labels: labelsProp,
  className,
  ...props
}: SpeedDialProps) {
  const labels = useLabels('speed-dial', defaultSpeedDialLabels, labelsProp)
  const [open, setOpen] = React.useState(false)
  const root = React.useRef<HTMLDivElement>(null)
  const trigger = React.useRef<HTMLButtonElement>(null)
  const menu = React.useRef<HTMLDivElement>(null)
  const id = React.useId()
  const radial = layout === 'radial'
  const offsets = speedDialOffsets(items.length)
  useClickOutside(root, () => setOpen(false))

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

  return (
    <div
      ref={root}
      data-slot="speed-dial"
      data-state={open ? 'open' : 'closed'}
      className={cn('relative inline-grid size-14 place-items-center', className)}
      {...props}
    >
      <div
        ref={menu}
        id={`${id}-menu`}
        role="menu"
        aria-labelledby={`${id}-trigger`}
        aria-orientation="vertical"
        aria-hidden={!open || undefined}
        inert={!open}
        data-slot="speed-dial-content"
        className={cn(
          'absolute',
          radial
            ? 'inset-0'
            : 'inset-x-0 bottom-full mb-3 flex flex-col-reverse items-center gap-3',
        )}
        onKeyDown={(e) => {
          const list = [...e.currentTarget.querySelectorAll<HTMLElement>('[role=menuitem]')]
          const at = list.indexOf(document.activeElement as HTMLElement)
          if (e.key === 'Tab') {
            close(false)
            return
          }
          // Up and towards the start go away from the button, the other two come back.
          if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') focusItem(at + 1)
          else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') focusItem(at - 1)
          else if (e.key === 'Home') focusItem(0)
          else if (e.key === 'End') focusItem(-1)
          else if (e.key === 'Escape') close(true)
          else return
          e.preventDefault()
        }}
      >
        {items.map((item, i) => {
          const o = offsets[i] ?? { x: 0, y: 0 }
          return (
            <button
              key={item.id}
              type="button"
              role="menuitem"
              tabIndex={-1}
              data-slot="speed-dial-item"
              className={cn(
                'group relative inline-flex size-10 shrink-0 items-center justify-center rounded-full border bg-background text-foreground shadow-md outline-none transition-[translate,scale,opacity] duration-(--duration-normal,200ms) ease-out hover:z-10 hover:bg-accent focus-visible:z-10 focus-visible:ring-[3px] focus-visible:ring-ring/50 motion-reduce:transition-opacity [&_svg]:size-5',
                touchArea,
                radial &&
                  'absolute top-1/2 left-1/2 -mt-5 -ml-5 translate-x-(--x) translate-y-(--y) rtl:translate-x-[calc(var(--x)*-1)]',
                !open &&
                  'pointer-events-none translate-x-0 translate-y-2 scale-75 opacity-0 rtl:translate-x-0 motion-reduce:translate-y-0 motion-reduce:scale-100',
              )}
              style={
                {
                  '--x': `${o.x}px`,
                  '--y': `${o.y}px`,
                  transitionDelay: `${(open ? i : items.length - 1 - i) * 30}ms`,
                } as React.CSSProperties
              }
              onClick={() => {
                close(true)
                onSelect(item.id)
              }}
            >
              <span aria-hidden="true" className="contents">
                {item.icon}
              </span>
              <span
                data-slot="speed-dial-label"
                className={cn(
                  'pointer-events-none absolute whitespace-nowrap rounded-md border bg-popover px-2 py-1 font-medium text-popover-foreground text-xs shadow-sm',
                  radial
                    ? 'bottom-full mb-1.5 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100'
                    : 'end-full me-3',
                )}
              >
                {item.label}
              </span>
            </button>
          )
        })}
      </div>
      <button
        ref={trigger}
        id={`${id}-trigger`}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={`${id}-menu`}
        aria-label={labels.trigger}
        data-slot="speed-dial-trigger"
        className="relative inline-grid size-14 place-items-center rounded-full bg-primary text-primary-foreground shadow-lg outline-none transition-colors hover:bg-primary/90 focus-visible:ring-[3px] focus-visible:ring-ring/50 [&_svg]:size-6"
        onClick={() => (open ? close(false) : show(0))}
        onKeyDown={(e) => {
          // The menu button keys, turned to match a menu that opens upwards: Up opens on the
          // nearest action, Down on the farthest.
          if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return
          e.preventDefault()
          show(e.key === 'ArrowUp' ? 0 : -1)
        }}
      >
        {/* Both icons share the cell: one turns away as the other turns in. */}
        <span
          aria-hidden="true"
          className={cn(
            'col-start-1 row-start-1 inline-flex transition-[rotate,opacity] duration-(--duration-normal,200ms) motion-reduce:transition-opacity',
            open && 'rotate-90 opacity-0 motion-reduce:rotate-0',
          )}
        >
          {icon ?? <PlusIcon />}
        </span>
        <span
          aria-hidden="true"
          className={cn(
            'col-start-1 row-start-1 inline-flex transition-[rotate,opacity] duration-(--duration-normal,200ms) motion-reduce:transition-opacity',
            !open && '-rotate-90 opacity-0 motion-reduce:rotate-0',
          )}
        >
          <XIcon />
        </span>
      </button>
    </div>
  )
}

export { SpeedDial }
