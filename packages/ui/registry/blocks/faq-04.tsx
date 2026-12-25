'use client'

import { ArrowUpIcon, ChevronDownIcon, SparklesIcon, SquareIcon } from 'lucide-react'
import * as React from 'react'
import { GlowBorder } from '@/components/ui/glow-border'
import { Shimmer } from '@/components/ui/shimmer'
import { StreamingMarkdown } from '@/components/ui/streaming-markdown'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/utils'

export interface FaqItem {
  question: string
  /** Plain-string answers can be quoted by the built-in answerer; other nodes are linked to. */
  answer: React.ReactNode
}

export interface Faq04Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** An optional small line above the heading. Off unless you pass one. */
  eyebrow?: React.ReactNode | null
  title?: React.ReactNode
  /** The lead under the heading. `null` hides it. */
  description?: React.ReactNode | null
  items?: FaqItem[]
  /**
   * Streams the answer in markdown chunks, for example from your model with the questions as
   * context. Stop or a new question aborts `signal`. Leave out to answer from the questions
   * themselves, quoting the closest one.
   */
  ask?: (question: string, signal: AbortSignal) => AsyncIterable<string>
  /** Questions offered under the field. Default the first three. */
  suggestions?: string[]
  /** Placeholder and accessible name of the field. */
  askLabel?: string
  sendLabel?: string
  stopLabel?: string
  /** Shown while waiting for the first words. */
  thinkingLabel?: string
  /** Heading of the questions the answer draws on. */
  sourcesLabel?: string
  /** Heading of the full list. */
  allLabel?: string
  /** The built-in answer when no question is close, in markdown. */
  fallbackAnswer?: string
  /** Shown when `ask` fails. */
  errorLabel?: string
}

const defaultItems: FaqItem[] = [
  {
    question: 'Is there a free plan?',
    answer:
      'Yes. The **Starter** plan is free forever for up to three projects, with no credit card needed.',
  },
  {
    question: 'How does the 14-day trial work?',
    answer:
      'You get every Pro feature for 14 days. We remind you three days before it ends, and nothing is charged unless you pick a plan.',
  },
  {
    question: 'Where is my data stored?',
    answer:
      'In the EU or the US, your choice, encrypted at rest and in transit. You can export all of it in open formats.',
  },
  {
    question: 'Can I cancel at any time?',
    answer:
      'Yes, from the billing page, in two clicks. Your workspace stays readable for 90 days so you can export everything.',
  },
  {
    question: 'Do you offer discounts for nonprofits?',
    answer:
      'We do: **50% off** any paid plan for registered nonprofits, schools and students. Write to us from your organisation’s address.',
  },
  {
    question: 'Which integrations are available?',
    answer:
      'Slack, GitHub, Linear, Figma and Notion out of the box, plus webhooks and a REST API for everything else.',
  },
]

const fold = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
const words = (text: string) =>
  fold(text)
    .split(/[^\p{L}\p{N}]+/u)
    .filter((w) => w.length > 2)

/**
 * Indexes of the questions closest to `query`, best first, at most `limit`. A word counts double
 * in a question and once in an answer, divided by how many items use it, so words every item
 * has ("how", "you") weigh little; matches under 40% of the best are dropped.
 */
export function rankQuestions(query: string, items: FaqItem[], limit = 3) {
  // shortcut: word overlap, no stemming or synonyms; pass `ask` with real search for big lists.
  const texts = items.map((item) => ({
    q: new Set(words(item.question)),
    a: new Set(typeof item.answer === 'string' ? words(item.answer) : []),
  }))
  const scores = items.map(() => 0)
  for (const word of new Set(words(query))) {
    const users = texts.filter((t) => t.q.has(word) || t.a.has(word)).length
    texts.forEach((t, i) => {
      scores[i] =
        (scores[i] as number) + ((t.q.has(word) ? 2 : 0) + (t.a.has(word) ? 1 : 0)) / (users || 1)
    })
  }
  // Drop matches far weaker than the best, which share only a common word with the query.
  const floor = Math.max(...scores, 0) * 0.4
  return scores
    .map((score, i) => ({ score, i }))
    .filter((s) => s.score > 0 && s.score >= floor)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((s) => s.i)
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

type Status = 'idle' | 'thinking' | 'streaming' | 'done' | 'error'

/**
 * An FAQ you can ask in your own words. The answer streams in as markdown, framed by a glow while
 * it arrives, and lists the questions it draws on; each one jumps to its full answer in the list
 * below and opens it. Pass `ask` to answer with your model; without it the closest question is
 * quoted. With reduced motion the built-in answer appears at once.
 */
function Faq04({
  eyebrow,
  title = 'Ask us anything',
  description = 'Type a question in your own words. Answers come from the questions below.',
  items = defaultItems,
  ask,
  suggestions = items.slice(0, 3).map((item) => item.question),
  askLabel = 'Ask a question…',
  sendLabel = 'Ask',
  stopLabel = 'Stop',
  thinkingLabel = 'Looking through the answers…',
  sourcesLabel = 'Sources',
  allLabel = 'All questions',
  fallbackAnswer = 'I could not find that in our FAQ. Try other words, or browse **all questions** below.',
  errorLabel = 'Something went wrong. Try again in a moment.',
  className,
  ...props
}: Faq04Props) {
  const headingId = React.useId()
  const reduced = useReducedMotion()
  const [value, setValue] = React.useState('')
  const [asked, setAsked] = React.useState('')
  const [answer, setAnswer] = React.useState('')
  const [sources, setSources] = React.useState<number[]>([])
  const [status, setStatus] = React.useState<Status>('idle')
  const controller = React.useRef<AbortController | null>(null)
  const busy = status === 'thinking' || status === 'streaming'

  React.useEffect(() => () => controller.current?.abort(), [])

  async function* quote(question: string) {
    const best = rankQuestions(question, items, 1)[0]
    const item = best === undefined ? undefined : items[best]
    const text = !item
      ? fallbackAnswer
      : typeof item.answer === 'string'
        ? `${item.answer}\n\nMore under **${item.question}** below.`
        : `See **${item.question}** below.`
    await wait(reduced ? 0 : 600)
    if (reduced) {
      yield text
      return
    }
    // Word by word, keeping the spaces, the way a model streams.
    for (const word of text.split(/(?<=\s)/)) {
      await wait(30)
      yield word
    }
  }

  const submit = async (text: string) => {
    const question = text.trim()
    if (!question) return
    controller.current?.abort()
    const run = new AbortController()
    controller.current = run
    setValue('')
    setAsked(question)
    setAnswer('')
    setSources(rankQuestions(question, items))
    setStatus('thinking')
    try {
      for await (const chunk of (ask ?? quote)(question, run.signal)) {
        if (run.signal.aborted) return
        setAnswer((a) => a + chunk)
        setStatus('streaming')
      }
      if (!run.signal.aborted) setStatus('done')
    } catch {
      if (!run.signal.aborted) setStatus('error')
    }
  }

  const stop = () => {
    controller.current?.abort()
    setStatus('done')
  }

  const open = (i: number) => {
    const el = document.getElementById(`${headingId}-q${i}`) as HTMLDetailsElement | null
    if (!el) return
    el.open = true
    el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' })
    el.querySelector('summary')?.focus({ preventScroll: true })
  }

  return (
    <section
      data-slot="block-faq-04"
      aria-labelledby={headingId}
      className={cn('@container relative w-full overflow-hidden', className)}
      {...props}
    >
      {/* A soft wash of the primary color behind the field. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-96 bg-[radial-gradient(ellipse_at_top,color-mix(in_oklab,var(--primary)_14%,transparent),transparent_70%)]"
      />
      <div className="relative mx-auto max-w-3xl px-6 py-16 @3xl:py-24">
        <div className="text-center">
          {eyebrow != null && (
            <p className="mb-3 inline-flex items-center gap-1.5 text-eyebrow text-muted-foreground uppercase">
              <SparklesIcon aria-hidden className="size-3.5" />
              {eyebrow}
            </p>
          )}
          <h2 id={headingId} className="text-balance text-title">
            {title}
          </h2>
          {description != null && (
            <p className="mt-4 text-pretty text-lead text-muted-foreground">{description}</p>
          )}
        </div>

        <GlowBorder active={busy} className="mt-8 grid w-full">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              void submit(value)
            }}
            className="flex items-center gap-2 rounded-2xl border bg-background p-2 pl-4 shadow-sm has-[input:focus-visible]:ring-[3px] has-[input:focus-visible]:ring-ring/50"
          >
            <input
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder={askLabel}
              aria-label={askLabel.replace(/…$/, '')}
              enterKeyHint="send"
              className="h-10 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
            />
            {busy ? (
              <button
                type="button"
                onClick={stop}
                aria-label={stopLabel}
                className="relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] flex size-10 shrink-0 items-center justify-center rounded-xl bg-foreground text-background outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                <SquareIcon aria-hidden className="size-3.5 fill-current" />
              </button>
            ) : (
              <button
                type="submit"
                aria-label={sendLabel}
                disabled={!value.trim()}
                className="relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground outline-none transition-opacity focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-40"
              >
                <ArrowUpIcon aria-hidden className="size-4" />
              </button>
            )}
          </form>
        </GlowBorder>

        {suggestions.length > 0 && (
          <ul className="mt-3 flex flex-wrap justify-center gap-2">
            {suggestions.map((s) => (
              <li key={s}>
                <button
                  type="button"
                  onClick={() => void submit(s)}
                  className="relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] rounded-full border bg-background px-3 py-1 text-muted-foreground text-xs outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
                >
                  {s}
                </button>
              </li>
            ))}
          </ul>
        )}

        {/* Read out once the answer is complete: `aria-busy` holds it back while it streams. */}
        <div aria-live="polite" aria-busy={busy || undefined}>
          {status !== 'idle' && (
            <div
              data-slot="block-faq-04-answer"
              className="mt-8 rounded-2xl border bg-card p-5 text-card-foreground shadow-sm motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2"
            >
              <p className="font-medium text-sm">{asked}</p>
              <div className="mt-3 flex gap-3">
                <span
                  aria-hidden
                  className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground"
                >
                  <SparklesIcon className="size-3.5" />
                </span>
                <div className="min-w-0 flex-1 pt-0.5">
                  {status === 'thinking' ? (
                    <Shimmer className="text-sm">{thinkingLabel}</Shimmer>
                  ) : status === 'error' ? (
                    <p role="alert" className="text-destructive text-sm">
                      {errorLabel}
                    </p>
                  ) : (
                    <StreamingMarkdown streaming={status === 'streaming'}>
                      {answer}
                    </StreamingMarkdown>
                  )}
                </div>
              </div>
              {sources.length > 0 && status !== 'thinking' && (
                <div className="mt-4 border-t pt-4">
                  <p className="text-muted-foreground text-xs">{sourcesLabel}</p>
                  <ol className="mt-2 flex flex-wrap gap-2">
                    {sources.map((i, n) => (
                      <li key={i}>
                        <a
                          href={`#${headingId}-q${i}`}
                          onClick={(e) => {
                            e.preventDefault()
                            open(i)
                          }}
                          className="relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] inline-flex items-center gap-2 rounded-full border bg-background py-1 pr-3 pl-1 text-xs outline-none transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50"
                        >
                          <span
                            aria-hidden
                            className="flex size-5 items-center justify-center rounded-full bg-muted font-medium tabular-nums"
                          >
                            {n + 1}
                          </span>
                          {items[i]?.question}
                        </a>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          )}
        </div>

        <h3 className="mt-14 font-semibold text-lg">{allLabel}</h3>
        <div className="mt-4 border-t [interpolate-size:allow-keywords]">
          {items.map((item, i) => (
            <details
              key={item.question}
              id={`${headingId}-q${i}`}
              className="group scroll-mt-24 border-b details-content:h-0 details-content:overflow-clip details-content:transition-[height,content-visibility] details-content:duration-(--duration-slow,300ms) details-content:ease-emphasized details-content:[transition-behavior:allow-discrete] open:details-content:h-auto motion-reduce:details-content:transition-none"
            >
              <summary className="-mx-2 flex cursor-pointer list-none items-center justify-between gap-6 rounded-lg px-2 py-4 text-left font-medium outline-none transition-colors hover:text-foreground/80 focus-visible:ring-[3px] focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
                {item.question}
                <ChevronDownIcon
                  aria-hidden
                  className="size-4 shrink-0 text-muted-foreground transition-transform duration-(--duration-slow,300ms) ease-emphasized group-open:rotate-180 motion-reduce:transition-none"
                />
              </summary>
              <div className="pr-10 pb-5 text-muted-foreground text-sm">
                {typeof item.answer === 'string' ? (
                  <StreamingMarkdown>{item.answer}</StreamingMarkdown>
                ) : (
                  item.answer
                )}
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}

export { Faq04 }
