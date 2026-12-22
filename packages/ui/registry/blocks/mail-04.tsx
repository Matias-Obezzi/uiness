'use client'

import {
  ArchiveIcon,
  ClockIcon,
  PartyPopperIcon,
  ReplyIcon,
  SendIcon,
  Undo2Icon,
} from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { confetti } from '@/components/ui/confetti'
import { Kbd } from '@/components/ui/kbd'
import { Progress } from '@/components/ui/progress'
import { Textarea } from '@/components/ui/textarea'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/utils'

export interface FocusEmail {
  id: string
  from: string
  email?: string
  subject: string
  body: string
  /** ISO date. */
  date: string
}

export type FocusAction = 'archive' | 'snooze' | 'reply'

export interface Mail04Labels {
  title: string
  /** `{done}` and `{total}` are replaced. */
  progress: string
  archive: string
  snooze: string
  reply: string
  undo: string
  snoozeUntil: string
  laterToday: string
  tomorrow: string
  nextWeek: string
  cancel: string
  replyPlaceholder: string
  send: string
  /** `{subject}` is replaced. */
  archived: string
  /** `{subject}` and `{date}` are replaced. */
  snoozed: string
  /** `{subject}` is replaced. */
  replied: string
  doneTitle: string
  doneText: string
  hint: string
}

export interface Mail04Props extends React.ComponentProps<'section'> {
  /** The pile, top first. Read once, on mount. */
  emails?: FocusEmail[]
  onArchive?: (id: string) => void
  /** Called with the id and the ISO date the email comes back. */
  onSnooze?: (id: string, until: string) => void
  /** Called with the reply's text; the email then leaves the pile. */
  onReply?: (id: string, text: string) => void
  /** Called when Undo brings an email back, with what had been done to it. */
  onUndo?: (id: string, action: FocusAction) => void
  locale?: string
  labels?: Partial<Mail04Labels>
}

const defaultLabels: Mail04Labels = {
  title: 'Focus',
  progress: '{done} of {total} done',
  archive: 'Archive',
  snooze: 'Snooze',
  reply: 'Reply',
  undo: 'Undo',
  snoozeUntil: 'Snooze until',
  laterToday: 'Later today',
  tomorrow: 'Tomorrow',
  nextWeek: 'Next week',
  cancel: 'Cancel',
  replyPlaceholder: 'A quick answer…',
  send: 'Send',
  archived: 'Archived {subject}.',
  snoozed: 'Snoozed {subject} until {date}.',
  replied: 'Replied to {subject}.',
  doneTitle: 'Inbox zero',
  doneText: 'Nothing left to sort. Go do something you enjoy.',
  hint: 'Swipe right to archive, left to snooze.',
}

const ago = (minutes: number) => new Date(Date.now() - minutes * 60 * 1000).toISOString()

const makeDefaults = (): FocusEmail[] => [
  {
    id: 'f1',
    from: 'Camille Laurent',
    email: 'camille@acme.com',
    subject: 'Offsite venue shortlist',
    body: 'I narrowed the venues down to three. The lake house has the best rooms for workshops, the farm is cheapest, and the city loft is easiest to reach by train.\n\nCan you pick a favourite by Thursday?',
    date: ago(14),
  },
  {
    id: 'f2',
    from: 'Bruna Lima',
    email: 'bruna@example.com',
    subject: 'Lunch on Friday?',
    body: 'There is a new place by the river that does great dumplings. Noon?',
    date: ago(60 * 2),
  },
  {
    id: 'f3',
    from: 'Billing',
    email: 'billing@example.com',
    subject: 'Your invoice for November',
    body: 'Thanks for your payment of $24.00. Your receipt is in your account.',
    date: ago(60 * 9),
  },
  {
    id: 'f4',
    from: 'Kenji Sato',
    email: 'kenji@acme.com',
    subject: 'On call handover',
    body: 'Quiet week. Two alerts, both flaky disks, both replaced. The runbook is up to date.',
    date: ago(60 * 26),
  },
]

/** Past this share of the card's width, letting go acts. */
const THRESHOLD = 0.3
const LEAVE_MS = 250

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((part) => part.charAt(0))
    .slice(0, 2)
    .join('')
    .toUpperCase()

const isEditable = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))

/** When each snooze choice brings the email back. */
const snoozeTimes = () => {
  const now = new Date()
  const later = new Date(now.getTime() + 3 * 60 * 60 * 1000)
  const tomorrow = new Date(now)
  tomorrow.setDate(now.getDate() + 1)
  tomorrow.setHours(8, 0, 0, 0)
  const week = new Date(tomorrow)
  week.setDate(now.getDate() + ((8 - now.getDay()) % 7 || 7))
  return { laterToday: later, tomorrow, nextWeek: week }
}

/**
 * One email at a time, as a card on a short pile: swipe it right to archive, left to snooze
 * until later today, tomorrow or next week, or answer it in place. Arrow keys, e, s and r do
 * the same, Undo brings the last one back, and a bar counts the way to an empty inbox.
 */
function Mail04({
  emails: emailsProp,
  onArchive,
  onSnooze,
  onReply,
  onUndo,
  locale,
  labels: labelsProp,
  className,
  onKeyDown,
  ...props
}: Mail04Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const reduced = useReducedMotion()
  const [emails] = React.useState(() => emailsProp ?? makeDefaults())
  const [history, setHistory] = React.useState<{ id: string; action: FocusAction }[]>([])
  const [dx, setDx] = React.useState(0)
  const [dragging, setDragging] = React.useState(false)
  // Measured as a drag starts: render cannot read the DOM.
  const [cardWidth, setCardWidth] = React.useState(320)
  const [leaving, setLeaving] = React.useState<'left' | 'right' | null>(null)
  const [panel, setPanel] = React.useState<'snooze' | 'reply' | null>(null)
  const [draft, setDraft] = React.useState('')
  const [announcement, setAnnouncement] = React.useState('')
  const cardRef = React.useRef<HTMLDivElement>(null)
  const doneRef = React.useRef<HTMLDivElement>(null)
  const replyRef = React.useRef<HTMLTextAreaElement>(null)
  const firstSnoozeRef = React.useRef<HTMLButtonElement>(null)
  const drag = React.useRef<{ id: number; x: number; y: number; started: boolean } | null>(null)

  const gone = new Set(history.map((h) => h.id))
  const remaining = emails.filter((e) => !gone.has(e.id))
  const top = remaining[0]
  const done = emails.length - remaining.length

  const time = React.useMemo(
    () => new Intl.DateTimeFormat(locale, { weekday: 'short', hour: 'numeric', minute: '2-digit' }),
    [locale],
  )

  // Focus follows the pile after a move. An effect, so it lands once the next card is drawn;
  // once the pile is empty it goes to the message that says so instead of being lost.
  const refocus = React.useRef(false)
  const focusCard = () => {
    refocus.current = true
  }
  const topId = top?.id
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs when the top card or the panel changes
  React.useEffect(() => {
    if (!refocus.current) return
    refocus.current = false
    ;(cardRef.current ?? doneRef.current)?.focus()
  }, [topId, panel])

  /** Takes the top email off the pile, flying it out first when motion is allowed. */
  const leave = (
    action: FocusAction,
    direction: 'left' | 'right',
    message: string,
    call: () => void,
  ) => {
    if (!top || leaving) return
    const commit = () => {
      setHistory((prev) => [...prev, { id: top.id, action }])
      setLeaving(null)
      setDx(0)
      setPanel(null)
      setDraft('')
      setAnnouncement(message)
      call()
      if (remaining.length === 1) confetti({ particleCount: 90, spread: 80, origin: { y: 0.6 } })
      focusCard()
    }
    if (reduced) return commit()
    setLeaving(direction)
    window.setTimeout(commit, LEAVE_MS)
  }

  const archive = () =>
    top &&
    leave('archive', 'right', labels.archived.replace('{subject}', top.subject), () =>
      onArchive?.(top.id),
    )

  const snooze = (until: Date) =>
    top &&
    leave(
      'snooze',
      'left',
      labels.snoozed.replace('{subject}', top.subject).replace('{date}', time.format(until)),
      () => onSnooze?.(top.id, until.toISOString()),
    )

  const sendReply = (event?: React.FormEvent) => {
    event?.preventDefault()
    const text = draft.trim()
    if (!top || !text) return
    leave('reply', 'right', labels.replied.replace('{subject}', top.subject), () =>
      onReply?.(top.id, text),
    )
  }

  const openPanel = (next: 'snooze' | 'reply') => {
    setDx(0)
    setPanel(next)
    requestAnimationFrame(() => (next === 'reply' ? replyRef : firstSnoozeRef).current?.focus())
  }

  const closePanel = () => {
    setPanel(null)
    setDraft('')
    focusCard()
  }

  const undo = () => {
    const last = history.at(-1)
    if (!last || leaving) return
    setHistory((prev) => prev.slice(0, -1))
    setPanel(null)
    setAnnouncement('')
    onUndo?.(last.id, last.action)
    focusCard()
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    onKeyDown?.(event)
    if (event.defaultPrevented || event.altKey) return
    if (event.key === 'Escape' && panel) closePanel()
    else if (isEditable(event.target)) return
    else if ((event.metaKey || event.ctrlKey) && event.key === 'z') undo()
    else if (event.metaKey || event.ctrlKey) return
    else if (panel === 'snooze' && ['1', '2', '3'].includes(event.key)) {
      const times = snoozeTimes()
      snooze([times.laterToday, times.tomorrow, times.nextWeek][Number(event.key) - 1] as Date)
    } else if (event.key === 'ArrowRight' || event.key === 'e') archive()
    else if (event.key === 'ArrowLeft' || event.key === 's') top && openPanel('snooze')
    else if (event.key === 'r') top && openPanel('reply')
    else if (event.key === 'u') undo()
    else return
    event.preventDefault()
  }

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (leaving || panel || (event.pointerType === 'mouse' && event.button !== 0)) return
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, started: false }
  }

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d || d.id !== event.pointerId) return
    const x = event.clientX - d.x
    if (!d.started) {
      if (Math.abs(x) < 8) return
      // A mostly vertical move is the page, or the card's text, scrolling.
      if (Math.abs(event.clientY - d.y) > Math.abs(x)) {
        drag.current = null
        return
      }
      d.started = true
      event.currentTarget.setPointerCapture?.(event.pointerId)
      setCardWidth(event.currentTarget.offsetWidth || 320)
      setDragging(true)
    }
    setDx(x)
  }

  const onPointerEnd = (event: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d || d.id !== event.pointerId) return
    drag.current = null
    if (!d.started) return
    setDragging(false)
    if (event.type === 'pointerup' && dx > cardWidth * THRESHOLD) archive()
    else if (event.type === 'pointerup' && dx < -cardWidth * THRESHOLD) openPanel('snooze')
    else setDx(0)
  }

  const toward = Math.min(1, Math.abs(dx) / (cardWidth * THRESHOLD))
  const sign = leaving === 'right' ? 1 : -1
  // Leaving goes by the card's own width, so it clears any stage.
  const transform = leaving
    ? `translateX(${sign * 140}%) rotate(${sign * 14}deg)`
    : `translateX(${dx}px) rotate(${dx / 24}deg)`
  const times = snoozeTimes()

  return (
    <section
      data-slot="block-mail-04"
      aria-label={labels.title}
      onKeyDown={handleKeyDown}
      className={cn('@container w-full overflow-hidden bg-background text-sm', className)}
      {...props}
    >
      <div className="mx-auto flex max-w-md flex-col gap-6 px-4 py-8">
        <header className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="font-semibold text-2xl tracking-tight">{labels.title}</h2>
            <span className="text-muted-foreground tabular-nums">
              {labels.progress
                .replace('{done}', String(done))
                .replace('{total}', String(emails.length))}
            </span>
          </div>
          <Progress
            value={emails.length ? (done / emails.length) * 100 : 100}
            aria-label={labels.title}
            className="h-1.5"
          />
        </header>

        <div className="relative h-[24rem]">
          {top ? (
            remaining
              .slice(0, 3)
              .map((email, i) => {
                const isTop = i === 0
                const depth = Math.max(0, i - (isTop ? 0 : toward))
                return (
                  <div
                    key={email.id}
                    ref={isTop ? cardRef : undefined}
                    tabIndex={isTop ? -1 : undefined}
                    aria-hidden={!isTop || undefined}
                    inert={!isTop || undefined}
                    {...(isTop && {
                      role: 'article',
                      'aria-label': email.subject,
                      'aria-keyshortcuts': 'e s r u ArrowLeft ArrowRight',
                      onPointerDown,
                      onPointerMove,
                      onPointerUp: onPointerEnd,
                      onPointerCancel: onPointerEnd,
                    })}
                    className={cn(
                      'absolute inset-0 flex flex-col overflow-hidden rounded-2xl border bg-card text-card-foreground shadow-lg outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
                      isTop && 'cursor-grab touch-pan-y select-none active:cursor-grabbing',
                      !dragging &&
                        'transition-transform duration-(--duration-normal,250ms) ease-(--easing-standard,ease-out) motion-reduce:transition-none',
                    )}
                    style={{
                      transform: isTop
                        ? transform
                        : `translateY(${depth * 14}px) scale(${1 - depth * 0.05})`,
                      zIndex: 3 - i,
                    }}
                  >
                    <div className="flex items-center gap-3 border-b p-4">
                      <span
                        aria-hidden
                        className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 font-medium text-primary"
                      >
                        {initials(email.from)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{email.from}</p>
                        {email.email && (
                          <p className="truncate text-muted-foreground text-xs">{email.email}</p>
                        )}
                      </div>
                      <time
                        dateTime={email.date}
                        className="shrink-0 text-muted-foreground text-xs"
                      >
                        {time.format(new Date(email.date))}
                      </time>
                    </div>
                    <div className="min-h-0 flex-1 overflow-y-auto p-4">
                      <h3 className="font-semibold text-lg leading-snug">{email.subject}</h3>
                      <p className="mt-2 whitespace-pre-wrap text-muted-foreground leading-relaxed">
                        {email.body}
                      </p>
                    </div>
                    {isTop && (
                      // What letting go will do, firmer as the card nears the threshold.
                      <span
                        aria-hidden
                        className={cn(
                          'pointer-events-none absolute bottom-4 flex items-center gap-1.5 rounded-full px-3 py-1.5 font-semibold text-white shadow-md [&_svg]:size-4',
                          dx < 0 ? 'right-4 bg-amber-700' : 'left-4 bg-emerald-700',
                        )}
                        style={{ opacity: toward }}
                      >
                        {dx < 0 ? <ClockIcon /> : <ArchiveIcon />}
                        {dx < 0 ? labels.snooze : labels.archive}
                      </span>
                    )}
                    {isTop && panel === 'reply' && (
                      <form
                        onSubmit={sendReply}
                        className="border-t p-3 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2"
                      >
                        <Textarea
                          ref={replyRef}
                          value={draft}
                          aria-label={labels.reply}
                          placeholder={labels.replyPlaceholder}
                          onChange={(event) => setDraft(event.target.value)}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter' && (event.metaKey || event.ctrlKey))
                              sendReply(event)
                          }}
                          className="min-h-16 resize-none"
                        />
                        <div className="mt-2 flex justify-end gap-2">
                          <Button type="button" variant="ghost" size="sm" onClick={closePanel}>
                            {labels.cancel}
                          </Button>
                          <Button type="submit" size="sm" disabled={!draft.trim()}>
                            <SendIcon aria-hidden />
                            {labels.send}
                          </Button>
                        </div>
                      </form>
                    )}
                  </div>
                )
              })
              .reverse()
          ) : (
            <div
              ref={doneRef}
              tabIndex={-1}
              className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed p-6 text-center outline-none motion-safe:animate-in motion-safe:zoom-in-95 motion-safe:fade-in-0"
            >
              <PartyPopperIcon aria-hidden className="size-10 text-primary" />
              <h3 className="font-semibold text-xl">{labels.doneTitle}</h3>
              <p className="max-w-xs text-muted-foreground">{labels.doneText}</p>
            </div>
          )}
        </div>

        {panel === 'snooze' ? (
          <fieldset className="flex flex-col gap-2 motion-safe:animate-in motion-safe:fade-in-0">
            <legend className="mb-2 font-medium">{labels.snoozeUntil}</legend>
            <div className="grid grid-cols-1 gap-2 @sm:grid-cols-3">
              {(['laterToday', 'tomorrow', 'nextWeek'] as const).map((key, i) => (
                <Button
                  key={key}
                  ref={i === 0 ? firstSnoozeRef : undefined}
                  variant="outline"
                  aria-keyshortcuts={String(i + 1)}
                  onClick={() => snooze(times[key])}
                  className="h-auto flex-col items-start gap-0.5 py-2 @sm:items-center"
                >
                  <span>{labels[key]}</span>
                  <span className="font-normal text-muted-foreground text-xs">
                    {time.format(times[key])}
                  </span>
                </Button>
              ))}
            </div>
            <Button variant="ghost" size="sm" onClick={closePanel} className="self-center">
              {labels.cancel}
            </Button>
          </fieldset>
        ) : (
          <div className="flex items-center justify-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              aria-label={labels.undo}
              title={labels.undo}
              aria-keyshortcuts="u"
              disabled={history.length === 0}
              onClick={undo}
            >
              <Undo2Icon />
            </Button>
            <Button
              variant="outline"
              disabled={!top}
              aria-keyshortcuts="s ArrowLeft"
              onClick={() => openPanel('snooze')}
            >
              <ClockIcon aria-hidden />
              {labels.snooze}
              <Kbd className="hidden @sm:inline-flex">s</Kbd>
            </Button>
            <Button
              variant="outline"
              disabled={!top}
              aria-keyshortcuts="r"
              onClick={() => openPanel('reply')}
            >
              <ReplyIcon aria-hidden />
              {labels.reply}
              <Kbd className="hidden @sm:inline-flex">r</Kbd>
            </Button>
            <Button disabled={!top} aria-keyshortcuts="e ArrowRight" onClick={archive}>
              <ArchiveIcon aria-hidden />
              {labels.archive}
              <Kbd className="hidden @sm:inline-flex">e</Kbd>
            </Button>
          </div>
        )}
        {top && <p className="text-center text-muted-foreground text-xs">{labels.hint}</p>}
        <p aria-live="polite" className="sr-only">
          {announcement}
        </p>
      </div>
    </section>
  )
}

export { Mail04 }
