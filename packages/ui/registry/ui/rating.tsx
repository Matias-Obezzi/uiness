'use client'

import { StarIcon } from 'lucide-react'
import * as React from 'react'
import { useLabels } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface RatingLabels {
  /** What screen readers hear for the value, "3 of 5 stars". */
  value: (value: number, max: number) => string
}

export const defaultRatingLabels: RatingLabels = {
  value: (value, max) => `${value} of ${max} stars`,
}

export interface RatingProps
  extends Omit<React.ComponentProps<'div'>, 'defaultValue' | 'onChange'> {
  /** Controlled value, from 0 (no rating) to `max`. */
  value?: number
  /** Starting value when uncontrolled. Default 0. */
  defaultValue?: number
  /** Called with the new value. Clicking the current value clears it to 0. */
  onValueChange?: (value: number) => void
  /** How many icons. Default 5. */
  max?: number
  /** Allow half steps: the left half of an icon picks the half. */
  allowHalf?: boolean
  /** Only show the value. Fractions like 3.7 fill part of an icon. */
  readOnly?: boolean
  disabled?: boolean
  /** The icon to repeat. Default a star; it is drawn filled, so outline icons work. */
  icon?: React.ReactNode
  /** Posts the value with a form. */
  name?: string
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<RatingLabels>
}

const rtlOf = (el: Element) => getComputedStyle(el).direction === 'rtl'

/**
 * A star rating. It is one slider, the pattern the WAI-ARIA rating example uses: a single tab
 * stop, arrow keys in steps, and 0 as "no rating", which half steps would make a radio group
 * of ten. Hovering previews a value, clicking sets it, clicking it again clears it.
 */
function Rating({
  value: valueProp,
  defaultValue = 0,
  onValueChange,
  max = 5,
  allowHalf = false,
  readOnly = false,
  disabled = false,
  icon = <StarIcon />,
  name,
  labels: labelsProp,
  className,
  onKeyDown,
  onPointerLeave,
  ...props
}: RatingProps) {
  const labels = useLabels('rating', defaultRatingLabels, labelsProp)
  const [uncontrolled, setUncontrolled] = React.useState(defaultValue)
  const value = valueProp ?? uncontrolled
  const [hover, setHover] = React.useState<number | null>(null)
  const interactive = !readOnly && !disabled
  const step = allowHalf ? 0.5 : 1
  const shown = interactive && hover !== null ? hover : value
  const text = labels.value(value, max)

  const commit = (next: number) => {
    const snapped = Math.min(max, Math.max(0, Math.round(next / step) * step))
    if (valueProp === undefined) setUncontrolled(snapped)
    if (snapped !== value) onValueChange?.(snapped)
  }

  /** The value under the pointer: this icon, or its first half with half steps. */
  const valueAt = (e: React.MouseEvent<HTMLElement>, index: number) => {
    const r = e.currentTarget.getBoundingClientRect()
    const x = rtlOf(e.currentTarget) ? r.right - e.clientX : e.clientX - r.left
    return allowHalf && x < r.width / 2 ? index + 0.5 : index + 1
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(e)
    if (e.defaultPrevented || !interactive) return
    const forward = rtlOf(e.currentTarget) ? -step : step
    const deltas: Record<string, number> = {
      ArrowUp: step,
      ArrowDown: -step,
      ArrowRight: forward,
      ArrowLeft: -forward,
      Home: -max,
      End: max,
    }
    const delta = deltas[e.key]
    if (delta === undefined) return
    e.preventDefault()
    commit(value + delta)
  }

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: the role, slider or img when read only, is spread below
    <div
      data-slot="rating"
      data-disabled={disabled ? '' : undefined}
      {...(readOnly
        ? { role: 'img', 'aria-label': text }
        : {
            role: 'slider',
            tabIndex: disabled ? -1 : 0,
            'aria-valuemin': 0,
            'aria-valuemax': max,
            'aria-valuenow': value,
            'aria-valuetext': text,
            'aria-disabled': disabled || undefined,
          })}
      onKeyDown={handleKeyDown}
      onPointerLeave={(e) => {
        onPointerLeave?.(e)
        setHover(null)
      }}
      className={cn(
        'inline-flex w-fit items-center rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50',
        className,
      )}
      {...props}
    >
      {Array.from({ length: max }, (_, i) => {
        const fill = Math.min(1, Math.max(0, shown - i))
        return (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: icons are positional
            key={i}
            aria-hidden="true"
            data-slot="rating-item"
            data-state={fill === 1 ? 'full' : fill > 0 ? 'partial' : 'empty'}
            onPointerMove={interactive ? (e) => setHover(valueAt(e, i)) : undefined}
            onClick={
              interactive
                ? (e) => {
                    const next = valueAt(e, i)
                    commit(next === value ? 0 : next)
                  }
                : undefined
            }
            className={cn(
              // Icons sit edge to edge, so the pointer never falls in a gap between them. On touch
              // screens they grow to 44px wide and an invisible ::after makes them 44px tall.
              'relative flex px-0.5 pointer-coarse:px-2 [&_svg]:size-5 pointer-coarse:[&_svg]:size-7 [&_svg]:shrink-0 [&_svg]:fill-current',
              'pointer-coarse:after:absolute pointer-coarse:after:inset-x-0 pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))]',
              interactive &&
                'cursor-pointer touch-manipulation transition-transform duration-(--duration-instant,100ms) hover:scale-110 motion-reduce:transition-none',
            )}
          >
            {/* The fill is measured against the icon alone: with the item's padding in it, a 0%
                fill still kept a sliver of the colored icon in view. */}
            <span className="relative flex">
              <span className="flex text-muted-foreground/30">{icon}</span>
              <span
                data-slot="rating-fill"
                className="absolute inset-y-0 start-0 flex overflow-hidden text-amber-400"
                style={{ width: `${fill * 100}%` }}
              >
                {icon}
              </span>
            </span>
          </span>
        )
      })}
      {name && <input type="hidden" name={name} value={value} disabled={disabled} />}
    </div>
  )
}

export { Rating }
