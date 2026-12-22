'use client'

import { CheckIcon } from 'lucide-react'
import * as React from 'react'
import { flushSync } from 'react-dom'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { useLabels, useLocale } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface PollLabels {
  /** The button that casts a multiple choice vote. */
  vote: string
  /** A vote count, on each option and for the whole poll. */
  votes: (count: number) => string
  /** Gets the time left as the locale writes it, "in 2 hours". */
  endsIn: (time: string) => string
  /** Shown once the poll has closed. */
  closed: string
  /** Read out next to the options the visitor picked. */
  yourVote: string
}

export const defaultPollLabels: PollLabels = {
  vote: 'Vote',
  votes: (count) => `${count} ${count === 1 ? 'vote' : 'votes'}`,
  endsIn: (time) => `Ends ${time}`,
  closed: 'Final results',
  yourVote: 'Your vote',
}

export interface PollOption {
  id: string
  label: React.ReactNode
  /** Votes so far. */
  votes: number
}

export interface PollProps extends Omit<React.ComponentProps<'section'>, 'defaultValue'> {
  question: React.ReactNode
  options: PollOption[]
  /** Let the visitor pick more than one option, then press Vote. Default false. */
  multiple?: boolean
  /** The options the visitor already voted for: the poll opens on the results. Their votes are in `votes`. */
  defaultValue?: string[]
  /** Called with the picked option ids. The poll adds them to the counts on its own. */
  onVote?: (ids: string[]) => void
  /** When voting closes. It shows "Ends in 2 hours" until then and only results after. */
  endsAt?: Date | string | number
  /** Only show the results. */
  closed?: boolean
  /** BCP 47 tag for the time left. Default the `LabelsProvider`'s, then the browser's. */
  locale?: string
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<PollLabels>
}

/** "in 5 minutes", "in 2 hours", "in 3 days". */
function timeLeft(ms: number, locale?: string) {
  const [unit, size]: [Intl.RelativeTimeFormatUnit, number] =
    ms < 3_600_000
      ? ['minute', 60_000]
      : ms < 86_400_000
        ? ['hour', 3_600_000]
        : ['day', 86_400_000]
  return new Intl.RelativeTimeFormat(locale).format(Math.max(1, Math.round(ms / size)), unit)
}

/**
 * A question with options. A single choice poll votes on the click; a multiple choice one
 * takes checks and a Vote button. Then the options turn into bars that grow to their share,
 * with the counts, a check on the visitor's picks and the leading option in the primary color.
 * Past `endsAt`, or with `closed`, it only shows the results.
 */
function Poll({
  question,
  options,
  multiple = false,
  defaultValue,
  onVote,
  endsAt,
  closed: closedProp = false,
  locale: localeProp,
  labels: labelsProp,
  className,
  ...props
}: PollProps) {
  const labels = useLabels('poll', defaultPollLabels, labelsProp)
  const locale = useLocale(localeProp)
  const questionId = React.useId()
  const [voted, setVoted] = React.useState<string[]>(defaultValue ?? [])
  // Votes cast here, added on top of `votes`; the ones in `defaultValue` are already counted.
  const [cast, setCast] = React.useState<string[]>([])
  const [picked, setPicked] = React.useState<string[]>([])
  const results = React.useRef<HTMLUListElement>(null)

  const end = endsAt === undefined ? undefined : new Date(endsAt).getTime()
  const [now, setNow] = React.useState(() => Date.now())
  React.useEffect(() => {
    if (end === undefined) return
    // Keep the time left current, and close right on the end.
    const tick = () => setNow(Date.now())
    const interval = setInterval(tick, 60_000)
    const last = setTimeout(tick, Math.max(0, end - Date.now()))
    return () => {
      clearInterval(interval)
      clearTimeout(last)
    }
  }, [end])
  const closed = closedProp || (end !== undefined && now >= end)
  const showResults = closed || voted.length > 0

  const counts = options.map((o) => o.votes + (cast.includes(o.id) ? 1 : 0))
  const total = counts.reduce((a, b) => a + b, 0)
  const top = Math.max(0, ...counts)

  const vote = (ids: string[]) => {
    if (ids.length === 0) return
    flushSync(() => {
      setVoted(ids)
      setCast(ids)
    })
    // The button just pressed is gone, so focus lands on the results that replaced it.
    results.current?.focus()
    onVote?.(ids)
  }

  return (
    <section
      data-slot="poll"
      data-state={closed ? 'closed' : showResults ? 'voted' : 'open'}
      aria-labelledby={questionId}
      className={cn(
        'flex flex-col gap-3 rounded-xl border bg-card p-4 text-card-foreground',
        className,
      )}
      {...props}
    >
      <h3 id={questionId} className="font-medium leading-snug">
        {question}
      </h3>

      {showResults ? (
        <ul
          ref={results}
          tabIndex={-1}
          aria-labelledby={questionId}
          data-slot="poll-results"
          className="flex flex-col gap-2 rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          {options.map((option, i) => {
            const count = counts[i] ?? 0
            const share = total ? Math.round((count / total) * 100) : 0
            const mine = voted.includes(option.id)
            const leading = count > 0 && count === top
            return (
              <li
                key={option.id}
                data-slot="poll-result"
                data-leading={leading ? '' : undefined}
                data-voted={mine ? '' : undefined}
                className="relative flex min-h-9 items-center gap-2 overflow-hidden rounded-md px-3 text-sm"
              >
                <span
                  aria-hidden="true"
                  data-slot="poll-bar"
                  className={cn(
                    'absolute inset-y-0 start-0 w-(--share) rounded-md bg-foreground/10 transition-[width] duration-700 ease-(--easing-emphasized,cubic-bezier(0.16,1,0.3,1)) starting:w-0 motion-reduce:transition-none',
                    leading && 'bg-primary/25',
                  )}
                  style={{ '--share': `${share}%` } as React.CSSProperties}
                />
                <span className={cn('relative min-w-0 flex-1 truncate', leading && 'font-medium')}>
                  {option.label}
                </span>
                {mine && (
                  <span className="relative flex text-primary">
                    <CheckIcon aria-hidden="true" className="size-4" />
                    <span className="sr-only">{labels.yourVote}</span>
                  </span>
                )}
                <span className="relative text-muted-foreground text-xs tabular-nums">
                  {labels.votes(count)}
                </span>
                <span
                  className={cn('relative w-10 text-end tabular-nums', leading && 'font-semibold')}
                >
                  {share}%
                </span>
              </li>
            )
          })}
        </ul>
      ) : multiple ? (
        <fieldset aria-labelledby={questionId} className="flex flex-col gap-1">
          {options.map((option) => {
            const id = `${questionId}-${option.id}`
            return (
              <label
                key={option.id}
                htmlFor={id}
                className="flex min-h-9 cursor-pointer items-center gap-3 rounded-md border px-3 text-sm hover:bg-accent"
              >
                <Checkbox
                  id={id}
                  checked={picked.includes(option.id)}
                  onCheckedChange={(checked) =>
                    setPicked((p) =>
                      checked ? [...p, option.id] : p.filter((x) => x !== option.id),
                    )
                  }
                />
                {option.label}
              </label>
            )
          })}
          <Button
            className="mt-2 self-start"
            disabled={picked.length === 0}
            onClick={() => vote(picked)}
          >
            {labels.vote}
          </Button>
        </fieldset>
      ) : (
        <ul aria-labelledby={questionId} className="flex flex-col gap-1">
          {options.map((option) => (
            <li key={option.id}>
              <Button
                variant="outline"
                className="h-auto min-h-9 w-full justify-start whitespace-normal py-2 text-start pointer-coarse:h-auto pointer-coarse:min-h-11"
                onClick={() => vote([option.id])}
              >
                {option.label}
              </Button>
            </li>
          ))}
        </ul>
      )}

      <p data-slot="poll-footer" className="text-muted-foreground text-xs">
        {labels.votes(total)}
        {closed
          ? ` · ${labels.closed}`
          : end !== undefined && ` · ${labels.endsIn(timeLeft(end - now, locale))}`}
      </p>
    </section>
  )
}

export { Poll }
