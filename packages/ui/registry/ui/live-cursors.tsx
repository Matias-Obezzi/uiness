'use client'

import * as React from 'react'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { useLabels } from '@/lib/labels'
import { cn } from '@/lib/utils'

/** A point across a container: 0 at the left or top edge, 1 at the right or bottom one. */
export interface CursorPoint {
  x: number
  y: number
}

export interface LiveCursor extends CursorPoint {
  /** Stable id of the person. Updates with the same id move the same cursor. */
  id: string
  /** Shown in the tag under the arrow. */
  name: string
  /** Any CSS color. The tag sets white text on it, so pick one dark enough to read. */
  color: string
  /** What they are typing in cursor chat. A bubble shows it while it is set. */
  message?: string
  /** Changes each time they click: a timestamp or a counter. Each new value plays a ripple. */
  click?: number
}

export interface LiveCursorsLabels {
  /** Name of the cursor chat field. */
  chat: string
  /** Placeholder of the cursor chat field. */
  chatPlaceholder: string
}

export const defaultLiveCursorsLabels: LiveCursorsLabels = {
  chat: 'Cursor chat',
  chatPlaceholder: 'Say something',
}

export interface LiveCursorsProps extends React.ComponentProps<'div'> {
  /** The other people's cursors. Send positions as often as you like: the arrows glide between them. */
  cursors: LiveCursor[]
  /** Milliseconds without news before a cursor fades out. It comes back with the next move. Default 5000. */
  idleTimeout?: number
  /**
   * Turns on cursor chat: "/" with the pointer over the container opens a field at the pointer.
   * Called with the text as it is typed, so others see it live, and with `''` when it closes.
   */
  onChat?: (message: string) => void
  /** Your color, for your chat bubble. Default the primary color. */
  color?: string
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<LiveCursorsLabels>
}

const TEXT_FIELD = 'input, textarea, select, [contenteditable]:not([contenteditable="false"])'
// After Enter the message stays this long for the others, the way a sent chat line would.
const LINGER = 3000

const place = (el: HTMLElement, x: number, y: number) => {
  // The overlay is a size container, so 100cqw is its width: the same 0–1 point lands in the
  // same spot on every screen size.
  el.style.transform = `translate(calc(${x} * 100cqw), calc(${y} * 100cqh))`
}

function Cursor({
  cursor,
  idleTimeout,
  reduced,
}: {
  cursor: LiveCursor
  idleTimeout: number
  reduced: boolean
}) {
  const ref = React.useRef<HTMLDivElement>(null)
  const rippleRef = React.useRef<HTMLSpanElement>(null)
  const pos = React.useRef<CursorPoint | null>(null)
  const lastUpdate = React.useRef(0)
  const seenClick = React.useRef(cursor.click)
  const { x, y, message, click } = cursor

  // Updates arrive sparse and uneven, so each one is reached in a straight glide that lasts as
  // long as the gap before it: the arrow keeps moving instead of hopping and waiting.
  React.useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const now = performance.now()
    const duration = Math.min(Math.max(now - lastUpdate.current, 16), 250)
    lastUpdate.current = now
    const from = pos.current
    if (!from || reduced) {
      pos.current = { x, y }
      place(el, x, y)
      return
    }
    const sx = from.x
    const sy = from.y
    let frame = requestAnimationFrame(function tick(time) {
      const t = Math.min(1, Math.max(0, (time - now) / duration))
      from.x = sx + (x - sx) * t
      from.y = sy + (y - sy) * t
      place(el, from.x, from.y)
      if (t < 1) frame = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(frame)
  }, [x, y, reduced])

  // biome-ignore lint/correctness/useExhaustiveDependencies: any news from the person wakes the cursor
  React.useEffect(() => {
    const el = ref.current
    if (!el) return
    delete el.dataset.idle
    const timer = setTimeout(() => {
      el.dataset.idle = ''
    }, idleTimeout)
    return () => clearTimeout(timer)
  }, [x, y, message, click, idleTimeout])

  React.useEffect(() => {
    if (click === seenClick.current) return
    seenClick.current = click
    const keyframes = reduced
      ? [{ opacity: 0.8 }, { opacity: 0 }]
      : [
          { opacity: 0.8, transform: 'scale(0.3)' },
          { opacity: 0, transform: 'scale(2)' },
        ]
    rippleRef.current?.animate?.(keyframes, { duration: 600, easing: 'ease-out' })
  }, [click, reduced])

  return (
    <div
      ref={ref}
      data-slot="live-cursor"
      style={{ '--live-cursor-color': cursor.color } as React.CSSProperties}
      className="absolute top-0 left-0 transition-opacity duration-500 will-change-transform data-idle:opacity-0 motion-reduce:transition-none"
    >
      <span
        ref={rippleRef}
        className="absolute -top-4 -left-4 size-8 rounded-full border-2 border-(--live-cursor-color) opacity-0"
      />
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="-translate-x-[3px] -translate-y-[3px] size-5 drop-shadow-sm"
      >
        <path
          d="M3 3L10.07 20.97L12.58 13.58L19.97 11.07L3 3Z"
          fill="var(--live-cursor-color)"
          stroke="white"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>
      <div
        className={cn(
          'absolute top-4 left-3 w-max max-w-56 rounded-xl rounded-tl-xs bg-(--live-cursor-color) px-2 py-0.5 text-white text-xs shadow-md',
          message && 'py-1.5',
        )}
      >
        <div className={cn('truncate font-medium', message && 'text-[0.625rem] opacity-80')}>
          {cursor.name}
        </div>
        {message && <div className="break-words text-sm leading-snug">{message}</div>}
      </div>
    </div>
  )
}

/**
 * Other people's cursors over a container: an arrow and a name tag in each person's color,
 * gliding between the positions you pass and fading out when they go quiet. Put it last inside
 * a positioned element; it covers it without catching the pointer. Positions are fractions of
 * the container, so people on different screen sizes point at the same thing.
 */
function LiveCursors({
  cursors,
  idleTimeout = 5000,
  onChat,
  color,
  labels: labelsProp,
  className,
  style,
  ...props
}: LiveCursorsProps) {
  const labels = useLabels('live-cursors', defaultLiveCursorsLabels, labelsProp)
  const reduced = useReducedMotion()
  const ref = React.useRef<HTMLDivElement>(null)
  const bubbleRef = React.useRef<HTMLDivElement>(null)
  const inputRef = React.useRef<HTMLInputElement>(null)
  const pointer = React.useRef<{ x: number; y: number } | null>(null)
  const returnFocus = React.useRef<HTMLElement | null>(null)
  // Set from the moment the chat starts closing, so the blur that closing causes is ignored.
  const closing = React.useRef(false)
  const linger = React.useRef<ReturnType<typeof setTimeout>>(undefined)
  const [chat, setChat] = React.useState<{ x: number; y: number } | null>(null)
  const [text, setText] = React.useState('')
  const chatOn = onChat !== undefined

  // Where the local pointer is, and "/" to open the chat there.
  React.useEffect(() => {
    const parent = ref.current?.parentElement
    if (!parent || !chatOn) return
    const clamp = (x: number, y: number) => ({
      x: Math.max(0, Math.min(x, parent.clientWidth - 224)),
      y: Math.max(0, Math.min(y, parent.clientHeight - 48)),
    })
    const onMove = (e: PointerEvent) => {
      const rect = parent.getBoundingClientRect()
      pointer.current = { x: e.clientX - rect.left, y: e.clientY - rect.top }
      const bubble = bubbleRef.current
      if (bubble) {
        // The bubble rides along with the pointer while it is open.
        const p = clamp(pointer.current.x, pointer.current.y)
        bubble.style.left = `${p.x}px`
        bubble.style.top = `${p.y}px`
      }
    }
    const onLeave = () => {
      pointer.current = null
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return
      if ((e.target as Element | null)?.closest?.(TEXT_FIELD)) return
      if (!pointer.current && !parent.contains(document.activeElement)) return
      // Keeps the "/" out of the field that is about to take focus.
      e.preventDefault()
      returnFocus.current = document.activeElement as HTMLElement | null
      const p = pointer.current ?? { x: parent.clientWidth / 2, y: parent.clientHeight / 2 }
      clearTimeout(linger.current)
      closing.current = false
      setChat(clamp(p.x, p.y))
    }
    parent.addEventListener('pointermove', onMove, { passive: true })
    parent.addEventListener('pointerleave', onLeave)
    document.addEventListener('keydown', onKey)
    return () => {
      parent.removeEventListener('pointermove', onMove)
      parent.removeEventListener('pointerleave', onLeave)
      document.removeEventListener('keydown', onKey)
    }
  }, [chatOn])

  React.useEffect(() => {
    if (chat) inputRef.current?.focus()
  }, [chat])

  React.useEffect(() => () => clearTimeout(linger.current), [])

  /** `keep` leaves the message up for a moment; `restore` puts focus back where "/" was pressed. */
  const close = (keep: boolean, restore: boolean) => {
    if (closing.current) return
    closing.current = true
    setChat(null)
    setText('')
    clearTimeout(linger.current)
    if (keep && text) linger.current = setTimeout(() => onChat?.(''), LINGER)
    else onChat?.('')
    const back = returnFocus.current
    returnFocus.current = null
    if (restore && back?.isConnected && back !== document.body) back.focus()
  }

  return (
    <div
      ref={ref}
      data-slot="live-cursors"
      className={cn(
        'pointer-events-none absolute inset-0 z-(--z-raised,10) overflow-hidden [container-type:size]',
        className,
      )}
      style={style}
      {...props}
    >
      <div aria-hidden="true">
        {cursors.map((cursor) => (
          <Cursor key={cursor.id} cursor={cursor} idleTimeout={idleTimeout} reduced={reduced} />
        ))}
      </div>
      {chat && (
        <div
          ref={bubbleRef}
          data-slot="live-cursors-chat"
          style={
            {
              left: chat.x,
              top: chat.y,
              '--live-cursor-color': color ?? 'var(--primary)',
            } as React.CSSProperties
          }
          className="pointer-events-auto absolute ms-3 mt-4 rounded-xl rounded-tl-xs bg-(--live-cursor-color) px-2 py-1.5 shadow-md"
        >
          <input
            ref={inputRef}
            value={text}
            aria-label={labels.chat}
            placeholder={labels.chatPlaceholder}
            enterKeyHint="send"
            className="w-48 bg-transparent text-sm text-white outline-none placeholder:text-white/70"
            onChange={(e) => {
              setText(e.target.value)
              onChat?.(e.target.value)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape' || e.key === 'Enter') {
                e.preventDefault()
                e.stopPropagation()
                close(e.key === 'Enter', true)
              }
            }}
            onBlur={() => close(false, false)}
          />
        </div>
      )}
    </div>
  )
}

export interface UseLocalCursorOptions {
  /** Called with your pointer as a 0–1 point, at most once per `interval`, and with `null` when it leaves. */
  onMove: (point: CursorPoint | null) => void
  /** Called with the point of each press, to play a ripple for the others. */
  onClick?: (point: CursorPoint) => void
  /** Milliseconds between reports. The last position always gets through. Default 50. */
  interval?: number
}

/**
 * Reports the local pointer over `ref` as 0–1 points, throttled, ready to send to the others.
 * Leading and trailing: the first move goes out at once, and the position where the pointer
 * stops is never dropped.
 */
function useLocalCursor(
  ref: React.RefObject<HTMLElement | null>,
  { onMove, onClick, interval = 50 }: UseLocalCursorOptions,
) {
  const handlers = React.useRef({ onMove, onClick })
  React.useEffect(() => {
    handlers.current = { onMove, onClick }
  })

  React.useEffect(() => {
    const el = ref.current
    if (!el) return
    let last = 0
    let timer: ReturnType<typeof setTimeout> | undefined
    let pending: CursorPoint | null = null
    const toPoint = (e: PointerEvent): CursorPoint => {
      const rect = el.getBoundingClientRect()
      return {
        x: rect.width ? (e.clientX - rect.left) / rect.width : 0,
        y: rect.height ? (e.clientY - rect.top) / rect.height : 0,
      }
    }
    const flush = () => {
      timer = undefined
      last = performance.now()
      if (pending) handlers.current.onMove(pending)
    }
    const move = (e: PointerEvent) => {
      pending = toPoint(e)
      const wait = interval - (performance.now() - last)
      if (wait <= 0) {
        clearTimeout(timer)
        flush()
      } else timer ??= setTimeout(flush, wait)
    }
    const leave = () => {
      clearTimeout(timer)
      timer = undefined
      pending = null
      handlers.current.onMove(null)
    }
    const down = (e: PointerEvent) => handlers.current.onClick?.(toPoint(e))
    el.addEventListener('pointermove', move, { passive: true })
    el.addEventListener('pointerleave', leave)
    el.addEventListener('pointerdown', down)
    return () => {
      clearTimeout(timer)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerleave', leave)
      el.removeEventListener('pointerdown', down)
    }
  }, [ref, interval])
}

export { LiveCursors, useLocalCursor }
