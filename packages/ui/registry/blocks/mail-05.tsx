'use client'

import {
  ArchiveIcon,
  ChevronDownIcon,
  InfoIcon,
  type LucideIcon,
  MailOpenIcon,
  NewspaperIcon,
  ReplyIcon,
  SendIcon,
  SparklesIcon,
  XIcon,
} from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Shimmer } from '@/components/ui/shimmer'
import { TextGenerate } from '@/components/ui/text-generate'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'

export interface TriageEmail {
  id: string
  from: string
  subject: string
  /** A one or two sentence summary, written by your model. */
  summary: string
  /** The id of the group it was sorted into. */
  intent: string
  /** ISO date. */
  date: string
  unread?: boolean
  /** A reply ready to send, used when there is no `onDraft`. */
  draft?: string
}

export interface TriageGroup {
  id: string
  title: string
  description?: string
  icon?: LucideIcon
  /** Rows in this group offer to draft a reply. */
  reply?: boolean
}

export interface Mail05Labels {
  title: string
  /** `{count}` and `{reply}` are replaced. */
  briefing: string
  summary: string
  /** `{count}` is replaced. */
  selected: string
  bulkActions: string
  /** `{group}` is replaced. */
  selectGroup: string
  /** `{subject}` is replaced. */
  select: string
  archive: string
  archiveAll: string
  markRead: string
  clearSelection: string
  collapse: string
  draftReply: string
  drafting: string
  reply: string
  send: string
  unread: string
  done: string
}

export interface Mail05Props extends React.ComponentProps<'section'> {
  /** Read once, on mount; archives, reads and replies are kept here after that. */
  emails?: TriageEmail[]
  /** In display order. Defaults to Needs reply, FYI and Newsletters. */
  groups?: TriageGroup[]
  onArchive?: (ids: string[]) => void
  onReadChange?: (ids: string[], read: boolean) => void
  /** Called with the reply's text; the email is then archived. */
  onReply?: (id: string, text: string) => void
  /** Writes a reply for an email, from your model. Defaults to the email's `draft`. */
  onDraft?: (email: TriageEmail) => string | Promise<string>
  locale?: string
  labels?: Partial<Mail05Labels>
}

const defaultGroups: TriageGroup[] = [
  {
    id: 'reply',
    title: 'Needs reply',
    description: 'Someone is waiting on you',
    icon: ReplyIcon,
    reply: true,
  },
  { id: 'fyi', title: 'FYI', description: 'Worth knowing, nothing to do', icon: InfoIcon },
  {
    id: 'newsletter',
    title: 'Newsletters',
    description: 'Read when you have time',
    icon: NewspaperIcon,
  },
]

const defaultLabels: Mail05Labels = {
  title: 'Triage',
  briefing: '{count} emails sorted for you. {reply} need a reply, the rest can wait.',
  summary: 'Summary',
  selected: '{count} selected',
  bulkActions: 'Selected emails',
  selectGroup: 'Select all in {group}',
  select: 'Select {subject}',
  archive: 'Archive',
  archiveAll: 'Archive all',
  markRead: 'Mark as read',
  clearSelection: 'Clear selection',
  collapse: 'Collapse',
  draftReply: 'Draft a reply',
  drafting: 'Writing a draft…',
  reply: 'Reply',
  send: 'Send',
  unread: 'unread',
  done: 'All caught up.',
}

const ago = (minutes: number) => new Date(Date.now() - minutes * 60 * 1000).toISOString()

const makeDefaults = (): TriageEmail[] => [
  {
    id: 'e1',
    from: 'Amara Nwosu',
    subject: 'Sign off on the pricing page',
    summary: 'Wants your go or no-go on the new pricing page by 3pm today.',
    intent: 'reply',
    date: ago(20),
    unread: true,
    draft: 'Hi Amara, it looks great. Go ahead and ship it.',
  },
  {
    id: 'e2',
    from: 'Camille Laurent',
    subject: 'Offsite venue shortlist',
    summary: 'Asks you to pick one of three venues by Thursday. The lake house is her favourite.',
    intent: 'reply',
    date: ago(90),
    unread: true,
    draft: 'Thanks Camille. My vote goes to the lake house, the workshop rooms win it.',
  },
  {
    id: 'e3',
    from: 'Bruna Lima',
    subject: 'Lunch on Friday?',
    summary: 'Invites you to dumplings by the river on Friday at noon.',
    intent: 'reply',
    date: ago(60 * 5),
    draft: 'Noon on Friday works, see you there!',
  },
  {
    id: 'e4',
    from: 'Kenji Sato',
    subject: 'On call handover',
    summary: 'Quiet week: two flaky disks replaced, the runbook is up to date.',
    intent: 'fyi',
    date: ago(60 * 7),
    unread: true,
  },
  {
    id: 'e5',
    from: 'Billing',
    subject: 'Your invoice for November',
    summary: 'Receipt for $24.00, paid by card. Nothing to do.',
    intent: 'fyi',
    date: ago(60 * 26),
  },
  {
    id: 'e6',
    from: 'Frontend Weekly',
    subject: 'Issue 412: container queries everywhere',
    summary: 'Container queries in practice, a new CSS color guide and five tools.',
    intent: 'newsletter',
    date: ago(60 * 10),
    unread: true,
  },
  {
    id: 'e7',
    from: 'The Design Letter',
    subject: 'Spacing systems that scale',
    summary: 'An essay on spacing scales, with examples from three design systems.',
    intent: 'newsletter',
    date: ago(60 * 30),
    unread: true,
  },
  {
    id: 'e8',
    from: 'Product Digest',
    subject: 'This week in launches',
    summary: 'Eight product launches, two of them in your space.',
    intent: 'newsletter',
    date: ago(60 * 50),
  },
]

/**
 * An inbox sorted by what each email wants from you: Needs reply, FYI and Newsletters, each with
 * a one line summary per email and actions for the whole group. A briefing on top says where
 * things stand. Open an email that needs an answer and a draft is written for you to edit and
 * send. Tick emails in any group and a toolbar archives or reads them all.
 */
function Mail05({
  emails: emailsProp,
  groups = defaultGroups,
  onArchive,
  onReadChange,
  onReply,
  onDraft = (email) => email.draft ?? '',
  locale,
  labels: labelsProp,
  className,
  ...props
}: Mail05Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const [emails, setEmails] = React.useState(() => emailsProp ?? makeDefaults())
  const [selected, setSelected] = React.useState<Set<string>>(() => new Set())
  const [collapsed, setCollapsed] = React.useState<Set<string>>(() => new Set())
  const [openId, setOpenId] = React.useState<string | null>(null)
  // A draft per email: null while the model writes it.
  const [drafts, setDrafts] = React.useState<Record<string, string | null>>({})
  const baseId = React.useId()

  const time = React.useMemo(
    () => new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' }),
    [locale],
  )
  const day = React.useMemo(
    () => new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric' }),
    [locale],
  )
  const short = (iso: string) => {
    const date = new Date(iso)
    return date.toDateString() === new Date().toDateString() ? time.format(date) : day.format(date)
  }

  const replyGroups = new Set(groups.filter((g) => g.reply).map((g) => g.id))
  const needReply = emails.filter((e) => replyGroups.has(e.intent)).length

  const archive = (ids: string[]) => {
    if (ids.length === 0) return
    setEmails((prev) => prev.filter((e) => !ids.includes(e.id)))
    setSelected((prev) => new Set([...prev].filter((id) => !ids.includes(id))))
    if (openId && ids.includes(openId)) setOpenId(null)
    onArchive?.(ids)
  }

  const markRead = (ids: string[]) => {
    const changed = emails.filter((e) => ids.includes(e.id) && e.unread).map((e) => e.id)
    if (changed.length === 0) return
    setEmails((prev) => prev.map((e) => (changed.includes(e.id) ? { ...e, unread: false } : e)))
    onReadChange?.(changed, true)
  }

  const flip = (set: Set<string>, id: string, on = !set.has(id)) => {
    const next = new Set(set)
    on ? next.add(id) : next.delete(id)
    return next
  }

  const draft = (email: TriageEmail) => {
    setDrafts((prev) => ({ ...prev, [email.id]: null }))
    Promise.resolve(onDraft(email)).then(
      (text) => setDrafts((prev) => ({ ...prev, [email.id]: text })),
      () =>
        setDrafts((prev) => {
          const { [email.id]: _, ...rest } = prev
          return rest
        }),
    )
  }

  const send = (email: TriageEmail) => {
    const text = drafts[email.id]?.trim()
    if (!text) return
    onReply?.(email.id, text)
    archive([email.id])
  }

  const ids = [...selected]

  return (
    <section
      data-slot="block-mail-05"
      aria-label={labels.title}
      className={cn('@container w-full bg-background text-sm', className)}
      {...props}
    >
      <div className="mx-auto flex max-w-4xl flex-col gap-5 px-4 py-6 @2xl:px-6">
        <header className="flex flex-col gap-3">
          <h2 className="font-semibold text-2xl tracking-tight">{labels.title}</h2>
          <div className="relative flex items-start gap-3 overflow-hidden rounded-xl border bg-gradient-to-br from-primary/10 via-transparent to-chart-2/10 p-4">
            <SparklesIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
            <TextGenerate
              text={labels.briefing
                .replace('{count}', String(emails.length))
                .replace('{reply}', String(needReply))}
              stagger={40}
              className="leading-relaxed"
            />
          </div>
        </header>

        {selected.size > 0 && (
          <div
            role="toolbar"
            aria-label={labels.bulkActions}
            className="sticky top-0 z-10 flex items-center gap-1 rounded-lg border bg-popover p-1.5 pl-3 shadow-sm motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-top-1"
          >
            <span aria-live="polite" className="mr-auto font-medium tabular-nums">
              {labels.selected.replace('{count}', String(selected.size))}
            </span>
            <Button variant="ghost" size="sm" onClick={() => markRead(ids)}>
              <MailOpenIcon aria-hidden />
              <span className="sr-only @md:not-sr-only">{labels.markRead}</span>
            </Button>
            <Button variant="ghost" size="sm" onClick={() => archive(ids)}>
              <ArchiveIcon aria-hidden />
              <span className="sr-only @md:not-sr-only">{labels.archive}</span>
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="size-8"
              aria-label={labels.clearSelection}
              title={labels.clearSelection}
              onClick={() => setSelected(new Set())}
            >
              <XIcon />
            </Button>
          </div>
        )}

        {emails.length === 0 && (
          <p className="rounded-xl border border-dashed px-4 py-12 text-center text-muted-foreground">
            {labels.done}
          </p>
        )}

        {groups.map((group) => {
          const items = emails.filter((e) => e.intent === group.id)
          if (items.length === 0) return null
          const Icon = group.icon ?? InfoIcon
          const isCollapsed = collapsed.has(group.id)
          const picked = items.filter((e) => selected.has(e.id)).length
          const headingId = `${baseId}-${group.id}`
          const listId = `${headingId}-list`
          return (
            <section key={group.id} aria-labelledby={headingId} className="rounded-xl border">
              <div className="flex items-center gap-3 border-b bg-muted/40 px-3 py-2">
                <Checkbox
                  aria-label={labels.selectGroup.replace('{group}', group.title)}
                  checked={picked === items.length ? true : picked ? 'indeterminate' : false}
                  onCheckedChange={() =>
                    setSelected((prev) => {
                      const next = new Set(prev)
                      for (const e of items)
                        picked === items.length ? next.delete(e.id) : next.add(e.id)
                      return next
                    })
                  }
                />
                <h3 className="flex min-w-0 flex-1">
                  <button
                    type="button"
                    aria-expanded={!isCollapsed}
                    aria-controls={listId}
                    onClick={() => setCollapsed((prev) => flip(prev, group.id))}
                    className="flex min-w-0 flex-1 items-center gap-2 rounded-md py-1 text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  >
                    <Icon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                    <span id={headingId} className="font-semibold">
                      {group.title}
                    </span>
                    <span className="rounded-full bg-background px-1.5 font-medium text-muted-foreground text-xs tabular-nums">
                      {items.length}
                    </span>
                    {group.description && (
                      <span className="hidden truncate text-muted-foreground @xl:inline">
                        {group.description}
                      </span>
                    )}
                    <ChevronDownIcon
                      aria-hidden
                      className={cn(
                        'ml-auto size-4 shrink-0 text-muted-foreground transition-transform motion-reduce:transition-none',
                        isCollapsed && '-rotate-90',
                      )}
                    />
                  </button>
                </h3>
                {!group.reply && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => markRead(items.map((e) => e.id))}
                    aria-label={`${labels.markRead}: ${group.title}`}
                    title={labels.markRead}
                  >
                    <MailOpenIcon aria-hidden />
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => archive(items.map((e) => e.id))}
                  aria-label={`${labels.archiveAll}: ${group.title}`}
                >
                  <ArchiveIcon aria-hidden />
                  <span className="hidden @md:inline">{labels.archiveAll}</span>
                </Button>
              </div>
              <ul id={listId} hidden={isCollapsed} className="divide-y">
                {items.map((email, i) => {
                  const isOpen = openId === email.id
                  const text = drafts[email.id]
                  return (
                    <li
                      key={email.id}
                      className="fill-mode-backwards animate-in fade-in-0 slide-in-from-bottom-1 motion-reduce:animate-none"
                      style={{ animationDelay: `${i * 50}ms` }}
                    >
                      <div className="flex items-start gap-3 px-3 py-2.5">
                        <Checkbox
                          aria-label={labels.select.replace('{subject}', email.subject)}
                          checked={selected.has(email.id)}
                          onCheckedChange={(on) =>
                            setSelected((prev) => flip(prev, email.id, on === true))
                          }
                          className="mt-0.5"
                        />
                        <button
                          type="button"
                          aria-expanded={isOpen}
                          onClick={() => {
                            setOpenId(isOpen ? null : email.id)
                            if (!isOpen) markRead([email.id])
                          }}
                          className="flex min-w-0 flex-1 flex-col gap-0.5 rounded-md text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 @xl:flex-row @xl:items-center @xl:gap-3"
                        >
                          <span className="flex min-w-0 items-center gap-2 @xl:w-40 @xl:shrink-0">
                            {email.unread && (
                              <span
                                aria-hidden
                                className="size-2 shrink-0 rounded-full bg-primary"
                              />
                            )}
                            <span
                              className={cn(
                                'truncate',
                                email.unread ? 'font-semibold' : 'font-medium',
                              )}
                            >
                              {email.from}
                            </span>
                          </span>
                          <span className="line-clamp-2 min-w-0 flex-1 @xl:line-clamp-1">
                            <span className={cn(email.unread && 'font-medium')}>
                              {email.subject}
                            </span>
                            {email.unread && <span className="sr-only">, {labels.unread}</span>}
                            <span className="text-muted-foreground"> · {email.summary}</span>
                          </span>
                          <time
                            dateTime={email.date}
                            className="shrink-0 text-muted-foreground text-xs"
                          >
                            {short(email.date)}
                          </time>
                        </button>
                      </div>
                      {isOpen && (
                        <div className="flex flex-col gap-3 px-3 pb-3 pl-10 motion-safe:animate-in motion-safe:fade-in-0">
                          <p className="flex items-start gap-2 rounded-lg bg-muted/50 p-3 leading-relaxed">
                            <SparklesIcon
                              aria-hidden
                              className="mt-0.5 size-3.5 shrink-0 text-primary"
                            />
                            <span>
                              <span className="sr-only">{labels.summary}: </span>
                              {email.summary}
                            </span>
                          </p>
                          {replyGroups.has(email.intent) && text === undefined && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="w-fit"
                              onClick={() => draft(email)}
                            >
                              <SparklesIcon aria-hidden />
                              {labels.draftReply}
                            </Button>
                          )}
                          {text === null && (
                            <p aria-live="polite" className="text-sm">
                              <Shimmer>{labels.drafting}</Shimmer>
                            </p>
                          )}
                          {typeof text === 'string' && (
                            <form
                              onSubmit={(event) => {
                                event.preventDefault()
                                send(email)
                              }}
                              className="flex flex-col gap-2 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-top-1"
                            >
                              <Textarea
                                aria-label={labels.reply}
                                value={text}
                                onChange={(event) =>
                                  setDrafts((prev) => ({ ...prev, [email.id]: event.target.value }))
                                }
                                onKeyDown={(event) => {
                                  if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
                                    event.preventDefault()
                                    send(email)
                                  }
                                }}
                                className="min-h-20 resize-none"
                              />
                              <Button
                                type="submit"
                                size="sm"
                                className="self-end"
                                disabled={!text.trim()}
                              >
                                <SendIcon aria-hidden />
                                {labels.send}
                              </Button>
                            </form>
                          )}
                          {!replyGroups.has(email.intent) && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="w-fit"
                              onClick={() => archive([email.id])}
                            >
                              <ArchiveIcon aria-hidden />
                              {labels.archive}
                            </Button>
                          )}
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
            </section>
          )
        })}
      </div>
    </section>
  )
}

export { Mail05 }
