'use client'

import { CheckIcon, ChevronDownIcon } from 'lucide-react'
import * as React from 'react'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { useLabels } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface MorphSelectLabels {
  /** Shown in the trigger while nothing is chosen. */
  placeholder: string
}

export const defaultMorphSelectLabels: MorphSelectLabels = {
  placeholder: 'Select an option',
}

export interface MorphSelectOption {
  value: string
  label: string
  disabled?: boolean
}

/**
 * A duration token from the theme in milliseconds, for animations run from script. Minifiers
 * rewrite `300ms` as `.3s`, so both units are read.
 */
function tokenMs(el: Element, name: string, fallback: number) {
  const raw = getComputedStyle(el).getPropertyValue(name).trim()
  const n = Number.parseFloat(raw)
  if (Number.isNaN(n)) return fallback
  return raw.endsWith('ms') ? n : raw.endsWith('s') ? n * 1000 : fallback
}

/** An easing token from the theme. The Web Animations API takes the literal curve. */
function tokenEase(el: Element, name: string, fallback: string) {
  const value = getComputedStyle(el).getPropertyValue(name).trim()
  return value && !value.startsWith('var(') ? value : fallback
}

const canAnimate = (el: Element | null): el is HTMLElement =>
  el instanceof HTMLElement && typeof el.animate === 'function'

const px = (n: number) => `${n}px`

/** Folded back into the trigger and about to unmount, the surface is `closing`. */
type Phase = 'closed' | 'open' | 'closing'

export interface MorphSelectProps
  extends Omit<
    React.ComponentProps<'button'>,
    'value' | 'defaultValue' | 'onChange' | 'children' | 'name'
  > {
  options: MorphSelectOption[]
  /** The chosen value, controlled. */
  value?: string
  /** The value chosen at first. */
  defaultValue?: string
  onValueChange?: (value: string) => void
  /** Posts the value with a surrounding form under this name. */
  name?: string
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<MorphSelectLabels>
}

/**
 * A select whose trigger grows into the list in place: the same surface widens and drops open
 * from the trigger's box to the list's, and folds back into it once a choice is made. Focus stays
 * on the trigger the whole time, which points at the highlighted option, as the ARIA select-only
 * combobox does: arrows, Home and End move, typing jumps to a match, Enter or Space chooses and
 * Escape closes. Give it a name with `aria-label` or a `Label` pointing at its `id`. It opens
 * downward; with reduced motion it opens without growing.
 */
function MorphSelect({
  options,
  value: valueProp,
  defaultValue,
  onValueChange,
  name,
  labels: labelsProp,
  disabled,
  id,
  className,
  onClick,
  onKeyDown,
  ...props
}: MorphSelectProps) {
  const labels = useLabels('morph-select', defaultMorphSelectLabels, labelsProp)
  const reduced = useReducedMotion()
  const [uncontrolled, setUncontrolled] = React.useState(defaultValue)
  const value = valueProp ?? uncontrolled
  const [phase, setPhase] = React.useState<Phase>('closed')
  const [active, setActive] = React.useState(-1)
  const root = React.useRef<HTMLDivElement>(null)
  const trigger = React.useRef<HTMLButtonElement>(null)
  const surface = React.useRef<HTMLDivElement>(null)
  const list = React.useRef<HTMLDivElement>(null)
  const animation = React.useRef<Animation | null>(null)
  const typed = React.useRef({ text: '', at: 0 })
  const autoId = React.useId()
  const baseId = id ?? autoId
  const listId = `${baseId}-list`
  const optionId = (index: number) => `${baseId}-option-${index}`
  const open = phase === 'open'
  const selectedIndex = options.findIndex((option) => option.value === value)
  const selected = options[selectedIndex]

  /** The next option that can be chosen from `from` in `direction`, or `from` at either end. */
  const step = (from: number, direction: 1 | -1) => {
    for (let i = from + direction; i >= 0 && i < options.length; i += direction)
      if (!options[i]?.disabled) return i
    return from
  }

  const show = (index = selectedIndex >= 0 ? selectedIndex : step(-1, 1)) => {
    if (disabled) return
    setActive(index)
    setPhase('open')
  }

  const close = React.useCallback(() => {
    const animated = !reduced && canAnimate(surface.current)
    setPhase((now) => (now === 'closed' ? now : animated ? 'closing' : 'closed'))
  }, [reduced])

  const choose = (index: number) => {
    const option = options[index]
    if (!option || option.disabled) return
    if (valueProp === undefined) setUncontrolled(option.value)
    if (option.value !== value) onValueChange?.(option.value)
    close()
  }

  /** Jumps to the option starting with what was typed in the last half second. */
  const typeahead = (key: string, time: number) => {
    const t = typed.current
    t.text = time - t.at > 500 ? key : t.text + key
    t.at = time
    const query = t.text.toLowerCase()
    // The same letter pressed again moves through the options starting with it.
    const repeat = [...query].every((c) => c === query[0])
    const needle = repeat ? query.charAt(0) : query
    const from = (open ? active : selectedIndex) + (repeat ? 1 : 0)
    const n = options.length
    for (let i = 0; i < n; i++) {
      const index = (((from + i) % n) + n) % n
      const option = options[index]
      if (option && !option.disabled && option.label.toLowerCase().startsWith(needle)) {
        if (open) setActive(index)
        else show(index)
        return
      }
    }
  }

  // A press anywhere else closes it; presses on the surface keep the focus on the trigger.
  React.useEffect(() => {
    if (!open) return
    const onDown = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) close()
    }
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [open, close])

  // biome-ignore lint/correctness/useExhaustiveDependencies: runs again when the highlight moves
  React.useEffect(() => {
    if (open) list.current?.querySelector('[data-active]')?.scrollIntoView({ block: 'nearest' })
  }, [open, active])

  // The morph: the surface's own box goes from the trigger's size to the list's, and back. Sizes
  // change rather than a scale, so nothing inside is stretched.
  React.useLayoutEffect(() => {
    const el = surface.current
    const button = trigger.current
    const inner = list.current
    if (phase === 'closed' || !el || !button || !inner || reduced || !canAnimate(el)) return
    // Already moving: the next animation starts wherever the surface is now.
    const now = animation.current ? el.getBoundingClientRect() : null
    animation.current?.cancel()
    const natural = el.getBoundingClientRect()
    const listWidth = px(inner.getBoundingClientRect().width)
    const box = button.getBoundingClientRect()
    const folded = { width: px(box.width), height: px(box.height) }
    const unfolded = { width: px(natural.width), height: px(natural.height) }
    const opening = phase === 'open'
    const from = now
      ? { width: px(now.width), height: px(now.height) }
      : opening
        ? folded
        : unfolded
    const duration = tokenMs(el, '--duration-slow', 300)
    const easing = tokenEase(el, '--easing-standard', 'cubic-bezier(0.2, 0, 0, 1)')
    const grow = el.animate([from, opening ? unfolded : folded], {
      duration,
      easing,
      fill: opening ? 'none' : 'forwards',
    })
    // The options keep their final layout while the surface crops them, and fade in once there
    // is room for them, or out first on the way back.
    inner.animate(
      (opening
        ? [{ opacity: 0 }, { opacity: 0, offset: 0.3 }, { opacity: 1 }]
        : [{ opacity: 1 }, { opacity: 0, offset: 0.6 }, { opacity: 0 }]
      ).map((frame) => ({ ...frame, width: listWidth })),
      { duration, fill: opening ? 'none' : 'forwards' },
    )
    animation.current = grow
    grow.finished.then(
      () => {
        if (animation.current !== grow) return
        animation.current = null
        if (!opening) setPhase('closed')
      },
      () => {},
    )
  }, [phase, reduced])

  const face = (
    <>
      <span className="truncate">{selected ? selected.label : labels.placeholder}</span>
      <ChevronDownIcon
        aria-hidden="true"
        className={cn(
          'size-4 shrink-0 text-muted-foreground opacity-50 transition-transform duration-(--duration-normal,200ms)',
          open && 'rotate-180',
        )}
      />
    </>
  )

  return (
    <div ref={root} data-slot="morph-select" className="relative inline-flex">
      <button
        ref={trigger}
        id={baseId}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={phase === 'closed' ? undefined : listId}
        aria-activedescendant={open && active >= 0 ? optionId(active) : undefined}
        data-slot="morph-select-trigger"
        data-placeholder={selected ? undefined : ''}
        disabled={disabled}
        className={cn(
          'relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] flex h-9 w-fit min-w-40 items-center justify-between gap-2 whitespace-nowrap rounded-lg border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none transition-[color,box-shadow] focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 data-[placeholder]:text-muted-foreground pointer-coarse:h-11 dark:bg-input/30 dark:hover:bg-input/50',
          className,
        )}
        onClick={(event) => {
          onClick?.(event)
          if (event.defaultPrevented) return
          if (open) close()
          else show()
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event)
          if (event.defaultPrevented || disabled) return
          const { key } = event
          const typing = typed.current.text !== '' && event.timeStamp - typed.current.at < 500
          if (!open && ['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(key)) {
            event.preventDefault()
            show()
            return
          }
          if (open) {
            const move =
              key === 'ArrowDown'
                ? step(active, 1)
                : key === 'ArrowUp'
                  ? step(active, -1)
                  : key === 'Home'
                    ? step(-1, 1)
                    : key === 'End'
                      ? step(options.length, -1)
                      : null
            if (move !== null) {
              event.preventDefault()
              setActive(move)
              return
            }
            if (key === 'Enter' || (key === ' ' && !typing)) {
              event.preventDefault()
              choose(active)
              return
            }
            if (key === 'Escape') {
              // Only this list closes, not a dialog it sits in.
              event.preventDefault()
              event.stopPropagation()
              close()
              return
            }
            if (key === 'Tab') {
              close()
              return
            }
          }
          if (key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
            event.preventDefault()
            typeahead(key, event.timeStamp)
          }
        }}
        {...props}
      >
        {face}
      </button>
      {phase !== 'closed' && (
        // biome-ignore lint/a11y/noStaticElementInteractions: keeps the focus on the trigger, which drives the list from the keyboard
        <div
          ref={surface}
          data-slot="morph-select-content"
          data-state={phase}
          className="absolute top-0 left-0 z-(--z-popover,60) flex w-max min-w-full flex-col overflow-clip rounded-lg border bg-popover text-popover-foreground shadow-md"
          onMouseDown={(event) => event.preventDefault()}
        >
          {/* The trigger, grown: the top of the surface still shows the value, and closes it. */}
          <div
            aria-hidden="true"
            className="flex h-9 shrink-0 cursor-pointer items-center justify-between gap-2 px-3 text-sm pointer-coarse:h-11"
            onClick={close}
          >
            {face}
          </div>
          <div
            ref={list}
            id={listId}
            role="listbox"
            tabIndex={-1}
            aria-label={props['aria-label']}
            aria-labelledby={props['aria-labelledby']}
            className="max-h-72 shrink-0 overflow-y-auto border-t p-1"
          >
            {options.map((option, index) => (
              // biome-ignore lint/a11y/useKeyWithClickEvents: the trigger handles the keyboard for every option
              <div
                key={option.value}
                id={optionId(index)}
                role="option"
                tabIndex={-1}
                aria-selected={index === selectedIndex}
                aria-disabled={option.disabled || undefined}
                data-active={index === active ? '' : undefined}
                className="relative flex cursor-pointer select-none items-center whitespace-nowrap rounded-md py-1.5 pr-8 pl-2 text-sm aria-disabled:pointer-events-none data-[active]:bg-accent data-[active]:text-accent-foreground aria-disabled:opacity-50 pointer-coarse:py-2.5"
                onPointerMove={() => {
                  if (!option.disabled && index !== active) setActive(index)
                }}
                onClick={() => choose(index)}
              >
                {option.label}
                {index === selectedIndex && (
                  <CheckIcon aria-hidden="true" className="absolute right-2 size-4" />
                )}
              </div>
            ))}
          </div>
        </div>
      )}
      {name !== undefined && <input type="hidden" name={name} value={value ?? ''} />}
    </div>
  )
}

export { MorphSelect }
