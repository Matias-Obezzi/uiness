'use client'

import {
  ChevronLeftIcon,
  ChevronRightIcon,
  FileCodeIcon,
  FileTextIcon,
  HistoryIcon,
  PanelRightOpenIcon,
  XIcon,
} from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { ChatBubble, ChatMessages } from '@/components/ui/chat-thread'
import { CodeBlock } from '@/components/ui/code-block'
import { PromptInput, type PromptMessage } from '@/components/ui/prompt-input'
import { StreamingMarkdown } from '@/components/ui/streaming-markdown'
import { cn } from '@/lib/utils'

export interface AiArtifact {
  id: string
  title: string
  /** `code` shows the source with the lines changed since the last version marked; `document` renders markdown. */
  kind: 'code' | 'document'
  /** For code, like `ts`. */
  language?: string
  /** Every saved version, oldest first. */
  versions: string[]
}

export interface AiCanvasMessage {
  id: string
  role: 'user' | 'assistant'
  /** Markdown. */
  content: string
  /** The artifact this reply wrote, and which version of it (from 0). */
  artifact?: { id: string; version: number }
}

/** A piece of a streamed reply. `text` is appended; `artifact.content` is the whole version so far. */
export interface AiCanvasDelta {
  text?: string
  /** The first one in a reply starts a new version of the artifact, or the artifact itself. */
  artifact?: Omit<AiArtifact, 'versions'> & { content: string }
}

export type AiCanvasRespond = (request: {
  /** The conversation so far, the new message last. */
  messages: AiCanvasMessage[]
  artifacts: AiArtifact[]
  /** The artifact open in the canvas, if any: what the person is most likely asking about. */
  open: AiArtifact | undefined
  /** Aborted when the person presses Stop. */
  signal: AbortSignal
}) => AsyncIterable<AiCanvasDelta>

export interface AiChat02Labels {
  messages: string
  canvas: string
  /** `{n}` and `{total}` are replaced. */
  version: string
  previous: string
  next: string
  restore: string
  close: string
  writing: string
  /** `{title}` is replaced. */
  open: string
  error: string
}

export interface AiChat02Props extends React.ComponentProps<'section'> {
  /** Read once, on mount. */
  messages?: AiCanvasMessage[]
  /** Read once, on mount. The latest one opens in the canvas. */
  artifacts?: AiArtifact[]
  /** Streams the reply to a message. The default makes one up, for demos. */
  respond?: AiCanvasRespond
  onSend?: (message: PromptMessage) => void
  /** Called when a version is saved: at the end of a reply that wrote one, or on a restore. */
  onVersion?: (artifactId: string, content: string) => void
  labels?: Partial<AiChat02Labels>
}

const defaultLabels: AiChat02Labels = {
  messages: 'Conversation',
  canvas: 'Canvas',
  version: 'Version {n} of {total}',
  previous: 'Previous version',
  next: 'Next version',
  restore: 'Restore this version',
  close: 'Close canvas',
  writing: 'Writing…',
  open: 'Open {title} in the canvas',
  error: 'Something went wrong. Try again.',
}

const hookV1 = `import { useEffect, useState } from 'react'

export function useDebounce<T>(value: T, delay = 300) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])
  return debounced
}`

const hookV2 = `import { useEffect, useRef, useState } from 'react'

export function useDebounce<T>(value: T, delay = 300, { leading = false } = {}) {
  const [debounced, setDebounced] = useState(value)
  const first = useRef(true)
  useEffect(() => {
    if (leading && first.current) {
      first.current = false
      setDebounced(value)
      return
    }
    const timer = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay, leading])
  return debounced
}`

const defaultArtifacts: AiArtifact[] = [
  {
    id: 'use-debounce',
    title: 'useDebounce.ts',
    kind: 'code',
    language: 'ts',
    versions: [hookV1, hookV2],
  },
]

const defaultMessages: AiCanvasMessage[] = [
  { id: 'm1', role: 'user', content: 'Write a React hook that debounces a value.' },
  {
    id: 'm2',
    role: 'assistant',
    content: 'Here is a small `useDebounce` hook. It waits until the value stops changing.',
    artifact: { id: 'use-debounce', version: 0 },
  },
  { id: 'm3', role: 'user', content: 'Add an option to update right away the first time.' },
  {
    id: 'm4',
    role: 'assistant',
    content:
      'Done. With `leading: true` the first value goes through at once, and later ones wait as before.',
    artifact: { id: 'use-debounce', version: 1 },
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

/** A made up reply that adds to the open artifact a few characters at a time, so the demo shows the canvas filling in. */
async function* simulate({ messages, open, signal }: Parameters<AiCanvasRespond>[0]) {
  const prompt = (messages[messages.length - 1]?.content || 'Untitled').replace(/[*_`[\]]/g, '')
  const before = open?.versions[open.versions.length - 1] ?? ''
  const content =
    open?.kind === 'code'
      ? `${before}\n\n/** ${prompt}. */\nexport function cancel(timer?: ReturnType<typeof setTimeout>) {\n  if (timer) clearTimeout(timer)\n}`
      : `${before ? `${before}\n\n` : `# ${prompt}\n\n`}## Next steps\n\n- Share a first draft by Friday.\n- Collect comments in one place.\n- Decide in the next weekly meeting.`
  const artifact = open ?? { id: 'notes', title: 'Notes', kind: 'document' as const }
  for (const word of `Updating **${artifact.title}** in the canvas.`.match(/\S+\s*/g) ?? []) {
    await sleep(40, signal)
    yield { text: word }
  }
  // The old text is there at once; only what is new types itself out.
  for (let i = before.length; i < content.length + 4; i += 4) {
    await sleep(30, signal)
    yield { artifact: { ...artifact, content: content.slice(0, i) } }
  }
}

const newId = () => Math.random().toString(36).slice(2, 10)

/** Numbers of the lines in `next` that `prev` did not have, to mark what a version changed. */
export function changedLines(prev: string | undefined, next: string) {
  if (prev === undefined) return []
  const before = new Set(prev.split('\n'))
  return next.split('\n').flatMap((line, i) => (before.has(line) ? [] : [i + 1]))
}

/**
 * A chat with a canvas beside it. Code and documents the model writes open in the canvas
 * instead of filling the conversation, and stream in there as they are written. Every reply
 * that changes one saves a new version: step back through them, see which lines changed, and
 * restore an old one. In a narrow container the canvas covers the chat until it is closed.
 */
function AiChat02({
  messages: messagesProp,
  artifacts: artifactsProp,
  respond = simulate,
  onSend,
  onVersion,
  labels: labelsProp,
  className,
  ...props
}: AiChat02Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const [messages, setMessages] = React.useState(() => messagesProp ?? defaultMessages)
  const [artifacts, setArtifacts] = React.useState(() => artifactsProp ?? defaultArtifacts)
  const [open, setOpen] = React.useState<{ id: string; version: number } | null>(() => {
    const last = artifacts[artifacts.length - 1]
    return last ? { id: last.id, version: last.versions.length - 1 } : null
  })
  const [streamingId, setStreamingId] = React.useState<string | null>(null)
  const [writing, setWriting] = React.useState<string | null>(null)
  const abortRef = React.useRef<AbortController | null>(null)
  const artifact = artifacts.find((a) => a.id === open?.id)
  const version = open && artifact ? Math.min(open.version, artifact.versions.length - 1) : 0
  const content = artifact?.versions[version] ?? ''

  const send = async (message: PromptMessage) => {
    if (streamingId) return
    const user: AiCanvasMessage = { id: newId(), role: 'user', content: message.text }
    const reply: AiCanvasMessage = { id: newId(), role: 'assistant', content: '' }
    const history = [...messages, user]
    setMessages([...history, reply])
    onSend?.(message)
    const controller = new AbortController()
    abortRef.current = controller
    setStreamingId(reply.id)
    const patchReply = (change: (m: AiCanvasMessage) => AiCanvasMessage) =>
      setMessages((prev) => prev.map((m) => (m.id === reply.id ? change(m) : m)))
    // The version this reply writes, fixed by its first piece; nothing else adds versions meanwhile.
    let written: { id: string; version: number; content: string } | null = null
    try {
      for await (const delta of respond({
        messages: history,
        artifacts,
        open: artifact,
        signal: controller.signal,
      })) {
        if (controller.signal.aborted) break
        if (delta.text) patchReply((m) => ({ ...m, content: m.content + delta.text }))
        const next = delta.artifact
        if (!next) continue
        const { content: text, ...meta } = next
        if (!written) {
          const existing = artifacts.find((a) => a.id === next.id)
          written = { id: next.id, version: existing?.versions.length ?? 0, content: text }
          const at = written
          setArtifacts((prev) =>
            existing
              ? prev.map((a) => (a.id === at.id ? { ...a, versions: [...a.versions, text] } : a))
              : [...prev, { ...meta, versions: [text] }],
          )
          patchReply((m) => ({ ...m, artifact: { id: at.id, version: at.version } }))
          setOpen({ id: at.id, version: at.version })
          setWriting(at.id)
        } else {
          const at = written
          at.content = text
          setArtifacts((prev) =>
            prev.map((a) =>
              a.id === at.id
                ? { ...a, versions: a.versions.map((v, i) => (i === at.version ? text : v)) }
                : a,
            ),
          )
        }
      }
    } catch (error) {
      if (!controller.signal.aborted) {
        console.error(error)
        patchReply((m) => ({ ...m, content: `${m.content}\n\n_${labels.error}_` }))
      }
    } finally {
      abortRef.current = null
      setStreamingId(null)
      setWriting(null)
      if (written) onVersion?.(written.id, written.content)
    }
  }

  const restore = () => {
    if (!artifact) return
    setArtifacts((prev) =>
      prev.map((a) => (a.id === artifact.id ? { ...a, versions: [...a.versions, content] } : a)),
    )
    setOpen({ id: artifact.id, version: artifact.versions.length })
    onVersion?.(artifact.id, content)
  }

  const versionText = (n: number, total: number) =>
    labels.version.replace('{n}', String(n)).replace('{total}', String(total))
  const isWriting = artifact !== undefined && writing === artifact.id
  const latest = artifact ? version === artifact.versions.length - 1 : true

  return (
    <section
      data-slot="block-ai-chat-02"
      className={cn(
        '@container relative flex h-[40rem] w-full overflow-hidden bg-background',
        className,
      )}
      {...props}
    >
      <div className="flex min-w-0 flex-1 flex-col">
        <ChatMessages
          aria-label={labels.messages}
          scrollKey={messages.filter((m) => m.role === 'user').pop()?.id}
        >
          {messages.map((m) => {
            const a = m.artifact && artifacts.find((x) => x.id === m.artifact?.id)
            const Icon = a?.kind === 'code' ? FileCodeIcon : FileTextIcon
            return (
              <div key={m.id} className="mx-auto flex w-full max-w-2xl flex-col gap-2">
                {m.role === 'user' ? (
                  <ChatBubble self className="self-end">
                    {m.content}
                  </ChatBubble>
                ) : (
                  <>
                    {m.content && (
                      <StreamingMarkdown streaming={m.id === streamingId}>
                        {m.content}
                      </StreamingMarkdown>
                    )}
                    {a && m.artifact && (
                      <button
                        type="button"
                        aria-label={labels.open.replace('{title}', a.title)}
                        data-active={
                          (open?.id === a.id && version === m.artifact.version) || undefined
                        }
                        onClick={() => setOpen(m.artifact ?? null)}
                        className="group/card flex w-full max-w-xs items-center gap-3 rounded-xl border bg-card p-2.5 text-left outline-none transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 data-[active]:border-primary/50"
                      >
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground group-data-[active]/card:bg-primary group-data-[active]/card:text-primary-foreground">
                          <Icon aria-hidden className="size-4" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium text-sm">{a.title}</span>
                          <span className="block text-muted-foreground text-xs">
                            {m.id === streamingId && writing === a.id
                              ? labels.writing
                              : versionText(m.artifact.version + 1, a.versions.length)}
                          </span>
                        </span>
                        <PanelRightOpenIcon aria-hidden className="size-4 text-muted-foreground" />
                      </button>
                    )}
                  </>
                )}
              </div>
            )
          })}
        </ChatMessages>
        <div className="mx-auto w-full max-w-2xl shrink-0 px-3 pb-3">
          <PromptInput
            onSubmit={(message) => void send(message)}
            streaming={streamingId !== null}
            onStop={() => abortRef.current?.abort()}
          />
        </div>
      </div>

      {artifact && (
        <section
          aria-label={labels.canvas}
          className="fade-in-0 slide-in-from-right-4 absolute inset-0 z-10 flex min-w-0 animate-in flex-col bg-background duration-(--duration-slow,300ms) ease-(--easing-emphasized,ease-out) motion-reduce:animate-none @3xl:static @3xl:flex-[1.3] @3xl:border-l"
        >
          <header className="flex h-14 shrink-0 items-center gap-1 border-b px-2">
            <h2 className="min-w-0 flex-1 truncate px-2 font-medium text-sm">{artifact.title}</h2>
            {isWriting ? (
              <span role="status" className="px-2 text-muted-foreground text-xs">
                {labels.writing}
              </span>
            ) : (
              <>
                {!latest && (
                  <Button variant="outline" size="sm" onClick={restore}>
                    <HistoryIcon aria-hidden />
                    <span className="sr-only @md:not-sr-only">{labels.restore}</span>
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={labels.previous}
                  disabled={version === 0}
                  onClick={() => setOpen({ id: artifact.id, version: version - 1 })}
                >
                  <ChevronLeftIcon aria-hidden />
                </Button>
                <span aria-live="polite" className="text-muted-foreground text-xs tabular-nums">
                  {versionText(version + 1, artifact.versions.length)}
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={labels.next}
                  disabled={latest}
                  onClick={() => setOpen({ id: artifact.id, version: version + 1 })}
                >
                  <ChevronRightIcon aria-hidden />
                </Button>
              </>
            )}
            <Button
              variant="ghost"
              size="icon"
              aria-label={labels.close}
              onClick={() => setOpen(null)}
            >
              <XIcon aria-hidden />
            </Button>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto p-4">
            {artifact.kind === 'code' ? (
              <CodeBlock
                code={content}
                language={artifact.language}
                filename={artifact.title}
                highlight={changedLines(artifact.versions[version - 1], content)}
                maxLines={false}
              />
            ) : (
              <StreamingMarkdown
                streaming={isWriting && latest}
                className="mx-auto max-w-2xl text-base"
              >
                {content}
              </StreamingMarkdown>
            )}
          </div>
        </section>
      )}
    </section>
  )
}

export { AiChat02 }
