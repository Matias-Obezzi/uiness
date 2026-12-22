'use client'

import { XIcon } from 'lucide-react'
import * as React from 'react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { useLabels, useLocale } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface SocialProofLabels {
  /** Name of each popup. */
  region: string
  /** Name of the close button, which stops the popups for the session. */
  close: string
  /** Who did it, from their name and place. */
  who: (name: string, location?: string) => string
}

export const defaultSocialProofLabels: SocialProofLabels = {
  region: 'Recent activity',
  close: 'Hide recent activity',
  who: (name, location) => (location ? `${name} from ${location}` : name),
}

export interface SocialProofEvent {
  /** Who did it, "Ana". */
  name: string
  /** Where they are, "Lisbon". */
  location?: string
  /** What they did, in your own words: "started a trial". */
  action: string
  /** When it happened. Shown as "2 min ago". */
  time: Date | string | number
  /** A picture of them. Their initial is shown without one. */
  avatar?: string
  /** A flag emoji or a short badge shown on the picture, "🇵🇹". */
  flag?: string
}

const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['second', 60],
  ['minute', 60],
  ['hour', 24],
  ['day', 7],
  ['week', 4.345],
  ['month', 12],
  ['year', Number.POSITIVE_INFINITY],
]

/** `time` as "2 min ago" from `now`, in the largest unit that keeps the number under its next one. */
export function timeAgo(time: Date | string | number, now: number, locale?: string) {
  const format = new Intl.RelativeTimeFormat(locale, { numeric: 'auto', style: 'short' })
  let value = (new Date(time).getTime() - now) / 1000
  for (const [unit, size] of UNITS) {
    if (Math.abs(Math.round(value)) < size) return format.format(Math.round(value), unit)
    value /= size
  }
  return ''
}

const STORAGE_PREFIX = 'uiness-social-proof:'

/** The visit so far: how many popups were shown, and whether they were closed. */
function readVisit(key: string) {
  try {
    const store = window.sessionStorage
    return {
      shown: Number(store.getItem(`${STORAGE_PREFIX}${key}:shown`)) || 0,
      closed: store.getItem(`${STORAGE_PREFIX}${key}:closed`) === '1',
    }
  } catch {
    return { shown: 0, closed: false }
  }
}

function writeVisit(key: string, name: 'shown' | 'closed', value: string) {
  try {
    window.sessionStorage.setItem(`${STORAGE_PREFIX}${key}:${name}`, value)
  } catch {
    // Without storage the count starts over on the next page, which is fine.
  }
}

const corners = {
  'bottom-left': 'bottom-4 left-4',
  'bottom-right': 'bottom-4 right-4',
  'top-left': 'top-4 left-4',
  'top-right': 'top-4 right-4',
}

type Phase = 'waiting' | 'showing' | 'leaving' | 'done'

export interface SocialProofProps extends Omit<React.ComponentProps<'div'>, 'children'> {
  /** What people did, shown in order, one at a time, starting over at the end. */
  events: SocialProofEvent[]
  /** Milliseconds before the first popup and between two of them. Default 6000. */
  interval?: number
  /** Milliseconds each popup stays. Default 5000. */
  duration?: number
  /** Most popups in one visit, counted across pages. Default 5. */
  max?: number
  /** The corner they slide in at. Default `'bottom-left'`. */
  position?: keyof typeof corners
  /** Read each popup out to screen readers as it appears. Default false. */
  announce?: boolean
  /** Names the visit in sessionStorage, for more than one set of popups. Default `'default'`. */
  storageKey?: string
  /** BCP 47 tag for the times, like `'es-AR'`. Default the browser's. */
  locale?: string
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<SocialProofLabels>
}

/**
 * Popups of recent activity, "Ana from Lisbon started a trial · 2 min ago", that slide in at a
 * corner one at a time. Hovering or focusing one keeps it. The close button stops them until the
 * tab is closed, and `max` caps how many one visit sees, both kept in sessionStorage. They are not
 * read out unless `announce` is set, so they never interrupt a screen reader by default.
 */
function SocialProof({
  events,
  interval = 6000,
  duration = 5000,
  max = 5,
  position = 'bottom-left',
  announce = false,
  storageKey = 'default',
  locale: localeProp,
  labels: labelsProp,
  className,
  ...props
}: SocialProofProps) {
  const labels = useLabels('social-proof', defaultSocialProofLabels, labelsProp)
  const locale = useLocale(localeProp)
  const reduced = useReducedMotion()
  // Every phase but showing renders the same empty box, so reading storage here cannot break
  // hydration. On the server it reads nothing and waits.
  const [visit] = React.useState(() =>
    typeof window === 'undefined' ? { shown: 0, closed: false } : readVisit(storageKey),
  )
  const [phase, setPhase] = React.useState<Phase>(
    visit.closed || visit.shown >= max ? 'done' : 'waiting',
  )
  const [shown, setShown] = React.useState(visit.shown)
  const [now, setNow] = React.useState(0)
  const [hovered, setHovered] = React.useState(false)
  const [focused, setFocused] = React.useState(false)
  const count = events.length
  const event = count ? events[(shown - 1 + count) % count] : undefined

  React.useEffect(() => {
    if (hovered || focused) return
    const next = () => setPhase(shown >= max ? 'done' : 'waiting')
    let run: () => void
    let wait = interval
    if (phase === 'waiting') {
      run = () => {
        if (!count) return
        setNow(Date.now())
        setShown(shown + 1)
        writeVisit(storageKey, 'shown', String(shown + 1))
        setPhase('showing')
      }
    } else if (phase === 'showing') {
      wait = duration
      run = reduced ? next : () => setPhase('leaving')
    } else if (phase === 'leaving') {
      // The exit ends on animationend; this covers one that never runs.
      wait = 1000
      run = next
    } else return
    const timer = window.setTimeout(run, wait)
    return () => window.clearTimeout(timer)
  }, [phase, hovered, focused, shown, max, count, interval, duration, reduced, storageKey])

  const close = () => {
    writeVisit(storageKey, 'closed', '1')
    setPhase('done')
  }

  const top = position.startsWith('top')
  const visible = event && (phase === 'showing' || phase === 'leaving')

  return (
    <div
      data-slot="social-proof"
      aria-live={announce ? 'polite' : 'off'}
      className={cn(
        'pointer-events-none fixed z-(--z-toast,70) w-[min(22rem,calc(100vw-2rem))]',
        corners[position],
        className,
      )}
      {...props}
    >
      {visible && (
        // biome-ignore lint/a11y/useSemanticElements: a fieldset would bring its own box model
        <div
          key={shown}
          role="group"
          aria-label={labels.region}
          data-slot="social-proof-item"
          data-state={phase}
          className={cn(
            'pointer-events-auto relative flex items-center gap-3 rounded-xl border bg-popover p-3 pe-11 text-popover-foreground shadow-lg',
            'duration-(--duration-slow,300ms) ease-(--easing-emphasized,cubic-bezier(0.16,1,0.3,1)) motion-safe:fade-in-0 motion-safe:animate-in',
            'data-[state=leaving]:motion-safe:fade-out-0 data-[state=leaving]:motion-safe:animate-out',
            top
              ? 'motion-safe:slide-in-from-top-4 data-[state=leaving]:motion-safe:slide-out-to-top-4'
              : 'motion-safe:slide-in-from-bottom-4 data-[state=leaving]:motion-safe:slide-out-to-bottom-4',
          )}
          onAnimationEnd={(e) => {
            if (phase === 'leaving' && e.target === e.currentTarget)
              setPhase(shown >= max ? 'done' : 'waiting')
          }}
          onPointerEnter={(e) => {
            if (e.pointerType === 'mouse') setHovered(true)
          }}
          onPointerLeave={() => setHovered(false)}
          onFocus={() => setFocused(true)}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false)
          }}
        >
          {/* The name is in the sentence; the picture, initial and flag only decorate it. */}
          <span aria-hidden="true" className="relative shrink-0">
            <Avatar className="size-10">
              {event.avatar && <AvatarImage src={event.avatar} alt="" />}
              <AvatarFallback>{event.name.slice(0, 1)}</AvatarFallback>
            </Avatar>
            {event.flag && (
              <span className="absolute -end-1 -bottom-1 flex size-5 items-center justify-center rounded-full bg-popover text-xs leading-none shadow-sm">
                {event.flag}
              </span>
            )}
          </span>
          <p className="min-w-0 text-pretty text-sm leading-snug">
            <span className="font-medium">{labels.who(event.name, event.location)}</span>{' '}
            {event.action}
            <span className="text-muted-foreground">
              {' · '}
              <time dateTime={new Date(event.time).toISOString()}>
                {timeAgo(event.time, now, locale)}
              </time>
            </span>
          </p>
          <button
            type="button"
            aria-label={labels.close}
            onClick={close}
            className="pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] absolute end-2 top-2 flex size-7 items-center justify-center rounded-md text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 [&_svg]:size-4"
          >
            <XIcon />
          </button>
        </div>
      )}
    </div>
  )
}

export { SocialProof }
