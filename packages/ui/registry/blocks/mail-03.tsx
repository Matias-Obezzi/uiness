'use client'

import {
  ChevronsDownUpIcon,
  ChevronsUpDownIcon,
  EllipsisIcon,
  ForwardIcon,
  ReplyAllIcon,
  ReplyIcon,
  SendIcon,
  SparklesIcon,
  XIcon,
} from 'lucide-react'
import * as React from 'react'
import { type Attachment, Attachments } from '@/components/ui/attachments'
import { AvatarGroup } from '@/components/ui/avatar-group'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'

export interface ThreadMessage {
  id: string
  from: string
  email?: string
  /** Who it went to, as shown: "me, Oskar". */
  to?: string
  /** ISO date. */
  date: string
  body: string
  /** The earlier mail it quotes, hidden behind a toggle. */
  quoted?: string
  attachments?: Attachment[]
  /** Unread messages start open. */
  unread?: boolean
}

export interface MailConversation {
  subject: string
  labels?: string[]
  /** Oldest first. */
  messages: ThreadMessage[]
}

export type ReplyMode = 'reply' | 'replyAll' | 'forward'

export interface Mail03Labels {
  /** `{count}` is replaced. */
  messages: string
  expandAll: string
  collapseAll: string
  /** `{count}` is replaced. */
  earlier: string
  toLine: string
  showQuoted: string
  hideQuoted: string
  suggestions: string
  reply: string
  replyAll: string
  forward: string
  /** `{name}` is replaced. */
  replyTo: string
  replyToAll: string
  forwardTitle: string
  placeholder: string
  send: string
  discard: string
  me: string
}

export interface Mail03Props extends React.ComponentProps<'article'> {
  /** Read once, on mount; replies are kept here after that. */
  thread?: MailConversation
  /** One tap replies, offered under the last message until you answer. */
  suggestions?: string[]
  /** Called with the text and the kind of answer, after it joins the thread. */
  onReply?: (text: string, mode: ReplyMode) => void
  locale?: string
  labels?: Partial<Mail03Labels>
}

const defaultLabels: Mail03Labels = {
  messages: '{count} messages',
  expandAll: 'Expand all',
  collapseAll: 'Collapse all',
  earlier: '{count} earlier messages',
  toLine: 'to',
  showQuoted: 'Show quoted text',
  hideQuoted: 'Hide quoted text',
  suggestions: 'Suggested replies',
  reply: 'Reply',
  replyAll: 'Reply all',
  forward: 'Forward',
  replyTo: 'Reply to {name}',
  replyToAll: 'Reply to everyone',
  forwardTitle: 'Forward',
  placeholder: 'Write your answer…',
  send: 'Send',
  discard: 'Discard',
  me: 'Me',
}

const ago = (minutes: number) => new Date(Date.now() - minutes * 60 * 1000).toISOString()

const makeDefault = (): MailConversation => ({
  subject: 'Launch checklist for the new pricing page',
  labels: ['Launch', 'Web'],
  messages: [
    {
      id: 'p1',
      from: 'Amara Nwosu',
      email: 'amara@acme.com',
      to: 'me, Oskar, Wei',
      date: ago(60 * 52),
      body: 'Kicking off the launch thread. The page goes live on Thursday. I put the checklist in the doc: copy, screenshots, the FAQ and the redirects.',
    },
    {
      id: 'p2',
      from: 'Oskar Lind',
      email: 'oskar@acme.com',
      to: 'Amara, me, Wei',
      date: ago(60 * 49),
      body: 'Screenshots are done. I used the dark theme for the hero, light for the rest.',
      quoted: 'Kicking off the launch thread. The page goes live on Thursday.',
    },
    {
      id: 'p3',
      from: 'Wei Zhang',
      email: 'wei@acme.com',
      to: 'Amara, Oskar, me',
      date: ago(60 * 30),
      body: 'FAQ is in review. Legal wants one more line about refunds.',
      quoted: 'Screenshots are done. I used the dark theme for the hero, light for the rest.',
    },
    {
      id: 'p4',
      from: 'Amara Nwosu',
      email: 'amara@acme.com',
      to: 'Wei, Oskar, me',
      date: ago(60 * 26),
      body: 'Thanks both. The redirects are the last open item, I will pair with Kenji on them tomorrow.',
      quoted: 'FAQ is in review. Legal wants one more line about refunds.',
    },
    {
      id: 'p5',
      from: 'Oskar Lind',
      email: 'oskar@acme.com',
      to: 'Amara, me, Wei',
      date: ago(60 * 5),
      body: 'Here is the final preview with all the screenshots in place.',
      attachments: [
        {
          id: 'pa1',
          name: 'pricing-preview.png',
          size: 1_200_000,
          type: 'image/png',
          url: '/img/gallery-3.png',
        },
      ],
      quoted: 'Thanks both. The redirects are the last open item.',
    },
    {
      id: 'p6',
      from: 'Amara Nwosu',
      email: 'amara@acme.com',
      to: 'me, Oskar, Wei',
      date: ago(25),
      unread: true,
      body: 'Redirects are done and tested. Can you give the page a last look and say go by 3pm?\n\nAmara',
      quoted: 'Here is the final preview with all the screenshots in place.',
    },
  ],
})

const defaultSuggestions = ['Looks great, go!', 'Give me an hour to check.', 'One small fix first.']

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((part) => part.charAt(0))
    .slice(0, 2)
    .join('')
    .toUpperCase()

/** Folded messages beyond this many earlier ones hide behind one "N earlier" button. */
const FOLD_OVER = 2

/**
 * A conversation laid out to read: earlier messages fold to one line each, and a long middle
 * stretch folds further behind an "N earlier messages" button. Open messages hide the text they
 * quote behind a toggle. Under the last one, suggested replies fill the answer box in one tap,
 * next to Reply, Reply all and Forward.
 */
function Mail03({
  thread: threadProp,
  suggestions = defaultSuggestions,
  onReply,
  locale,
  labels: labelsProp,
  className,
  ...props
}: Mail03Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const [thread, setThread] = React.useState(() => threadProp ?? makeDefault())
  const { messages } = thread
  const last = messages[messages.length - 1]
  const [open, setOpen] = React.useState<Set<string>>(
    () => new Set(messages.filter((m) => m.unread || m === last).map((m) => m.id)),
  )
  const [quotes, setQuotes] = React.useState<Set<string>>(() => new Set())
  const [unfolded, setUnfolded] = React.useState(false)
  const [mode, setMode] = React.useState<ReplyMode | null>(null)
  const [draft, setDraft] = React.useState('')
  const [answered, setAnswered] = React.useState(false)
  const boxRef = React.useRef<HTMLTextAreaElement>(null)
  const replyRef = React.useRef<HTMLButtonElement>(null)
  const subjectId = React.useId()

  const date = React.useMemo(
    () =>
      new Intl.DateTimeFormat(locale, {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      }),
    [locale],
  )

  const people = [...new Set(messages.map((m) => m.from))].map((name) => ({ name }))
  // The first message and the last two stay; a longer middle of closed ones folds away.
  const middle = messages.slice(1, -2)
  const fold = !unfolded && middle.length > FOLD_OVER && middle.every((m) => !open.has(m.id))
  const shown = fold ? [messages[0], ...messages.slice(-2)] : messages
  const allOpen = messages.every((m) => open.has(m.id))

  const flip = (set: Set<string>, id: string) => {
    const next = new Set(set)
    next.has(id) ? next.delete(id) : next.add(id)
    return next
  }

  const start = (next: ReplyMode, text = '') => {
    setMode(next)
    setDraft(text)
    requestAnimationFrame(() => {
      const box = boxRef.current
      if (!box) return
      box.focus()
      box.setSelectionRange(box.value.length, box.value.length)
    })
  }

  const cancel = () => {
    setMode(null)
    setDraft('')
    requestAnimationFrame(() => replyRef.current?.focus())
  }

  const send = (event?: React.FormEvent) => {
    event?.preventDefault()
    const text = draft.trim()
    if (!text || !mode) return
    const message: ThreadMessage = {
      id: `reply-${messages.length}`,
      from: labels.me,
      date: new Date().toISOString(),
      body: text,
    }
    setThread((t) => ({ ...t, messages: [...t.messages, message] }))
    setOpen((prev) => new Set(prev).add(message.id))
    setAnswered(true)
    onReply?.(text, mode)
    cancel()
  }

  const renderMessage = (m: ThreadMessage) => {
    const isOpen = open.has(m.id)
    const quoteOpen = quotes.has(m.id)
    const headId = `${subjectId}-${m.id}`
    return (
      <li key={m.id} className={cn('border-b last:border-b-0', isOpen && 'py-1')}>
        <button
          type="button"
          id={headId}
          aria-expanded={isOpen}
          onClick={() => setOpen((prev) => flip(prev, m.id))}
          className="flex w-full items-start gap-3 rounded-lg px-1 py-3 text-left outline-none transition-colors hover:bg-accent/50 focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <span
            aria-hidden
            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted font-medium text-xs"
          >
            {initials(m.from)}
          </span>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="flex items-baseline gap-2">
              <span className={cn('truncate', m.unread ? 'font-semibold' : 'font-medium')}>
                {m.from}
              </span>
              {isOpen && m.email && (
                <span className="hidden truncate text-muted-foreground text-xs @md:inline">
                  {m.email}
                </span>
              )}
              <time dateTime={m.date} className="ml-auto shrink-0 text-muted-foreground text-xs">
                {date.format(new Date(m.date))}
              </time>
            </span>
            <span className="truncate text-muted-foreground">
              {isOpen ? (m.to ? `${labels.toLine} ${m.to}` : '') : m.body.split('\n')[0]}
            </span>
          </span>
        </button>
        {isOpen && (
          <section
            aria-labelledby={headId}
            className="pb-4 pl-13 motion-safe:animate-in motion-safe:fade-in-0"
          >
            <p className="whitespace-pre-wrap text-base leading-relaxed">{m.body}</p>
            {m.quoted && (
              <>
                <button
                  type="button"
                  aria-expanded={quoteOpen}
                  aria-label={quoteOpen ? labels.hideQuoted : labels.showQuoted}
                  title={quoteOpen ? labels.hideQuoted : labels.showQuoted}
                  onClick={() => setQuotes((prev) => flip(prev, m.id))}
                  className="relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] mt-3 inline-flex h-5 items-center rounded-full bg-muted px-2 text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
                >
                  <EllipsisIcon aria-hidden className="size-4" />
                </button>
                {quoteOpen && (
                  <blockquote className="mt-3 whitespace-pre-wrap border-l-2 pl-3 text-muted-foreground">
                    {m.quoted}
                  </blockquote>
                )}
              </>
            )}
            {m.attachments?.length ? <Attachments items={m.attachments} className="mt-4" /> : null}
          </section>
        )}
      </li>
    )
  }

  const hidden = middle.length

  return (
    <article
      data-slot="block-mail-03"
      aria-labelledby={subjectId}
      className={cn('@container w-full bg-background text-sm', className)}
      {...props}
    >
      <div className="mx-auto flex max-w-3xl flex-col px-4 py-8 @2xl:px-8">
        <header className="flex flex-col gap-3 border-b pb-5">
          <h2
            id={subjectId}
            className="text-balance font-semibold text-2xl tracking-tight @2xl:text-3xl"
          >
            {thread.subject}
          </h2>
          <div className="flex flex-wrap items-center gap-3">
            <AvatarGroup items={people} size="sm" tooltips={false} />
            <span className="text-muted-foreground">
              {labels.messages.replace('{count}', String(messages.length))}
            </span>
            {thread.labels?.map((label) => (
              <span key={label} className="rounded-full bg-muted px-2 py-0.5 font-medium text-xs">
                {label}
              </span>
            ))}
            <Button
              variant="ghost"
              size="sm"
              className="ml-auto"
              onClick={() => {
                setUnfolded(!allOpen)
                setOpen(
                  allOpen ? new Set(last ? [last.id] : []) : new Set(messages.map((m) => m.id)),
                )
              }}
            >
              {allOpen ? <ChevronsDownUpIcon aria-hidden /> : <ChevronsUpDownIcon aria-hidden />}
              {allOpen ? labels.collapseAll : labels.expandAll}
            </Button>
          </div>
        </header>

        <ol className="flex flex-col">
          {shown.map((m, i) =>
            m && fold && i === 1 ? (
              <React.Fragment key={m.id}>
                <li className="relative flex justify-center py-3 before:absolute before:inset-x-0 before:top-1/2 before:border-t before:border-dashed">
                  <button
                    type="button"
                    onClick={() => setUnfolded(true)}
                    className="relative rounded-full border bg-background px-3 py-1 font-medium text-muted-foreground text-xs outline-none transition-colors hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  >
                    {labels.earlier.replace('{count}', String(hidden))}
                  </button>
                </li>
                {renderMessage(m)}
              </React.Fragment>
            ) : (
              m && renderMessage(m)
            ),
          )}
        </ol>

        {mode ? (
          <form
            onSubmit={send}
            className="mt-4 rounded-xl border bg-card p-3 shadow-sm motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-1"
          >
            <div className="mb-2 flex items-center gap-2 text-muted-foreground">
              {mode === 'forward' ? (
                <ForwardIcon aria-hidden className="size-4" />
              ) : (
                <ReplyIcon aria-hidden className="size-4" />
              )}
              <span className="font-medium">
                {mode === 'forward'
                  ? labels.forwardTitle
                  : mode === 'replyAll'
                    ? labels.replyToAll
                    : labels.replyTo.replace('{name}', last?.from ?? '')}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={labels.discard}
                title={labels.discard}
                onClick={cancel}
                className="ml-auto size-8"
              >
                <XIcon />
              </Button>
            </div>
            <Textarea
              ref={boxRef}
              value={draft}
              aria-label={labels.reply}
              placeholder={labels.placeholder}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) send(event)
                if (event.key === 'Escape') cancel()
              }}
              className="min-h-24 resize-none"
            />
            <div className="mt-2 flex justify-end">
              <Button type="submit" size="sm" disabled={!draft.trim()}>
                <SendIcon aria-hidden />
                {labels.send}
              </Button>
            </div>
          </form>
        ) : (
          <div className="mt-4 flex flex-col gap-4">
            {!answered && suggestions.length > 0 && (
              <ul aria-label={labels.suggestions} className="flex flex-wrap gap-2">
                {suggestions.map((text, i) => (
                  <li
                    key={text}
                    className="fill-mode-backwards animate-in fade-in-0 slide-in-from-bottom-2 motion-reduce:animate-none"
                    style={{ animationDelay: `${i * 80}ms` }}
                  >
                    <button
                      type="button"
                      onClick={() => start('reply', text)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-full border border-primary/30 bg-primary/5 px-3.5 font-medium text-primary outline-none transition-colors hover:bg-primary/10 focus-visible:ring-[3px] focus-visible:ring-ring/50"
                    >
                      <SparklesIcon aria-hidden className="size-3.5" />
                      {text}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <div className="flex flex-wrap gap-2">
              <Button ref={replyRef} variant="outline" onClick={() => start('reply')}>
                <ReplyIcon aria-hidden />
                {labels.reply}
              </Button>
              <Button variant="outline" onClick={() => start('replyAll')}>
                <ReplyAllIcon aria-hidden />
                {labels.replyAll}
              </Button>
              <Button variant="outline" onClick={() => start('forward')}>
                <ForwardIcon aria-hidden />
                {labels.forward}
              </Button>
            </div>
          </div>
        )}
      </div>
    </article>
  )
}

export { Mail03 }
