'use client'

import {
  ArrowLeftIcon,
  CalendarPlusIcon,
  CreditCardIcon,
  FileTextIcon,
  type LucideIcon,
  MessageCircleQuestionIcon,
  PlusIcon,
  SearchIcon,
  SettingsIcon,
  SparklesIcon,
  SquareIcon,
  UserPlusIcon,
} from 'lucide-react'
import * as React from 'react'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  useCommandShortcut,
} from '@/components/ui/command'
import { StreamingMarkdown } from '@/components/ui/streaming-markdown'
import { cn } from '@/lib/utils'

export interface CommandBarItem {
  id: string
  label: string
  icon?: LucideIcon
  /** More words it is found by. */
  keywords?: string[]
  /** Key caps on the right, like `['⌘', 'N']`. Shown, not bound. */
  shortcut?: string[]
  onSelect?: () => void
}

export interface CommandBarGroup {
  heading: string
  items: CommandBarItem[]
}

/** Streams the answer to `question` in chunks. Stop reading when `signal` aborts. */
export type CommandBarAsk = (question: string, signal: AbortSignal) => AsyncIterable<string>

export interface CommandPalette02Labels {
  placeholder: string
  askPlaceholder: string
  empty: string
  /** The group the Ask AI row sits in. */
  ai: string
  /** `{question}` is replaced. */
  ask: string
  suggestions: string
  run: string
  /** The Tab hint in the footer. */
  tab: string
  back: string
  stop: string
  thinking: string
  answered: string
  failed: string
  /** `{label}` is replaced. */
  ran: string
  /** The accessible name of the bar. */
  bar: string
}

export interface CommandPalette02Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** The small line above the heading. `null` hides it. */
  eyebrow?: React.ReactNode | null
  title?: React.ReactNode
  description?: React.ReactNode | null
  groups?: CommandBarGroup[]
  /** Questions offered while the search is empty. They go straight to the answer. */
  suggestions?: string[]
  /** Where answers come from. The default plays a canned reply, for the demo. */
  ask?: CommandBarAsk
  /** The letter that focuses the bar with ⌘ or Ctrl. Default `k`. `null` turns it off. */
  hotkey?: string | null
  onRun?: (item: CommandBarItem) => void
  labels?: Partial<CommandPalette02Labels>
}

const defaultGroups: CommandBarGroup[] = [
  {
    heading: 'Actions',
    items: [
      { id: 'new-doc', label: 'New document', icon: PlusIcon, shortcut: ['⌘', 'N'] },
      { id: 'invite', label: 'Invite teammate', icon: UserPlusIcon, keywords: ['member', 'add'] },
      { id: 'meeting', label: 'Schedule meeting', icon: CalendarPlusIcon, keywords: ['event'] },
    ],
  },
  {
    heading: 'Go to',
    items: [
      { id: 'docs', label: 'All documents', icon: FileTextIcon, keywords: ['files'] },
      { id: 'billing', label: 'Billing', icon: CreditCardIcon, keywords: ['invoice', 'plan'] },
      { id: 'settings', label: 'Settings', icon: SettingsIcon, keywords: ['preferences'] },
    ],
  },
]

const defaultSuggestions = [
  'How do I invite someone to a private workspace?',
  'Summarize what changed in billing this month',
]

const defaultLabels: CommandPalette02Labels = {
  placeholder: 'Run a command, or ask anything…',
  askPlaceholder: 'Ask a follow up…',
  empty: 'No command matches. Press Tab to ask AI instead.',
  ai: 'AI',
  ask: 'Ask AI “{question}”',
  suggestions: 'Try asking',
  run: 'to run',
  tab: 'to ask AI',
  back: 'Back to commands',
  stop: 'Stop',
  thinking: 'Thinking…',
  answered: 'Answer ready.',
  failed: 'Something went wrong. Try asking again.',
  ran: 'Ran “{label}”',
  bar: 'Command bar',
}

/** A question reads like one: it ends in a question mark or opens with a question word. */
const QUESTION =
  /\?\s*$|^(how|what|why|when|where|who|which|can|could|should|is|are|do|does|explain|summari[sz]e|write)\b/i
export const looksLikeQuestion = (text: string) => QUESTION.test(text.trim())

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** The demo's answer: a fixed reply, a word at a time, like a model would send it. */
async function* demoAsk(_question: string, signal: AbortSignal) {
  const reply = `Here is the short version:\n\n1. Open **Settings → Members**.\n2. Press \`Invite\` and enter their email.\n3. Pick the workspaces they can see.\n\nThey get an email right away, and the invite stays open for *7 days*. You can also run **Invite teammate** from this bar.`
  for (const word of reply.match(/\S+\s*/g) ?? []) {
    await wait(30)
    if (signal.aborted) return
    yield word
  }
}

function Keys({ keys }: { keys: string[] }) {
  return (
    <span className="flex items-center gap-1">
      {keys.map((key, i) => (
        <kbd
          // biome-ignore lint/suspicious/noArrayIndexKey: the same key can appear twice in a chord
          key={i}
          className="inline-flex h-5 min-w-5 items-center justify-center rounded border border-b-2 bg-background px-1 font-medium font-sans text-[0.6875rem] text-muted-foreground leading-none"
        >
          {key}
        </kbd>
      ))}
    </span>
  )
}

const touch =
  'relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))]'

interface Answer {
  question: string
  text: string
  status: 'streaming' | 'done' | 'error'
}

/**
 * A command bar that also answers questions. It runs commands like any palette, but a search
 * that reads like a question puts "Ask AI" on top, and Tab asks whatever is typed. The answer
 * streams in as markdown in place of the list, Stop keeps what has arrived, and Escape goes
 * back to the commands with the question still typed.
 */
function CommandPalette02({
  eyebrow = 'Command bar',
  title = 'Run it, or just ask',
  description = 'Commands and answers in one place. Type an action to run it, or a question to have it answered right here.',
  groups = defaultGroups,
  suggestions = defaultSuggestions,
  ask = demoAsk,
  hotkey = 'k',
  onRun,
  labels: labelsProp,
  className,
  ...props
}: CommandPalette02Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const [search, setSearch] = React.useState('')
  const [answer, setAnswer] = React.useState<Answer | null>(null)
  // Focus moves into the new view only after the reader switched views, never on page load.
  const [switched, setSwitched] = React.useState(false)
  const [status, setStatus] = React.useState('')
  const inputRef = React.useRef<HTMLInputElement>(null)
  const controller = React.useRef<AbortController | null>(null)

  React.useEffect(() => () => controller.current?.abort(), [])

  useCommandShortcut(
    (e) => {
      if (!hotkey) return
      e.preventDefault()
      inputRef.current?.focus()
    },
    { key: hotkey ?? 'k' },
  )

  const run = async (question: string) => {
    const q = question.trim()
    if (!q) return
    controller.current?.abort()
    const current = new AbortController()
    controller.current = current
    setSwitched(true)
    setSearch('')
    setStatus(labels.thinking)
    setAnswer({ question: q, text: '', status: 'streaming' })
    let text = ''
    try {
      for await (const chunk of ask(q, current.signal)) {
        if (current.signal.aborted) return
        text += chunk
        setAnswer({ question: q, text, status: 'streaming' })
      }
      if (current.signal.aborted) return
      setAnswer({ question: q, text, status: 'done' })
      setStatus(labels.answered)
    } catch {
      if (current.signal.aborted) return
      setAnswer({ question: q, text, status: 'error' })
      setStatus(labels.failed)
    }
  }

  const stop = () => {
    controller.current?.abort()
    setAnswer((a) => a && { ...a, status: 'done' })
    setStatus('')
  }

  const back = () => {
    controller.current?.abort()
    setSearch(answer?.question ?? '')
    setAnswer(null)
    setStatus('')
  }

  const choose = (item: CommandBarItem) => {
    item.onSelect?.()
    onRun?.(item)
    setSearch('')
    setStatus(labels.ran.replace('{label}', item.label))
  }

  const query = search.trim()
  const question = looksLikeQuestion(query)
  const askGroup = query ? (
    <CommandGroup heading={labels.ai}>
      <CommandItem
        value={search}
        onSelect={() => run(query)}
        className="h-11 gap-3 rounded-lg px-2.5"
      >
        <SparklesIcon aria-hidden className="text-primary" />
        <span className="min-w-0 flex-1 truncate">{labels.ask.replace('{question}', query)}</span>
        <Keys keys={['⇥']} />
      </CommandItem>
    </CommandGroup>
  ) : null

  return (
    <section
      data-slot="block-command-palette-02"
      aria-labelledby={headingId}
      className={cn('@container relative isolate w-full overflow-hidden', className)}
      {...props}
    >
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 -z-10 h-full bg-[radial-gradient(45%_50%_at_50%_10%,color-mix(in_oklab,var(--color-primary)_12%,transparent),transparent)]"
      />
      <div className="mx-auto flex max-w-3xl flex-col items-center px-6 py-16 text-center @3xl:py-24">
        {eyebrow != null && (
          <p className="mb-3 text-eyebrow text-muted-foreground uppercase">{eyebrow}</p>
        )}
        <h2 id={headingId} className="text-balance text-title">
          {title}
        </h2>
        {description != null && (
          <p className="mt-4 max-w-xl text-pretty text-lead text-muted-foreground">{description}</p>
        )}

        <div
          data-mode={answer ? 'ask' : 'commands'}
          className={cn(
            'mt-10 w-full max-w-xl overflow-hidden rounded-2xl border bg-background text-left shadow-lg transition-shadow duration-(--duration-normal,200ms)',
            answer && 'shadow-primary/10 ring-1 ring-primary/20',
          )}
        >
          {answer ? (
            <div>
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  run(search)
                }}
                className="flex h-12 items-center gap-2 border-b px-3"
              >
                <button
                  type="button"
                  onClick={back}
                  aria-label={labels.back}
                  className={cn(
                    touch,
                    'flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50',
                  )}
                >
                  <ArrowLeftIcon aria-hidden className="size-4" />
                </button>
                <input
                  ref={inputRef}
                  // biome-ignore lint/a11y/noAutofocus: only mounted after the reader asked something
                  autoFocus
                  aria-label={labels.askPlaceholder}
                  placeholder={labels.askPlaceholder}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      e.preventDefault()
                      back()
                    }
                  }}
                  className="h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
                />
                {answer.status === 'streaming' && (
                  <button
                    type="button"
                    onClick={stop}
                    className={cn(
                      touch,
                      'flex h-7 shrink-0 items-center gap-1.5 rounded-md border px-2 font-medium text-xs outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50',
                    )}
                  >
                    <SquareIcon aria-hidden className="size-3 fill-current" />
                    {labels.stop}
                  </button>
                )}
              </form>
              <section
                aria-label={answer.question}
                className="max-h-[min(24rem,60vh)] overflow-y-auto px-4 py-4"
              >
                <p className="mb-3 flex items-start gap-2 font-medium text-sm">
                  <SparklesIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
                  {answer.question}
                </p>
                {answer.text ? (
                  <StreamingMarkdown streaming={answer.status === 'streaming'}>
                    {answer.text}
                  </StreamingMarkdown>
                ) : answer.status === 'streaming' ? (
                  <p className="flex items-center gap-2 text-muted-foreground text-sm">
                    <span
                      aria-hidden
                      className="size-2 animate-pulse rounded-full bg-primary motion-reduce:animate-none"
                    />
                    {labels.thinking}
                  </p>
                ) : null}
                {answer.status === 'error' && (
                  <p className="mt-3 text-destructive text-sm">{labels.failed}</p>
                )}
              </section>
            </div>
          ) : (
            <Command
              label={labels.bar}
              value={search}
              onValueChange={setSearch}
              onKeyDown={(e) => {
                if (e.key === 'Tab' && !e.shiftKey && query) {
                  e.preventDefault()
                  run(query)
                } else if (e.key === 'Escape' && search) {
                  e.preventDefault()
                  setSearch('')
                }
              }}
              className="rounded-none bg-background"
            >
              <CommandInput
                ref={inputRef}
                autoFocus={switched}
                icon={
                  question ? (
                    <SparklesIcon aria-hidden className="text-primary!" />
                  ) : (
                    <SearchIcon aria-hidden />
                  )
                }
                placeholder={labels.placeholder}
                className="text-base"
              />
              <CommandList className="max-h-[min(22rem,55vh)] p-2">
                <CommandEmpty>{labels.empty}</CommandEmpty>
                {question && askGroup}
                {groups.map((group) => (
                  <CommandGroup key={group.heading} heading={group.heading}>
                    {group.items.map((item) => {
                      const Icon = item.icon
                      return (
                        <CommandItem
                          key={item.id}
                          value={item.label}
                          keywords={item.keywords}
                          onSelect={() => choose(item)}
                          className="h-10 gap-3 rounded-lg px-2.5"
                        >
                          {Icon ? <Icon aria-hidden /> : <span aria-hidden className="size-4" />}
                          <span className="min-w-0 flex-1 truncate">{item.label}</span>
                          {item.shortcut && <Keys keys={item.shortcut} />}
                        </CommandItem>
                      )
                    })}
                  </CommandGroup>
                ))}
                {!question && askGroup}
                {!query && suggestions.length > 0 && (
                  <CommandGroup heading={labels.suggestions}>
                    {suggestions.map((s) => (
                      <CommandItem
                        key={s}
                        value={s}
                        onSelect={() => run(s)}
                        className="h-10 gap-3 rounded-lg px-2.5"
                      >
                        <MessageCircleQuestionIcon aria-hidden />
                        <span className="min-w-0 flex-1 truncate">{s}</span>
                      </CommandItem>
                    ))}
                  </CommandGroup>
                )}
              </CommandList>
              <div className="flex items-center justify-between gap-4 border-t bg-muted/40 px-3 py-2 text-[0.6875rem] text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <Keys keys={['↵']} />
                  {labels.run}
                </span>
                <span className="flex items-center gap-1.5">
                  <Keys keys={['⇥']} />
                  {labels.tab}
                </span>
              </div>
            </Command>
          )}
        </div>

        <p aria-live="polite" className="mt-4 min-h-5 text-caption text-muted-foreground">
          {status}
        </p>
      </div>
    </section>
  )
}

export { CommandPalette02 }
