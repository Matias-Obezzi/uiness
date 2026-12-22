'use client'

import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { useLabels } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface PullToRefreshLabels {
  /** The button that refreshes without pulling, for keyboards and screen readers. */
  refresh: string
  /** Announced while it refreshes. */
  refreshing: string
  /** Announced when it is done. */
  refreshed: string
}

export const defaultPullToRefreshLabels: PullToRefreshLabels = {
  refresh: 'Refresh',
  refreshing: 'Refreshing',
  refreshed: 'Up to date',
}

/** How far the content has to come down, in pixels, to refresh when let go. */
const THRESHOLD = 72
/** The content never comes down further than this, however far the finger goes. */
const MAX = THRESHOLD * 2
const DRAG_THRESHOLD = 6
/** Length of the ring's circle, radius 9. */
const RING = 2 * Math.PI * 9
/** Resistance: the content follows the finger less the further it goes, half way at the threshold. */
const resist = (dy: number) => (MAX * dy) / (dy + MAX)

/** Moves the content down and fills the ring, through two variables on the scroll container. */
function place(el: HTMLElement | null, px: number) {
  el?.style.setProperty('--pull-y', `${px}px`)
  el?.style.setProperty('--pull', String(Math.min(1, px / THRESHOLD)))
}

export interface PullToRefreshProps extends React.ComponentProps<'div'> {
  /** Called when the pull passes the threshold or the button is pressed. The spinner stays until it settles. */
  onRefresh: () => unknown
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<PullToRefreshLabels>
}

/**
 * A scroll container that refreshes when you pull it down from the top, by touch or with the
 * mouse. Give it a height. The pull meets more resistance the further it goes, a ring fills on
 * the way to the threshold, and past it letting go calls `onRefresh` and holds a spinner until
 * the promise settles. Touch uses touch events, the only ones that can stop the page from
 * scrolling once the pull has started. Keyboards and screen readers get a Refresh button, out
 * of sight until it has focus, and the result is announced.
 */
function PullToRefresh({
  onRefresh,
  labels: labelsProp,
  className,
  children,
  ...props
}: PullToRefreshProps) {
  const labels = useLabels('pull-to-refresh', defaultPullToRefreshLabels, labelsProp)
  const [status, setStatus] = React.useState<'idle' | 'refreshing' | 'done'>('idle')
  const root = React.useRef<HTMLDivElement>(null)
  const busy = React.useRef(false)
  const latest = React.useRef(onRefresh)
  React.useEffect(() => {
    latest.current = onRefresh
  })

  const refresh = React.useCallback(async () => {
    if (busy.current) return
    busy.current = true
    setStatus('refreshing')
    place(root.current, THRESHOLD)
    try {
      await latest.current()
      setStatus('done')
    } catch (error) {
      setStatus('idle')
      // Show the error yourself in onRefresh. Nobody awaits this call, so rethrowing would only
      // surface as an unhandled rejection; report it like an uncaught error instead.
      globalThis.reportError?.(error)
    } finally {
      busy.current = false
      place(root.current, 0)
    }
  }, [])

  React.useEffect(() => {
    const el = root.current
    if (!el) return
    let start: number | null = null
    let pulling = false
    let distance = 0
    const begin = (y: number) => {
      if (busy.current || el.scrollTop > 0) return
      start = y
      pulling = false
      distance = 0
    }
    /** True once the move belongs to the pull. */
    const move = (y: number) => {
      if (start === null) return false
      if (!pulling) {
        const dy = y - start
        // Moving up, or a scroll already under way, is not a pull.
        if (dy < -DRAG_THRESHOLD || el.scrollTop > 0) {
          start = null
          return false
        }
        if (dy < DRAG_THRESHOLD) return false
        pulling = true
        start = y
        el.setAttribute('data-pulling', '')
      }
      distance = resist(Math.max(0, y - start))
      place(el, distance)
      return true
    }
    const end = () => {
      const was = pulling
      start = null
      pulling = false
      if (!was) return
      el.removeAttribute('data-pulling')
      if (distance >= THRESHOLD) void refresh()
      else place(el, 0)
    }

    const touchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) begin(e.touches[0]?.clientY ?? 0)
    }
    const touchMove = (e: TouchEvent) => {
      if (move(e.touches[0]?.clientY ?? 0) && e.cancelable) e.preventDefault()
    }
    const pointerDown = (e: PointerEvent) => {
      if (e.pointerType !== 'touch' && e.button === 0) begin(e.clientY)
    }
    const pointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || !move(e.clientY)) return
      if (!el.hasPointerCapture(e.pointerId)) el.setPointerCapture(e.pointerId)
    }
    const pointerUp = (e: PointerEvent) => {
      if (e.pointerType !== 'touch') end()
    }
    const listeners = [
      ['touchstart', touchStart],
      ['touchmove', touchMove],
      ['touchend', end],
      ['touchcancel', end],
      ['pointerdown', pointerDown],
      ['pointermove', pointerMove],
      ['pointerup', pointerUp],
      ['pointercancel', pointerUp],
    ] as const
    for (const [type, fn] of listeners) {
      el.addEventListener(type, fn as EventListener, { passive: type !== 'touchmove' })
    }
    return () => {
      for (const [type, fn] of listeners) el.removeEventListener(type, fn as EventListener)
    }
  }, [refresh])

  const refreshing = status === 'refreshing'
  const smooth =
    'transition-[transform,opacity] duration-(--duration-normal,200ms) ease-out motion-reduce:transition-none'

  return (
    <div
      ref={root}
      data-slot="pull-to-refresh"
      aria-busy={refreshing || undefined}
      className={cn(
        'group/pull relative overflow-y-auto overscroll-y-contain data-[pulling]:select-none',
        className,
      )}
      {...props}
    >
      <Button
        variant="outline"
        size="sm"
        data-slot="pull-to-refresh-button"
        className="absolute top-2 left-1/2 z-10 -translate-x-1/2 not-focus:sr-only"
        onClick={() => void refresh()}
      >
        {labels.refresh}
      </Button>
      <div
        aria-hidden="true"
        data-slot="pull-to-refresh-indicator"
        className={cn(
          'pointer-events-none absolute inset-x-0 top-0 flex h-18 items-center justify-center text-muted-foreground group-data-[pulling]/pull:transition-none',
          smooth,
        )}
        style={{
          opacity: 'var(--pull, 0)',
          transform: 'translateY(calc(var(--pull-y, 0px) - 100%))',
        }}
      >
        {refreshing ? (
          <Spinner aria-hidden="true" className="size-6" />
        ) : (
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="size-6 -rotate-90"
            fill="none"
            strokeWidth={2.5}
          >
            <circle cx="12" cy="12" r="9" className="stroke-muted" />
            <circle
              cx="12"
              cy="12"
              r="9"
              strokeDasharray={RING}
              strokeLinecap="round"
              className="stroke-current"
              style={{ strokeDashoffset: `calc(${RING}px * (1 - var(--pull, 0)))` }}
            />
          </svg>
        )}
      </div>
      <div
        data-slot="pull-to-refresh-content"
        className={cn('group-data-[pulling]/pull:transition-none', smooth)}
        style={{ transform: 'translate3d(0, var(--pull-y, 0px), 0)' }}
      >
        {children}
      </div>
      <span role="status" className="sr-only">
        {refreshing ? labels.refreshing : status === 'done' ? labels.refreshed : ''}
      </span>
    </div>
  )
}

export { PullToRefresh }
