'use client'

import { BellIcon, InfoIcon, PauseIcon, PlayIcon, TriangleAlertIcon, XIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { useInView } from '@/hooks/use-in-view'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/utils'

export type AlertPriority = 'low' | 'normal' | 'urgent'

export interface LiveAlert {
  priority: AlertPriority
  title: string
  description?: string
  /** A button on the toast, reported through `onAction`. */
  action?: string
  /** Show an Undo button, for things that already happened. */
  undoable?: boolean
}

export interface Notifications05Labels {
  /** Name of the area the toasts appear in. */
  region: string
  priorities: Record<AlertPriority, string>
  /** What each priority does, under its name. */
  rules: Record<AlertPriority, string>
  send: (priority: string) => string
  pause: string
  resume: string
  undo: string
  dismiss: string
  /** The count of toasts on screen. */
  onScreen: (count: number, urgent: number) => string
}

export interface Notifications05Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  title?: React.ReactNode
  /** The line under the heading. `null` hides it. */
  description?: React.ReactNode | null
  /** Played in turn while the section is on screen. */
  alerts?: LiveAlert[]
  /** Milliseconds between alerts. 0 stops the feed, leaving the send buttons. Default 3500. */
  interval?: number
  /** Called when a toast's action, Undo or close button is pressed. */
  onAction?: (alert: LiveAlert, action: 'action' | 'undo' | 'dismiss') => void
  labels?: Partial<Notifications05Labels>
}

const defaultLabels: Notifications05Labels = {
  region: 'Alerts',
  priorities: { low: 'Low', normal: 'Normal', urgent: 'Urgent' },
  rules: {
    low: 'Hides after 4 seconds',
    normal: 'Hides after 8 seconds, with actions',
    urgent: 'Stays on top until handled',
  },
  send: (priority) => `Send ${priority.toLowerCase()}`,
  pause: 'Pause feed',
  resume: 'Resume feed',
  undo: 'Undo',
  dismiss: 'Dismiss',
  onScreen: (count, urgent) => `${count} on screen${urgent ? `, ${urgent} urgent` : ''}`,
}

const defaultAlerts: LiveAlert[] = [
  {
    priority: 'normal',
    title: 'Deploy finished',
    description: 'atlas v2.4.1 is live in production.',
    action: 'View',
  },
  { priority: 'low', title: 'Backup completed', description: '12.4 GB in 3 minutes.' },
  { priority: 'normal', title: '3 threads archived', undoable: true },
  {
    priority: 'urgent',
    title: 'Error rate above 5%',
    description: 'checkout-api, eu-west-1, for 2 minutes.',
    action: 'Open incident',
  },
  { priority: 'low', title: 'Wei Zhang joined the workspace' },
  {
    priority: 'normal',
    title: 'Invoice #1042 paid',
    description: '€1,280.00 from Kettlebrook.',
    action: 'Receipt',
  },
]

/** How long each priority stays, in milliseconds. Urgent ones wait for a person. */
const TTL: Record<AlertPriority, number | null> = { low: 4000, normal: 8000, urgent: null }
/** Toasts kept on screen; past that the oldest calm one makes room. */
const MAX = 4

const tones: Record<AlertPriority, { icon: typeof InfoIcon; tile: string; bar: string }> = {
  low: { icon: InfoIcon, tile: 'bg-muted text-muted-foreground', bar: 'bg-muted-foreground/40' },
  normal: { icon: BellIcon, tile: 'bg-primary/10 text-primary', bar: 'bg-primary' },
  urgent: { icon: TriangleAlertIcon, tile: 'bg-destructive text-white', bar: 'bg-destructive' },
}

interface Shown extends LiveAlert {
  key: number
}

/**
 * A live toast stack with priorities: alerts stream in on their own, low ones slip away fast,
 * normal ones carry actions or an Undo, and urgent ones pin to the top and stay until someone
 * handles them. Pointing at or focusing the stack pauses every timer, the feed can be paused,
 * and buttons send each kind by hand.
 */
function Notifications05({
  title = 'Alerts that know their place',
  description = 'Not every event deserves the same attention. Priorities decide how long a toast stays and where it sits.',
  alerts = defaultAlerts,
  interval = 3500,
  onAction,
  labels: labelsProp,
  className,
  ...props
}: Notifications05Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const stage = React.useRef<HTMLElement>(null)
  const inView = useInView(stage, { once: false })
  const reduced = useReducedMotion()
  const [toasts, setToasts] = React.useState<Shown[]>([])
  const [live, setLive] = React.useState(true)
  const [held, setHeld] = React.useState(false)
  const seq = React.useRef(0)

  const push = React.useCallback((alert: LiveAlert) => {
    const key = ++seq.current
    setToasts((prev) => {
      const next = [{ ...alert, key }, ...prev]
      while (next.length > MAX) {
        let calm = next.length - 1
        while (calm > 0 && next[calm]?.priority === 'urgent') calm--
        next.splice(calm, 1)
      }
      return next
    })
  }, [])
  const dismiss = React.useCallback((key: number) => {
    setToasts((prev) => prev.filter((t) => t.key !== key))
  }, [])

  React.useEffect(() => {
    if (!live || held || !inView || interval <= 0 || alerts.length === 0) return
    const timer = setInterval(
      () => push(alerts[seq.current % alerts.length] as LiveAlert),
      interval,
    )
    return () => clearInterval(timer)
  }, [live, held, inView, interval, alerts, push])

  // Urgent ones pin to the top; within each, newest first.
  const ordered = [
    ...toasts.filter((t) => t.priority === 'urgent'),
    ...toasts.filter((t) => t.priority !== 'urgent'),
  ]
  const urgent = toasts.length - toasts.filter((t) => t.priority !== 'urgent').length

  return (
    <section
      data-slot="block-notifications-05"
      aria-labelledby={headingId}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 @md:px-6 @4xl:grid-cols-[1fr_1.2fr] @3xl:py-16">
        <div>
          <h2 id={headingId} className="text-display text-balance">
            {title}
          </h2>
          {description != null && (
            <p className="mt-4 text-pretty text-lg text-muted-foreground">{description}</p>
          )}
          <ul className="mt-8 flex flex-col gap-3">
            {(['low', 'normal', 'urgent'] as const).map((priority) => {
              const { icon: Icon, tile } = tones[priority]
              return (
                <li key={priority} className="flex items-center gap-3">
                  <span
                    className={cn(
                      'flex size-9 shrink-0 items-center justify-center rounded-lg',
                      tile,
                    )}
                  >
                    <Icon aria-hidden className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1 text-sm">
                    <span className="block font-medium">{labels.priorities[priority]}</span>
                    <span className="block text-muted-foreground">{labels.rules[priority]}</span>
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      push(
                        alerts.find((a) => a.priority === priority) ?? {
                          priority,
                          title: labels.priorities[priority],
                        },
                      )
                    }
                  >
                    {labels.send(labels.priorities[priority])}
                  </Button>
                </li>
              )
            })}
          </ul>
        </div>

        <div className="relative h-[28rem] overflow-hidden rounded-3xl border bg-muted/40 bg-[radial-gradient(var(--border)_1px,transparent_1px)] [background-size:16px_16px]">
          <div className="flex items-center justify-between gap-3 border-b bg-background/80 px-4 py-2.5 backdrop-blur-sm">
            <p className="text-muted-foreground text-xs tabular-nums" aria-hidden>
              {labels.onScreen(toasts.length, urgent)}
            </p>
            {interval > 0 && (
              <Button
                size="sm"
                variant="ghost"
                className="h-7"
                aria-pressed={!live}
                onClick={() => setLive((v) => !v)}
              >
                {live ? <PauseIcon aria-hidden /> : <PlayIcon aria-hidden />}
                {live ? labels.pause : labels.resume}
              </Button>
            )}
          </div>
          <section
            ref={stage}
            aria-label={labels.region}
            aria-live="polite"
            onPointerEnter={() => setHeld(true)}
            onPointerLeave={() => setHeld(false)}
            onFocus={() => setHeld(true)}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget)) setHeld(false)
            }}
            className="absolute inset-x-0 top-12 bottom-0 flex flex-col items-end gap-2 overflow-hidden p-4"
          >
            {ordered.map((t) => (
              <Toast
                key={t.key}
                toast={t}
                paused={held}
                reduced={reduced}
                labels={labels}
                onDone={dismiss}
                onAction={(action) => {
                  dismiss(t.key)
                  onAction?.(t, action)
                }}
              />
            ))}
          </section>
        </div>
      </div>
    </section>
  )
}

function Toast({
  toast,
  paused,
  reduced,
  labels,
  onDone,
  onAction,
}: {
  toast: Shown
  paused: boolean
  reduced: boolean
  labels: Notifications05Labels
  onDone: (key: number) => void
  onAction: (action: 'action' | 'undo' | 'dismiss') => void
}) {
  const { key, priority } = toast
  const ttl = TTL[priority]
  const left = React.useRef(ttl ?? 0)
  const bar = React.useRef<HTMLSpanElement>(null)
  const shrink = React.useRef<Animation | undefined>(undefined)
  const { icon: Icon, tile, bar: barTone } = tones[priority]

  // A timer that stops while held and picks up where it left off, with the bar in step.
  React.useEffect(() => {
    if (!ttl || paused) return
    const start = performance.now()
    const timer = setTimeout(() => onDone(key), left.current)
    shrink.current?.cancel()
    shrink.current = reduced
      ? undefined
      : bar.current?.animate?.(
          [{ transform: `scaleX(${left.current / ttl})` }, { transform: 'scaleX(0)' }],
          {
            duration: left.current,
            fill: 'forwards',
          },
        )
    return () => {
      clearTimeout(timer)
      left.current -= performance.now() - start
      shrink.current?.pause?.()
    }
  }, [ttl, paused, reduced, key, onDone])

  return (
    <div
      role={priority === 'urgent' ? 'alert' : undefined}
      data-priority={priority}
      className={cn(
        'relative w-full max-w-sm shrink-0 overflow-hidden rounded-xl border bg-popover text-popover-foreground shadow-lg duration-(--duration-slow,300ms) ease-(--easing-spring,ease-out) animate-in fade-in-0 slide-in-from-top-3 zoom-in-95 motion-reduce:animate-none',
        priority === 'urgent' && 'border-destructive/50 ring-2 ring-destructive/20',
      )}
    >
      <div className="flex gap-3 p-3 pr-10">
        <span
          className={cn(
            'relative flex size-8 shrink-0 items-center justify-center rounded-lg',
            tile,
          )}
        >
          {priority === 'urgent' && (
            <span
              aria-hidden
              className="absolute inset-0 animate-ping rounded-lg bg-destructive/40 motion-reduce:hidden"
            />
          )}
          <Icon aria-hidden className="relative size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-medium text-sm">
            <span className="sr-only">{labels.priorities[priority]}: </span>
            {toast.title}
          </p>
          {toast.description && (
            <p className="mt-0.5 text-muted-foreground text-sm">{toast.description}</p>
          )}
          {(toast.action || toast.undoable) && (
            <div className="mt-2 flex gap-2">
              {toast.action && (
                <Button
                  size="sm"
                  variant={priority === 'urgent' ? 'destructive' : 'default'}
                  className="h-7 px-2.5"
                  onClick={() => onAction('action')}
                >
                  {toast.action}
                </Button>
              )}
              {toast.undoable && (
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 px-2.5"
                  onClick={() => onAction('undo')}
                >
                  {labels.undo}
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
      <button
        type="button"
        onClick={() => onAction('dismiss')}
        aria-label={labels.dismiss}
        title={labels.dismiss}
        className="pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] absolute top-2.5 right-2.5 flex size-6 items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <XIcon aria-hidden className="size-3.5" />
      </button>
      {ttl && (
        <span
          ref={bar}
          aria-hidden
          className={cn(
            'absolute inset-x-0 bottom-0 h-0.5 origin-left',
            barTone,
            reduced && 'hidden',
          )}
        />
      )}
    </div>
  )
}

export { Notifications05 }
