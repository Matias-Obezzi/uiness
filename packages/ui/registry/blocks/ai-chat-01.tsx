'use client'

import {
  MoreHorizontalIcon,
  PanelLeftIcon,
  PencilIcon,
  SparklesIcon,
  SquarePenIcon,
  Trash2Icon,
} from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import {
  type ChatAttachment,
  ChatAttachments,
  ChatBubble,
  ChatMessages,
} from '@/components/ui/chat-thread'
import {
  type CitationSource,
  Citations,
  type CitedSegment,
  SourceStack,
} from '@/components/ui/citations'
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerTitle,
  DrawerTrigger,
} from '@/components/ui/drawer'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { EmptyState } from '@/components/ui/empty-state'
import {
  carryEffort,
  type Model,
  type ModelChoice,
  ModelSelector,
} from '@/components/ui/model-selector'
import { PromptInput, type PromptMessage } from '@/components/ui/prompt-input'
import { Reasoning } from '@/components/ui/reasoning'
import { StreamingMarkdown } from '@/components/ui/streaming-markdown'
import { ToolApproval, type ToolCall } from '@/components/ui/tool-approval'
import { cn } from '@/lib/utils'

export interface AiChatMessage {
  id: string
  role: 'user' | 'assistant'
  /** Markdown. */
  content: string
  /** Files the person sent with it. */
  files?: ChatAttachment[]
  /** What the model thought before answering. */
  reasoning?: string
  /** Seconds it thought, for messages from history. */
  thoughtFor?: number
  /** Sources being read, then cited by `citations`. */
  sources?: CitationSource[]
  /** Sentences backed by `sources`, shown after the markdown with numbered chips. */
  citations?: CitedSegment[]
  /** Tool calls waiting for a decision, or already decided. */
  toolCalls?: ToolCall[]
}

export interface AiConversation {
  id: string
  title: string
  /** ISO date. Groups the history by day. */
  updatedAt: string
  messages: AiChatMessage[]
}

/** A piece of a streamed reply. Text and reasoning are appended; sources and citations replace. */
export interface AiChatDelta {
  text?: string
  reasoning?: string
  sources?: CitationSource[]
  citations?: CitedSegment[]
}

export type AiChatRespond = (request: {
  /** The conversation so far, the new message last. */
  messages: AiChatMessage[]
  model: ModelChoice
  /** Aborted when the person presses Stop. */
  signal: AbortSignal
}) => AsyncIterable<AiChatDelta>

export interface AiChatLabels {
  newChat: string
  history: string
  today: string
  yesterday: string
  previous7: string
  older: string
  /** `{title}` is replaced. */
  options: string
  rename: string
  delete: string
  emptyTitle: string
  emptyDescription: string
  suggestions: string
  messages: string
  error: string
}

export interface AiChat01Props extends React.ComponentProps<'section'> {
  /** Newest first. Read once, on mount; the block keeps the changes after that. */
  conversations?: AiConversation[]
  models?: Model[]
  /** Streams the reply to a message. The default makes one up, for demos. */
  respond?: AiChatRespond
  /** Offered on an empty chat. */
  suggestions?: string[]
  /** Accepted file types for attachments. `null` turns attachments off. */
  accept?: string | null
  /** Called when a message is sent, after a new conversation is made for it if needed. */
  onSend?: (conversationId: string, message: PromptMessage) => void
  onRename?: (conversationId: string, title: string) => void
  onDelete?: (conversationId: string) => void
  /**
   * Runs an approved tool call, or hears about a denied one. Return the output, or a promise of
   * it, to show in the trace; a rejection marks the call failed.
   */
  onToolDecision?: (call: ToolCall, approved: boolean) => React.ReactNode | Promise<React.ReactNode>
  labels?: Partial<AiChatLabels>
}

const defaultLabels: AiChatLabels = {
  newChat: 'New chat',
  history: 'Chat history',
  today: 'Today',
  yesterday: 'Yesterday',
  previous7: 'Previous 7 days',
  older: 'Older',
  options: 'Options for {title}',
  rename: 'Rename',
  delete: 'Delete',
  emptyTitle: 'What can I help with?',
  emptyDescription: 'Ask anything, attach files, or start from one of these.',
  suggestions: 'Suggestions',
  messages: 'Conversation',
  error: 'Something went wrong. Try again.',
}

const defaultModels: Model[] = [
  {
    id: 'atlas',
    name: 'Atlas',
    description: 'Best for most tasks',
    efforts: ['low', 'medium', 'high'],
  },
  { id: 'atlas-mini', name: 'Atlas Mini', description: 'Fast and light', efforts: ['low', 'high'] },
  {
    id: 'atlas-pro',
    name: 'Atlas Pro',
    description: 'For the hardest problems',
    efforts: ['low', 'medium', 'high', 'max'],
  },
]

const defaultSuggestions = [
  'Plan a three day offsite for twelve people',
  'Explain container queries with an example',
  'Write a friendly reminder about an unpaid invoice',
  'Compare three ways to store user sessions',
]

const demoSources: CitationSource[] = [
  {
    id: 's1',
    title: 'Running effective offsites',
    url: 'https://example.com/offsites',
    snippet: 'Half days of focused work beat full days of back to back sessions.',
  },
  {
    id: 's2',
    title: 'Team rituals that last',
    url: 'https://example.org/rituals',
    snippet: 'Shared meals are the part people remember a year later.',
  },
  {
    id: 's3',
    title: 'Travel and remote teams',
    url: 'https://example.net/travel',
    snippet: 'Keep travel under three hours each way, or the first day is lost.',
  },
]

/**
 * The default history is written relative to the moment it is shown, so it never looks stale.
 * `days` counts calendar days back and the time is pinned inside that day, so "1 hour ago" at
 * 00:30 can't slip into yesterday. Today's entry sits halfway between midnight and now.
 */
const ago = (days: number) => {
  const now = new Date()
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const at =
    days === 0 ? midnight + (now.getTime() - midnight) / 2 : midnight - days * 864e5 + 12 * 36e5
  return new Date(at).toISOString()
}

const makeDefaults = (): AiConversation[] => [
  {
    id: 'c1',
    title: 'Team offsite in May',
    updatedAt: ago(0),
    messages: [
      {
        id: 'c1-1',
        role: 'user',
        content: 'Help me plan a team offsite for twelve people in May.',
      },
      {
        id: 'c1-2',
        role: 'assistant',
        reasoning:
          'Twelve people, May. They will want a mix of work and time together. Travel time matters most for the first day.',
        thoughtFor: 6,
        content:
          'Here is a shape that works for most teams:\n\n1. **Day one**: arrive by noon, one planning session, dinner together.\n2. **Day two**: two focused work blocks, a long walk in between.\n3. **Day three**: decisions and owners, leave after lunch.\n\nI can put these on the calendar for you.',
        sources: demoSources,
        citations: [
          {
            text: 'Half days of focused work tend to beat back to back sessions.',
            sources: ['s1'],
          },
          { text: 'Keep travel short and meals shared.', sources: ['s2', 's3'] },
        ],
        toolCalls: [
          {
            id: 'tc1',
            name: 'calendar.create_events',
            args: { title: 'Team offsite', days: 3, attendees: 12, month: 'May' },
            status: 'pending',
          },
        ],
      },
    ],
  },
  {
    id: 'c2',
    title: 'Container queries',
    updatedAt: ago(1),
    messages: [
      { id: 'c2-1', role: 'user', content: 'How do container queries differ from media queries?' },
      {
        id: 'c2-2',
        role: 'assistant',
        content:
          'Media queries ask about the **window**; container queries ask about the **box an element sits in**. So a card can lay itself out by its own width, wherever it is placed.\n\n```css\n.card { container-type: inline-size; }\n@container (min-width: 30rem) {\n  .card-body { display: grid; grid-template-columns: 1fr 2fr; }\n}\n```',
      },
    ],
  },
  {
    id: 'c3',
    title: 'Summary of the Q3 report',
    updatedAt: ago(4),
    messages: [
      {
        id: 'c3-1',
        role: 'user',
        content: 'Summarize this in three bullet points.',
        files: [{ id: 'f1', name: 'q3-report.pdf', size: 1_820_000, type: 'application/pdf' }],
      },
      {
        id: 'c3-2',
        role: 'assistant',
        thoughtFor: 11,
        reasoning: 'The report covers revenue, hiring and churn. Pick the one number for each.',
        content:
          '- Revenue grew **18%** on the quarter, led by the new plans.\n- Hiring slowed to four people, all in support.\n- Churn fell for the third quarter in a row.',
      },
    ],
  },
  {
    id: 'c4',
    title: 'Coffee shop names',
    updatedAt: ago(20),
    messages: [
      { id: 'c4-1', role: 'user', content: 'Ten names for a small coffee shop by the river.' },
      {
        id: 'c4-2',
        role: 'assistant',
        content:
          'Riverbend, Slow Current, The Ferry, Two Banks, Driftwood, Low Tide, Mooring, Eddy, The Landing and Stillwater.',
      },
    ],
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

/** A made up reply, streamed at reading speed, so the demo shows every stage. */
async function* simulate({ messages, signal }: Parameters<AiChatRespond>[0]) {
  const prompt = messages[messages.length - 1]?.content || 'the files'
  const words = (text: string) => text.match(/\S+\s*/g) ?? []
  for (const word of words(
    `The person asks about "${prompt}". Start with the shape of an answer, then the details, then a next step.`,
  )) {
    await sleep(45, signal)
    yield { reasoning: word }
  }
  for (let i = 1; i <= demoSources.length; i++) {
    await sleep(350, signal)
    yield { sources: demoSources.slice(0, i) }
  }
  for (const word of words(
    `Here is a first pass at **${prompt.replace(/[*_`[\]]/g, '')}**:\n\n1. **Start small.** Pick the one outcome that matters most.\n2. **Write it down.** A short plan saves a long meeting.\n3. **Check in.** Look at it again in a week.\n\nWant me to go deeper on any of these?`,
  )) {
    await sleep(30, signal)
    yield { text: word }
  }
  yield {
    citations: [
      { text: 'Short focused sessions tend to work best.', sources: ['s1'] },
      { text: 'Shared time matters as much as the agenda.', sources: ['s2'] },
    ],
  }
}

const newId = () => Math.random().toString(36).slice(2, 10)

const DAY = 24 * 3600 * 1000
const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate())

/**
 * A full AI chat: the history down the side, grouped by day, to rename and delete; a model
 * picker on top; replies that stream in as markdown after their reasoning, with sources, cited
 * sentences and tool calls to approve; and the prompt box with attachments, whose Send turns
 * into Stop while a reply streams. An empty chat offers suggestions. In a narrow container the
 * history moves into a drawer.
 */
function AiChat01({
  conversations: conversationsProp,
  models = defaultModels,
  respond = simulate,
  suggestions = defaultSuggestions,
  accept = 'image/*,application/pdf,text/*',
  onSend,
  onRename,
  onDelete,
  onToolDecision,
  labels: labelsProp,
  className,
  ...props
}: AiChat01Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  // shortcut: conversations are read once and kept here; give the block a new `key` to load others.
  const [conversations, setConversations] = React.useState(
    () => conversationsProp ?? makeDefaults(),
  )
  const [activeId, setActiveId] = React.useState<string | null>(conversations[0]?.id ?? null)
  const [model, setModel] = React.useState<ModelChoice>(() => {
    const first = models[0]
    return { model: first?.id ?? '', effort: first && carryEffort(undefined, undefined, first) }
  })
  const [streamingId, setStreamingId] = React.useState<string | null>(null)
  const [renaming, setRenaming] = React.useState<string | null>(null)
  const [drawerOpen, setDrawerOpen] = React.useState(false)
  const abortRef = React.useRef<AbortController | null>(null)
  const renameNext = React.useRef<string | null>(null)
  const active = conversations.find((c) => c.id === activeId)
  const messages = active?.messages ?? []

  const updateMessage = (
    conversationId: string,
    messageId: string,
    change: (message: AiChatMessage) => AiChatMessage,
  ) =>
    setConversations((prev) =>
      prev.map((c) =>
        c.id === conversationId
          ? { ...c, messages: c.messages.map((m) => (m.id === messageId ? change(m) : m)) }
          : c,
      ),
    )

  const send = async (message: PromptMessage) => {
    if (streamingId) return
    const user: AiChatMessage = {
      id: newId(),
      role: 'user',
      content: message.text,
      files: message.files.map((file) => ({
        id: newId(),
        name: file.name,
        size: file.size,
        type: file.type,
      })),
    }
    const reply: AiChatMessage = { id: newId(), role: 'assistant', content: '' }
    const id = active?.id ?? newId()
    const history = [...messages, user]
    const title = message.text.slice(0, 48) || message.files[0]?.name || labels.newChat
    setConversations((prev) => [
      {
        id,
        title: active?.title ?? title,
        updatedAt: new Date().toISOString(),
        messages: [...history, reply],
      },
      ...prev.filter((c) => c.id !== id),
    ])
    setActiveId(id)
    onSend?.(id, message)

    const controller = new AbortController()
    abortRef.current = controller
    setStreamingId(reply.id)
    try {
      for await (const delta of respond({ messages: history, model, signal: controller.signal })) {
        if (controller.signal.aborted) break
        updateMessage(id, reply.id, (m) => ({
          ...m,
          content: m.content + (delta.text ?? ''),
          reasoning: delta.reasoning ? (m.reasoning ?? '') + delta.reasoning : m.reasoning,
          sources: delta.sources ?? m.sources,
          citations: delta.citations ?? m.citations,
        }))
      }
    } catch (error) {
      if (!controller.signal.aborted) {
        console.error(error)
        updateMessage(id, reply.id, (m) => ({ ...m, content: `${m.content}\n\n_${labels.error}_` }))
      }
    } finally {
      abortRef.current = null
      setStreamingId(null)
    }
  }

  const decide = async (messageId: string, call: ToolCall, approved: boolean) => {
    if (!active) return
    const conversationId = active.id
    const setCall = (patch: Partial<ToolCall>) =>
      updateMessage(conversationId, messageId, (m) => ({
        ...m,
        toolCalls: m.toolCalls?.map((c) => (c.id === call.id ? { ...c, ...patch } : c)),
      }))
    if (!approved) {
      setCall({ status: 'denied' })
      onToolDecision?.(call, false)
      return
    }
    setCall({ status: 'running' })
    try {
      const output = await onToolDecision?.(call, true)
      setCall({ status: 'done', output: output ?? undefined })
    } catch (error) {
      setCall({ status: 'error', output: error instanceof Error ? error.message : undefined })
    }
  }

  const remove = (id: string) => {
    if (id === activeId) {
      abortRef.current?.abort()
      setActiveId(null)
    }
    setConversations((prev) => prev.filter((c) => c.id !== id))
    onDelete?.(id)
  }

  const rename = (id: string, value: string) => {
    setRenaming(null)
    const title = value.trim()
    const current = conversations.find((c) => c.id === id)
    if (!current || !title || title === current.title) return
    setConversations((prev) => prev.map((c) => (c.id === id ? { ...c, title } : c)))
    onRename?.(id, title)
  }

  const pick = (id: string | null) => {
    if (streamingId) abortRef.current?.abort()
    setActiveId(id)
    setDrawerOpen(false)
  }

  const today = startOfDay(new Date()).getTime()
  const groups = [
    { label: labels.today, from: today },
    { label: labels.yesterday, from: today - DAY },
    { label: labels.previous7, from: today - 7 * DAY },
    { label: labels.older, from: Number.NEGATIVE_INFINITY },
  ].map((group, i, all) => ({
    ...group,
    items: conversations.filter((c) => {
      const t = new Date(c.updatedAt).getTime()
      return t >= group.from && (i === 0 || t < (all[i - 1]?.from ?? 0))
    }),
  }))

  const history = (
    <div className="flex h-full min-h-0 flex-col">
      <div className="p-2">
        <Button variant="outline" className="w-full justify-start" onClick={() => pick(null)}>
          <SquarePenIcon aria-hidden />
          {labels.newChat}
        </Button>
      </div>
      <nav aria-label={labels.history} className="min-h-0 flex-1 overflow-y-auto px-2 pb-2">
        {groups.map(
          (group) =>
            group.items.length > 0 && (
              <div key={group.label} className="mt-3 first:mt-1">
                <h3 className="px-2 pb-1 font-medium text-muted-foreground text-xs">
                  {group.label}
                </h3>
                <ul className="flex flex-col gap-0.5">
                  {group.items.map((c) => (
                    <li
                      key={c.id}
                      className={cn(
                        'group/item flex items-center rounded-lg transition-colors hover:bg-accent',
                        c.id === activeId && 'bg-accent',
                      )}
                    >
                      {renaming === c.id ? (
                        <input
                          // Mounts only when Rename is picked, so it takes focus right away.
                          ref={(el) => {
                            el?.focus()
                            el?.select()
                          }}
                          defaultValue={c.title}
                          aria-label={labels.rename}
                          onBlur={(event) => rename(c.id, event.currentTarget.value)}
                          onKeyDown={(event) => {
                            if (event.key === 'Escape') event.currentTarget.value = c.title
                            if (event.key !== 'Enter' && event.key !== 'Escape') return
                            event.preventDefault()
                            const list = event.currentTarget.closest('ul')
                            rename(c.id, event.currentTarget.value)
                            requestAnimationFrame(() =>
                              list
                                ?.querySelector<HTMLElement>(`[data-conversation="${c.id}"]`)
                                ?.focus(),
                            )
                          }}
                          className="h-9 min-w-0 flex-1 rounded-lg border border-ring bg-background px-2 text-sm outline-none ring-[3px] ring-ring/50"
                        />
                      ) : (
                        <button
                          type="button"
                          data-conversation={c.id}
                          aria-current={c.id === activeId ? 'page' : undefined}
                          onClick={() => pick(c.id)}
                          className="relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] h-9 min-w-0 flex-1 truncate rounded-lg px-2 text-left text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                        >
                          {c.title}
                        </button>
                      )}
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          aria-label={labels.options.replace('{title}', c.title)}
                          className="relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] mr-1 flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground opacity-0 outline-none transition-[opacity,background-color] hover:bg-background hover:text-foreground focus-visible:opacity-100 focus-visible:ring-[3px] focus-visible:ring-ring/50 group-hover/item:opacity-100 data-[state=open]:opacity-100 pointer-coarse:opacity-100"
                        >
                          <MoreHorizontalIcon className="size-4" />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent
                          align="end"
                          // The rename field opens once the menu has let go of focus, and keeps it.
                          onCloseAutoFocus={(event) => {
                            if (!renameNext.current) return
                            event.preventDefault()
                            setRenaming(renameNext.current)
                            renameNext.current = null
                          }}
                        >
                          <DropdownMenuItem
                            onSelect={() => {
                              renameNext.current = c.id
                            }}
                          >
                            <PencilIcon />
                            {labels.rename}
                          </DropdownMenuItem>
                          <DropdownMenuItem variant="destructive" onSelect={() => remove(c.id)}>
                            <Trash2Icon />
                            {labels.delete}
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </li>
                  ))}
                </ul>
              </div>
            ),
        )}
      </nav>
    </div>
  )

  return (
    <section
      data-slot="block-ai-chat-01"
      aria-label={active?.title ?? labels.newChat}
      className={cn('@container flex h-[40rem] w-full overflow-hidden bg-background', className)}
      {...props}
    >
      <aside className="hidden w-64 shrink-0 border-r bg-muted/30 @3xl:block">{history}</aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center gap-1 border-b px-2">
          <Drawer open={drawerOpen} onOpenChange={setDrawerOpen}>
            <DrawerTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                aria-label={labels.history}
                className="@3xl:hidden"
              >
                <PanelLeftIcon aria-hidden />
              </Button>
            </DrawerTrigger>
            <DrawerContent side="left" showCloseButton={false} className="w-72">
              <DrawerTitle className="sr-only">{labels.history}</DrawerTitle>
              <DrawerBody className="flex flex-col px-0 py-1">{history}</DrawerBody>
            </DrawerContent>
          </Drawer>
          <ModelSelector models={models} value={model} onValueChange={setModel} />
          <p className="ml-auto hidden min-w-0 truncate px-2 text-muted-foreground text-sm @xl:block">
            {active?.title}
          </p>
          <Button
            variant="ghost"
            size="icon"
            aria-label={labels.newChat}
            title={labels.newChat}
            onClick={() => pick(null)}
            className="ml-auto @xl:ml-0"
          >
            <SquarePenIcon aria-hidden />
          </Button>
        </header>
        {messages.length > 0 ? (
          <ChatMessages
            aria-label={labels.messages}
            scrollKey={messages.filter((m) => m.role === 'user').pop()?.id}
          >
            {messages.map((m) => {
              const streaming = m.id === streamingId
              return (
                <div key={m.id} className="mx-auto flex w-full max-w-3xl flex-col gap-3">
                  {m.role === 'user' ? (
                    <div className="flex flex-col items-end gap-1.5">
                      {m.files?.length ? <ChatAttachments attachments={m.files} self /> : null}
                      {m.content && <ChatBubble self>{m.content}</ChatBubble>}
                    </div>
                  ) : (
                    <>
                      {(m.reasoning || (streaming && !m.content)) && (
                        <Reasoning streaming={streaming && !m.content} duration={m.thoughtFor}>
                          <StreamingMarkdown
                            streaming={streaming && !m.content}
                            className="text-muted-foreground"
                          >
                            {m.reasoning ?? ''}
                          </StreamingMarkdown>
                        </Reasoning>
                      )}
                      {streaming && m.sources?.length && !m.citations ? (
                        <SourceStack sources={m.sources} />
                      ) : null}
                      {m.content && (
                        <StreamingMarkdown streaming={streaming}>{m.content}</StreamingMarkdown>
                      )}
                      {m.citations && (
                        <Citations segments={m.citations} sources={m.sources ?? []} />
                      )}
                      {m.toolCalls?.length ? (
                        <ToolApproval
                          calls={m.toolCalls}
                          onApprove={(callId) => {
                            const call = m.toolCalls?.find((c) => c.id === callId)
                            if (call) void decide(m.id, call, true)
                          }}
                          onDeny={(callId) => {
                            const call = m.toolCalls?.find((c) => c.id === callId)
                            if (call) void decide(m.id, call, false)
                          }}
                        />
                      ) : null}
                    </>
                  )}
                </div>
              )
            })}
          </ChatMessages>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 overflow-y-auto p-4">
            <EmptyState
              icon={<SparklesIcon />}
              title={labels.emptyTitle}
              description={labels.emptyDescription}
              titleAs="h2"
            />
            <ul
              aria-label={labels.suggestions}
              className="grid w-full max-w-2xl gap-2 @xl:grid-cols-2"
            >
              {suggestions.map((text) => (
                <li key={text}>
                  <button
                    type="button"
                    onClick={() => void send({ text, files: [], tools: [] })}
                    className="size-full rounded-xl border bg-card px-3.5 py-3 text-left text-sm outline-none transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  >
                    {text}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="mx-auto w-full max-w-3xl shrink-0 px-3 pb-3">
          <PromptInput
            onSubmit={(message) => void send(message)}
            streaming={streamingId !== null}
            onStop={() => abortRef.current?.abort()}
            accept={accept ?? undefined}
          />
        </div>
      </div>
    </section>
  )
}

export { AiChat01 }
