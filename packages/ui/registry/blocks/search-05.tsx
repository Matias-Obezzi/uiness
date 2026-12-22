'use client'

import { ArrowRightIcon, CornerDownRightIcon, RotateCcwIcon, SparklesIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { SearchField } from '@/components/ui/search-field'
import { Skeleton } from '@/components/ui/skeleton'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/utils'

export interface AnswerSource {
  title: string
  url: string
}

export interface AiAnswer {
  /** The answer. `[1]`, `[2]`… cite the sources by their place in `sources`. */
  text: string
  sources: AnswerSource[]
  /** Questions offered to ask next. */
  followUps?: string[]
}

export interface Search05Labels {
  placeholder: string
  followUp: string
  answer: string
  sources: string
  related: string
  searching: string
  ready: string
  error: string
  retry: string
  /** The name of a citation, like "Source 2: …". */
  source: (n: number, title: string) => string
}

export interface Search05Props extends React.ComponentProps<'section'> {
  /** The question asked when the block opens. Empty waits for one. */
  defaultQuery?: string
  /** Answers a question. Return a promise while it searches; a rejection offers a retry. */
  ask?: (question: string, history: string[]) => AiAnswer | Promise<AiAnswer>
  labels?: Partial<Search05Labels>
}

const defaultLabels: Search05Labels = {
  placeholder: 'Ask anything…',
  followUp: 'Ask a follow-up…',
  answer: 'Answer',
  sources: 'Sources',
  related: 'Related',
  searching: 'Searching sources…',
  ready: 'Answer ready',
  error: 'Something went wrong while answering.',
  retry: 'Try again',
  source: (n, title) => `Source ${n}: ${title}`,
}

const heatPumpSources: AnswerSource[] = [
  { title: 'How heat pumps work, explained', url: 'https://www.energy.example/heat-pumps' },
  {
    title: 'Cold climate heat pump field study',
    url: 'https://www.nrel.example/cold-climate-study',
  },
  {
    title: 'Heat pump efficiency below freezing',
    url: 'https://www.buildingscience.example/cop-cold',
  },
  { title: 'Do I need a backup heater?', url: 'https://forum.homeowners.example/t/backup-heat' },
]

const canned: Record<string, AiAnswer> = {
  'how do heat pumps work in cold climates?': {
    text: 'A heat pump moves heat instead of making it: even at −15 °C outdoor air holds heat, and the refrigerant boils cold enough to absorb it [1]. Cold climate models use variable speed compressors and vapor injection to keep working down to about −25 °C [2]. Efficiency drops as it gets colder, but most units still deliver two units of heat per unit of electricity near −10 °C [3]. In the coldest places, a small backup heater covers the few hours below the unit’s limit [4].',
    sources: heatPumpSources,
    followUps: [
      'What does a cold climate heat pump cost to run?',
      'Do heat pumps work with radiators?',
      'How big a heat pump does my house need?',
    ],
  },
}

/** Stands in for a search engine: a short wait, then a fixed answer. */
const defaultAsk = (question: string): Promise<AiAnswer> =>
  new Promise((resolve) =>
    setTimeout(
      () =>
        resolve(
          canned[question.trim().toLowerCase()] ?? {
            text: `The sources agree on the basics of “${question.trim()}”: sizing the unit to the house matters more than the brand [1], and a heat load calculation is the reliable way to size it [3]. Running costs depend mostly on your electricity price and how well the house holds heat [2].`,
            sources: heatPumpSources.slice(0, 3),
            followUps: ['How do heat pumps work in cold climates?'],
          },
        ),
      900,
    ),
  )

type Turn = { id: number; question: string; answer?: AiAnswer; failed?: boolean }

const domain = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

/**
 * The answer, written out a few words at a time, with its citations as links that light up
 * the source they point to. Reduced motion shows it whole.
 */
function Answer({
  answer,
  labels,
  onCite,
}: {
  answer: AiAnswer
  labels: Search05Labels
  onCite: (n: number | null) => void
}) {
  const reduce = useReducedMotion()
  const [count, setCount] = React.useState(0)
  React.useEffect(() => {
    if (reduce || count >= answer.text.length) return
    const timer = setTimeout(() => setCount((c) => c + 6), 30)
    return () => clearTimeout(timer)
  }, [count, answer.text, reduce])
  const budget = reduce ? answer.text.length : count

  let used = 0
  const parts: React.ReactNode[] = []
  for (const [i, token] of answer.text.split(/(\[\d+\])/).entries()) {
    if (used >= budget) break
    const cite = token.match(/^\[(\d+)\]$/)
    const source = cite ? answer.sources[Number(cite[1]) - 1] : undefined
    if (cite && source) {
      const n = Number(cite[1])
      parts.push(
        <a
          key={i}
          href={source.url}
          aria-label={labels.source(n, source.title)}
          onMouseEnter={() => onCite(n)}
          onMouseLeave={() => onCite(null)}
          onFocus={() => onCite(n)}
          onBlur={() => onCite(null)}
          className="relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] mx-0.5 inline-flex size-[1.15rem] -translate-y-0.5 items-center justify-center rounded-full bg-muted align-middle font-medium text-[10px] text-muted-foreground no-underline outline-none transition-colors hover:bg-primary hover:text-primary-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          {n}
        </a>,
      )
    } else {
      parts.push(token.slice(0, budget - used))
    }
    used += token.length
  }
  return <p className="text-pretty leading-relaxed">{parts}</p>
}

/**
 * An AI answer search: the question gets a written answer with numbered citations on top, the
 * sources it read below, and follow-up questions that continue the thread.
 */
function Search05({
  defaultQuery = 'How do heat pumps work in cold climates?',
  ask = defaultAsk,
  labels: labelsProp,
  className,
  ...props
}: Search05Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const [draft, setDraft] = React.useState(defaultQuery)
  const [followUp, setFollowUp] = React.useState('')
  const [turns, setTurns] = React.useState<Turn[]>([])
  const [lit, setLit] = React.useState<{ turn: number; n: number } | null>(null)
  const next = React.useRef(0)
  const askRef = React.useRef(ask)
  React.useEffect(() => {
    askRef.current = ask
  })

  const run = React.useCallback((question: string, history: Turn[]) => {
    const q = question.trim()
    if (!q) return
    const turn = next.current++
    setTurns([...history, { id: turn, question: q }])
    const settle = (patch: Partial<Turn>) =>
      setTurns((all) => all.map((t) => (t.id === turn ? { ...t, ...patch } : t)))
    Promise.resolve()
      .then(() =>
        askRef.current(
          q,
          history.map((t) => t.question),
        ),
      )
      .then(
        (answer) => settle({ answer, failed: false }),
        () => settle({ failed: true }),
      )
  }, [])

  // Ask the opening question once.
  const opened = React.useRef(false)
  React.useEffect(() => {
    if (opened.current || !defaultQuery) return
    opened.current = true
    run(defaultQuery, [])
  }, [defaultQuery, run])

  const last = turns[turns.length - 1]
  const busy = !!last && !last.answer && !last.failed

  return (
    <section
      data-slot="block-search-05"
      aria-label={labels.answer}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-3xl px-6 py-10">
        {/* biome-ignore lint/a11y/useSemanticElements: a search landmark around the field */}
        <div role="search">
          <SearchField
            value={draft}
            onValueChange={setDraft}
            onSearch={(q) => run(q, [])}
            placeholder={labels.placeholder}
            aria-label={labels.placeholder}
            className="h-12 rounded-full px-1 text-base shadow-sm"
          />
        </div>

        <p className="sr-only" aria-live="polite">
          {busy ? labels.searching : last?.answer ? labels.ready : ''}
        </p>

        <ol className="mt-8 flex flex-col gap-12">
          {turns.map((turn, index) => (
            <li key={turn.id} className="flex flex-col gap-5">
              <h2 className="font-semibold text-2xl tracking-tight">{turn.question}</h2>

              <div>
                <h3 className="mb-2 flex items-center gap-2 font-medium text-muted-foreground text-sm">
                  <SparklesIcon aria-hidden className="size-4 text-primary" />
                  {labels.answer}
                </h3>
                {turn.answer ? (
                  <Answer
                    answer={turn.answer}
                    labels={labels}
                    onCite={(n) => setLit(n === null ? null : { turn: turn.id, n })}
                  />
                ) : turn.failed ? (
                  <div className="flex flex-wrap items-center gap-3 text-sm">
                    <span className="text-destructive">{labels.error}</span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => run(turn.question, turns.slice(0, index))}
                    >
                      <RotateCcwIcon />
                      {labels.retry}
                    </Button>
                  </div>
                ) : (
                  <div aria-hidden className="flex flex-col gap-2">
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-11/12" />
                    <Skeleton className="h-4 w-2/3" />
                  </div>
                )}
              </div>

              {turn.answer && turn.answer.sources.length > 0 && (
                <div>
                  <h3 className="mb-2 font-medium text-muted-foreground text-sm">
                    {labels.sources}
                  </h3>
                  <ol className="grid grid-cols-1 gap-2 @md:grid-cols-2 @2xl:grid-cols-4">
                    {turn.answer.sources.map((source, i) => (
                      <li key={source.url}>
                        <a
                          href={source.url}
                          data-lit={(lit?.turn === turn.id && lit.n === i + 1) || undefined}
                          className="flex h-full flex-col gap-1.5 rounded-lg border bg-card p-3 text-sm outline-none transition-[border-color,background-color] hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 data-lit:border-primary data-lit:bg-primary/5"
                        >
                          <span className="line-clamp-2 font-medium leading-snug">
                            {source.title}
                          </span>
                          <span className="mt-auto flex items-center gap-1.5 text-muted-foreground text-xs">
                            <span
                              aria-hidden
                              className="flex size-4 items-center justify-center rounded-full bg-muted font-semibold text-[9px] uppercase"
                            >
                              {domain(source.url).charAt(0)}
                            </span>
                            <span className="truncate">{domain(source.url)}</span>
                            <span className="ml-auto tabular-nums">{i + 1}</span>
                          </span>
                        </a>
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              {turn === last && !!turn.answer?.followUps?.length && (
                <div>
                  <h3 className="mb-1 font-medium text-muted-foreground text-sm">
                    {labels.related}
                  </h3>
                  <ul className="divide-y border-y">
                    {turn.answer.followUps.map((q) => (
                      <li key={q}>
                        <button
                          type="button"
                          onClick={() => run(q, turns)}
                          className="group flex w-full items-center gap-3 py-2.5 text-left text-sm outline-none hover:text-primary focus-visible:ring-[3px] focus-visible:ring-ring/50"
                        >
                          <CornerDownRightIcon
                            aria-hidden
                            className="size-4 shrink-0 text-muted-foreground"
                          />
                          <span className="flex-1">{q}</span>
                          <ArrowRightIcon
                            aria-hidden
                            className="size-4 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
                          />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </li>
          ))}
        </ol>

        {turns.length > 0 && (
          <form
            className={cn('sticky bottom-4 mt-10', busy && 'opacity-60')}
            onSubmit={(e) => {
              e.preventDefault()
              if (busy) return
              run(followUp, turns)
              setFollowUp('')
            }}
          >
            <SearchField
              id={`${id}-follow`}
              value={followUp}
              onValueChange={setFollowUp}
              disabled={busy}
              placeholder={labels.followUp}
              aria-label={labels.followUp}
              className="h-11 rounded-full bg-background px-1 shadow-lg"
            />
          </form>
        )}
      </div>
    </section>
  )
}

export { Search05 }
