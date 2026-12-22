'use client'

import {
  BookOpenIcon,
  BrainIcon,
  ChevronDownIcon,
  LoaderCircleIcon,
  PencilLineIcon,
  SearchIcon,
  TerminalIcon,
  XIcon,
} from 'lucide-react'
import * as React from 'react'
import { ChatBubble, ChatMessages } from '@/components/ui/chat-thread'
import type { CitationSource } from '@/components/ui/citations'
import { CodeBlock } from '@/components/ui/code-block'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { PromptInput, type PromptMessage } from '@/components/ui/prompt-input'
import { Shimmer } from '@/components/ui/shimmer'
import { StreamingMarkdown } from '@/components/ui/streaming-markdown'
import { cn } from '@/lib/utils'

export type AgentRunStepKind = 'think' | 'search' | 'read' | 'run' | 'write'

export interface AgentRunStep {
  id: string
  kind: AgentRunStepKind
  /** What it is doing, like `Searching for "offsite venues"`. */
  title: string
  status: 'running' | 'done' | 'error'
  /** Pages a search found or a read opened. */
  sources?: CitationSource[]
  /** What it read, printed or wrote: a quote for reads, code for runs and writes. */
  output?: string
  /** The file a write changed, shown over its output. */
  file?: string
  /** Milliseconds it took. Timed here when left out. */
  duration?: number
}

export interface AgentRun {
  id: string
  task: string
  steps: AgentRunStep[]
  /** Markdown, written after the steps. */
  answer: string
  status: 'running' | 'done' | 'stopped' | 'error'
  /** Milliseconds the whole run took. Timed here when left out. */
  duration?: number
}

/** What happened next. A step is merged into the one with its id, or added; `text` is appended to the answer. */
export interface AgentRunEvent {
  step?: Partial<AgentRunStep> & { id: string }
  text?: string
}

export type AgentRunner = (request: {
  task: string
  /** Earlier runs, for context. */
  history: AgentRun[]
  /** Aborted when the person presses Stop. */
  signal: AbortSignal
}) => AsyncIterable<AgentRunEvent>

export interface AiChat04Labels {
  runs: string
  steps: string
  /** `{time}` is replaced in these four. */
  working: string
  done: string
  stopped: string
  failed: string
  /** `{n}` is replaced. */
  stepCount: string
  sources: string
  answer: string
  placeholder: string
  stepRunning: string
  stepDone: string
  stepFailed: string
  error: string
}

export interface AiChat04Props extends React.ComponentProps<'section'> {
  /** Runs to show, oldest first. Read once, on mount. */
  runs?: AgentRun[]
  /** Runs a task. The default makes one up, for demos. */
  agent?: AgentRunner
  onSend?: (message: PromptMessage) => void
  labels?: Partial<AiChat04Labels>
}

const defaultLabels: AiChat04Labels = {
  runs: 'Agent runs',
  steps: 'Steps',
  working: 'Working… {time}',
  done: 'Done in {time}',
  stopped: 'Stopped after {time}',
  failed: 'Failed after {time}',
  stepCount: '{n} steps',
  sources: 'Sources',
  answer: 'Answer',
  placeholder: 'Give the agent a task…',
  stepRunning: 'in progress',
  stepDone: 'done',
  stepFailed: 'failed',
  error: 'The run stopped with an error.',
}

const icons = {
  think: BrainIcon,
  search: SearchIcon,
  read: BookOpenIcon,
  run: TerminalIcon,
  write: PencilLineIcon,
} satisfies Record<AgentRunStepKind, unknown>

const libraries: CitationSource[] = [
  { id: 'l1', title: 'Zustand: getting started', url: 'https://zustand.example.com/docs' },
  { id: 'l2', title: 'Redux Toolkit quick start', url: 'https://redux.example.org/start' },
  { id: 'l3', title: 'Jotai: primitive atoms', url: 'https://jotai.example.dev/basics' },
  { id: 'l4', title: 'State of React 2026 survey', url: 'https://survey.example.com/react' },
]

const defaultRuns: AgentRun[] = [
  {
    id: 'r1',
    task: 'Compare the three most used state libraries for React and recommend one for a mid size app.',
    status: 'done',
    duration: 18_400,
    steps: [
      { id: 's1', kind: 'think', title: 'Planning the comparison', status: 'done', duration: 900 },
      {
        id: 's2',
        kind: 'search',
        title: 'Searching for "React state management 2026"',
        status: 'done',
        duration: 2300,
        sources: libraries,
      },
      {
        id: 's3',
        kind: 'read',
        title: 'Reading the Zustand docs',
        status: 'done',
        duration: 3100,
        sources: [libraries[0] as CitationSource],
        output: 'A small, fast store using hooks. No providers, and selectors keep renders cheap.',
      },
      {
        id: 's4',
        kind: 'read',
        title: 'Reading the Redux Toolkit guide',
        status: 'done',
        duration: 2800,
        sources: [libraries[1] as CitationSource],
        output: 'The official way to write Redux, with slices, devtools and RTK Query for data.',
      },
      {
        id: 's5',
        kind: 'run',
        title: 'Measuring bundle sizes',
        status: 'done',
        duration: 4200,
        output:
          '$ npx size-check zustand jotai @reduxjs/toolkit\nzustand            1.2 kB\njotai              3.4 kB\n@reduxjs/toolkit  13.8 kB',
      },
      {
        id: 's6',
        kind: 'write',
        title: 'Writing the recommendation',
        status: 'done',
        duration: 5100,
        file: 'recommendation.md',
        output: '# State library\n\nUse Zustand. Revisit if the app needs time travel debugging.',
      },
    ],
    answer:
      '| Library | Size | Best for |\n| --- | --- | --- |\n| Zustand | 1.2 kB | Most apps |\n| Jotai | 3.4 kB | Many small pieces of state |\n| Redux Toolkit | 13.8 kB | Large teams, strict patterns |\n\n**Recommendation:** start with **Zustand**. It is the smallest, needs no providers, and its selectors keep renders cheap. I saved the reasoning to `recommendation.md`.',
  },
]

const sleep = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const timer = window.setTimeout(resolve, ms)
    signal.addEventListener(
      'abort',
      () => {
        window.clearTimeout(timer)
        reject(signal.reason)
      },
      { once: true },
    )
  })

/** A made up run: it plans, searches, reads two pages, writes a file and answers. */
async function* simulate({ task, signal }: Parameters<AgentRunner>[0]) {
  const topic = task.replace(/[*_`[\]"]/g, '').slice(0, 60)
  yield {
    step: { id: 'think', kind: 'think' as const, title: 'Planning', status: 'running' as const },
  }
  await sleep(800, signal)
  yield { step: { id: 'think', status: 'done' as const } }
  yield {
    step: {
      id: 'search',
      kind: 'search' as const,
      title: `Searching for "${topic}"`,
      status: 'running' as const,
    },
  }
  for (let i = 1; i <= 3; i++) {
    await sleep(500, signal)
    yield { step: { id: 'search', sources: libraries.slice(0, i) } }
  }
  yield { step: { id: 'search', status: 'done' as const } }
  for (const source of libraries.slice(0, 2)) {
    yield {
      step: {
        id: source.id,
        kind: 'read' as const,
        title: `Reading ${source.title}`,
        status: 'running' as const,
        sources: [source],
      },
    }
    await sleep(1200, signal)
    yield {
      step: {
        id: source.id,
        status: 'done' as const,
        output: 'The key points, quoted from the page, so the answer can cite them.',
      },
    }
  }
  yield {
    step: {
      id: 'write',
      kind: 'write' as const,
      title: 'Writing notes.md',
      status: 'running' as const,
      file: 'notes.md',
    },
  }
  await sleep(1000, signal)
  yield {
    step: {
      id: 'write',
      status: 'done' as const,
      output: `# ${topic}\n\n- Read 2 sources\n- Summary below`,
    },
  }
  for (const word of `Here is what I found about **${topic}**: both sources agree on the basics, and I saved my notes to \`notes.md\`.`.match(
    /\S+\s*/g,
  ) ?? []) {
    await sleep(35, signal)
    yield { text: word }
  }
}

const newId = () => Math.random().toString(36).slice(2, 10)

const formatTime = (ms: number) => {
  if (ms < 10_000) return `${(Math.max(0, ms) / 1000).toFixed(1)}s`
  const s = Math.round(ms / 1000)
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${s % 60}s`
}

const hostOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

/** When each live step and run started, kept apart from the data so history needs none. */
type Clock = Record<string, { start: number; end?: number }>

/**
 * An agent at work. Each task becomes a run: a timeline of the steps it takes, planning,
 * searching, reading, running and writing, each with its own time and a fold with what it found,
 * then the answer. The running step stays open and shimmers; finished ones fold away. Wide
 * containers list every source the run touched down the side.
 */
function AiChat04({
  runs: runsProp,
  agent = simulate,
  onSend,
  labels: labelsProp,
  className,
  ...props
}: AiChat04Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const [runs, setRuns] = React.useState(() => runsProp ?? defaultRuns)
  const [clock, setClock] = React.useState<Clock>({})
  const [open, setOpen] = React.useState<Record<string, boolean>>({})
  const [now, setNow] = React.useState(() => Date.now())
  const abortRef = React.useRef<AbortController | null>(null)
  const running = runs.some((r) => r.status === 'running')

  React.useEffect(() => {
    if (!running) return
    const timer = window.setInterval(() => setNow(Date.now()), 100)
    return () => window.clearInterval(timer)
  }, [running])

  const elapsed = (key: string, known?: number) => {
    if (known !== undefined) return known
    const c = clock[key]
    return c ? (c.end ?? now) - c.start : 0
  }

  const send = async (message: PromptMessage) => {
    if (running || !message.text.trim()) return
    const run: AgentRun = {
      id: newId(),
      task: message.text,
      steps: [],
      answer: '',
      status: 'running',
    }
    const history = runs
    setRuns((prev) => [...prev, run])
    setClock((prev) => ({ ...prev, [run.id]: { start: Date.now() } }))
    setNow(Date.now())
    onSend?.(message)
    const patch = (change: (r: AgentRun) => AgentRun) =>
      setRuns((prev) => prev.map((r) => (r.id === run.id ? change(r) : r)))
    const stamp = (key: string, end: boolean) =>
      setClock((prev) =>
        end
          ? { ...prev, [key]: { start: prev[key]?.start ?? Date.now(), end: Date.now() } }
          : prev[key]
            ? prev
            : { ...prev, [key]: { start: Date.now() } },
      )
    const controller = new AbortController()
    abortRef.current = controller
    let status: AgentRun['status'] = 'done'
    try {
      for await (const event of agent({ task: message.text, history, signal: controller.signal })) {
        if (controller.signal.aborted) break
        const step = event.step
        if (step) {
          const key = `${run.id}:${step.id}`
          stamp(key, step.status === 'done' || step.status === 'error')
          patch((r) => {
            const found = r.steps.some((s) => s.id === step.id)
            const steps = found
              ? r.steps.map((s) => (s.id === step.id ? { ...s, ...step } : s))
              : [
                  ...r.steps,
                  { kind: 'think' as const, title: '', status: 'running' as const, ...step },
                ]
            return { ...r, steps }
          })
        }
        if (event.text) patch((r) => ({ ...r, answer: r.answer + event.text }))
      }
      if (controller.signal.aborted) status = 'stopped'
    } catch (error) {
      if (controller.signal.aborted) status = 'stopped'
      else {
        console.error(error)
        status = 'error'
      }
    } finally {
      abortRef.current = null
      const end = Date.now()
      setClock((prev) => {
        const next = { ...prev }
        for (const [key, value] of Object.entries(prev))
          if (key === run.id || key.startsWith(`${run.id}:`))
            next[key] = { ...value, end: value.end ?? end }
        return next
      })
      // Steps left running when it stopped are marked failed, so nothing spins forever.
      patch((r) => ({
        ...r,
        status,
        steps: r.steps.map((s) => (s.status === 'running' ? { ...s, status: 'error' } : s)),
      }))
    }
  }

  const sources = (run: AgentRun) => {
    const seen = new Map<string, CitationSource>()
    for (const step of run.steps) for (const s of step.sources ?? []) seen.set(s.url, s)
    return [...seen.values()]
  }
  const last = runs[runs.length - 1]
  const lastSources = last ? sources(last) : []

  return (
    <section
      data-slot="block-ai-chat-04"
      className={cn('@container flex h-[40rem] w-full overflow-hidden bg-background', className)}
      {...props}
    >
      <div className="flex min-w-0 flex-1 flex-col">
        <ChatMessages aria-label={labels.runs} scrollKey={last?.id}>
          {runs.map((run) => {
            const total = formatTime(elapsed(run.id, run.duration))
            const heading = {
              running: labels.working,
              done: labels.done,
              stopped: labels.stopped,
              error: labels.failed,
            }[run.status].replace('{time}', total)
            return (
              <article
                key={run.id}
                aria-label={run.task}
                className="mx-auto flex w-full max-w-2xl flex-col gap-4 pb-4"
              >
                <ChatBubble self className="self-end">
                  {run.task}
                </ChatBubble>
                <div className="flex items-center gap-2 text-muted-foreground text-xs">
                  {run.status === 'running' ? (
                    <LoaderCircleIcon
                      aria-hidden
                      className="size-3.5 animate-spin motion-reduce:animate-none"
                    />
                  ) : null}
                  <span className="tabular-nums">{heading}</span>
                  {run.steps.length > 0 && (
                    <span>· {labels.stepCount.replace('{n}', String(run.steps.length))}</span>
                  )}
                </div>
                <ol aria-label={labels.steps} className="flex flex-col">
                  {run.steps.map((step, i) => {
                    const key = `${run.id}:${step.id}`
                    const Icon = icons[step.kind] ?? BrainIcon
                    const hasDetails = Boolean(step.sources?.length || step.output)
                    const isOpen = open[key] ?? step.status === 'running'
                    const status = {
                      running: labels.stepRunning,
                      done: labels.stepDone,
                      error: labels.stepFailed,
                    }[step.status]
                    const row = (
                      <>
                        <span
                          className={cn(
                            'relative z-10 flex size-7 shrink-0 items-center justify-center rounded-full border bg-background',
                            step.status === 'running' && 'border-primary text-primary',
                            step.status === 'error' &&
                              'border-destructive bg-destructive text-white',
                          )}
                        >
                          {step.status === 'running' ? (
                            <LoaderCircleIcon
                              aria-hidden
                              className="size-3.5 animate-spin motion-reduce:animate-none"
                            />
                          ) : step.status === 'error' ? (
                            <XIcon aria-hidden className="size-3.5" />
                          ) : (
                            <Icon aria-hidden className="size-3.5" />
                          )}
                        </span>
                        <span className="min-w-0 flex-1 truncate text-left">
                          {step.status === 'running' ? (
                            <Shimmer duration={2}>{step.title}</Shimmer>
                          ) : (
                            step.title
                          )}
                          <span className="sr-only">, {status}</span>
                        </span>
                        <span className="shrink-0 text-muted-foreground text-xs tabular-nums">
                          {formatTime(elapsed(key, step.duration))}
                        </span>
                      </>
                    )
                    return (
                      <li key={step.id} className="relative pb-1 last:pb-0">
                        {i < run.steps.length - 1 && (
                          <span
                            aria-hidden
                            className="absolute top-8 bottom-0 left-[13.5px] w-px bg-border"
                          />
                        )}
                        {hasDetails ? (
                          <Collapsible
                            open={isOpen}
                            onOpenChange={(value) => setOpen((prev) => ({ ...prev, [key]: value }))}
                          >
                            <CollapsibleTrigger className="group relative flex min-h-9 w-full items-center gap-3 rounded-lg pr-1 text-sm outline-none transition-colors hover:bg-accent/50 focus-visible:ring-[3px] focus-visible:ring-ring/50 pointer-coarse:after:absolute pointer-coarse:after:inset-x-0 pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))]">
                              {row}
                              <ChevronDownIcon
                                aria-hidden
                                className="size-4 shrink-0 text-muted-foreground transition-transform group-data-[state=open]:rotate-180 motion-reduce:transition-none"
                              />
                            </CollapsibleTrigger>
                            <CollapsibleContent className="flex flex-col gap-2 pt-1 pb-2 pl-10">
                              {step.sources?.length ? (
                                <ul className="flex flex-col gap-1">
                                  {step.sources.map((s) => (
                                    <li key={s.id}>
                                      <a
                                        href={s.url}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="flex items-center gap-2 rounded-md px-1 py-0.5 text-xs outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50"
                                      >
                                        <span
                                          aria-hidden
                                          className="flex size-4 shrink-0 items-center justify-center rounded-full bg-muted font-medium text-[9px] uppercase"
                                        >
                                          {hostOf(s.url).charAt(0)}
                                        </span>
                                        <span className="min-w-0 truncate">{s.title}</span>
                                        <span className="shrink-0 text-muted-foreground">
                                          {hostOf(s.url)}
                                        </span>
                                      </a>
                                    </li>
                                  ))}
                                </ul>
                              ) : null}
                              {step.output &&
                                (step.kind === 'run' || step.kind === 'write' ? (
                                  <CodeBlock
                                    code={step.output}
                                    filename={step.file}
                                    language={step.kind === 'run' ? 'sh' : undefined}
                                    lineNumbers={step.kind === 'write'}
                                    wrapToggle={false}
                                    maxLines={8}
                                  />
                                ) : (
                                  <blockquote className="border-l-2 pl-3 text-muted-foreground text-xs leading-relaxed">
                                    {step.output}
                                  </blockquote>
                                ))}
                            </CollapsibleContent>
                          </Collapsible>
                        ) : (
                          <div className="flex min-h-9 items-center gap-3 pr-6 text-sm">{row}</div>
                        )}
                      </li>
                    )
                  })}
                </ol>
                {run.answer && (
                  <div className="flex flex-col gap-2 border-t pt-4">
                    <h3 className="font-medium text-muted-foreground text-xs">{labels.answer}</h3>
                    <StreamingMarkdown streaming={run.status === 'running'}>
                      {run.answer}
                    </StreamingMarkdown>
                  </div>
                )}
                {run.status === 'error' && (
                  <p className="text-destructive text-sm">{labels.error}</p>
                )}
              </article>
            )
          })}
        </ChatMessages>
        <div className="mx-auto w-full max-w-2xl shrink-0 px-3 pb-3">
          <PromptInput
            onSubmit={(message) => void send(message)}
            streaming={running}
            onStop={() => abortRef.current?.abort()}
            labels={{ placeholder: labels.placeholder }}
          />
        </div>
      </div>
      {lastSources.length > 0 && (
        <aside
          aria-label={labels.sources}
          className="hidden w-64 shrink-0 flex-col gap-3 overflow-y-auto border-l bg-muted/30 p-4 @4xl:flex"
        >
          <h2 className="font-medium text-sm">
            {labels.sources}{' '}
            <span className="text-muted-foreground tabular-nums">{lastSources.length}</span>
          </h2>
          <ol className="flex flex-col gap-2">
            {lastSources.map((s, i) => (
              <li key={s.url}>
                <a
                  href={s.url}
                  target="_blank"
                  rel="noreferrer"
                  className="fade-in-0 flex animate-in gap-2 rounded-lg border bg-card p-2.5 text-xs outline-none transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 motion-reduce:animate-none"
                >
                  <span className="font-medium text-muted-foreground tabular-nums">{i + 1}</span>
                  <span className="min-w-0">
                    <span className="line-clamp-2 font-medium">{s.title}</span>
                    <span className="text-muted-foreground">{hostOf(s.url)}</span>
                  </span>
                </a>
              </li>
            ))}
          </ol>
        </aside>
      )}
    </section>
  )
}

export { AiChat04 }
