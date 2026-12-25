'use client'

import { ArrowRightIcon, FileIcon } from 'lucide-react'
import * as React from 'react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { useLabels } from '@/lib/labels'
import { cn } from '@/lib/utils'

export type AgentHandoffState = 'pending' | 'accepted' | 'declined' | 'returned'

export interface HandoffAgent {
  name: string
  /** What it does, like "Planner" or "Code reviewer". */
  role?: string
  /** Picture URL. Without one, or while it loads, the initials show. */
  avatar?: string
  /** Default the first letters of the first two words of the name. */
  initials?: string
}

export interface AgentHandoffLabels {
  /** Names the handoff for screen readers. */
  handoff: (from: string, to: string) => string
  summary: string
  files: string
  questions: string
  accept: string
  decline: string
  state: Record<AgentHandoffState, string>
}

export const defaultAgentHandoffLabels: AgentHandoffLabels = {
  handoff: (from, to) => `Handoff from ${from} to ${to}`,
  summary: 'Summary',
  files: 'Files',
  questions: 'Open questions',
  accept: 'Accept',
  decline: 'Decline',
  state: {
    pending: 'Pending',
    accepted: 'Accepted',
    declined: 'Declined',
    returned: 'Returned',
  },
}

export interface AgentHandoffProps extends Omit<React.ComponentProps<'article'>, 'children'> {
  from: HandoffAgent
  to: HandoffAgent
  /** Why the work moves. */
  reason?: React.ReactNode
  /** What was done so far. Card only. */
  summary?: React.ReactNode
  /** Files and artifacts that travel with it. Card only. */
  files?: string[]
  /** What is still to settle. Card only. */
  questions?: string[]
  /** Default `pending`. `returned` is the receiver handing it back. */
  state?: AgentHandoffState
  /** `inline`, one row inside a chat, or `card`, everything that travels. Default `card`. */
  variant?: 'inline' | 'card'
  /** Shows an Accept button while pending. */
  onAccept?: () => void
  /** Shows a Decline button while pending. */
  onDecline?: () => void
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<AgentHandoffLabels>
}

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join('')

const stateClass: Record<AgentHandoffState, string> = {
  pending: 'border-border text-muted-foreground',
  accepted: 'border-primary/30 bg-primary/10 text-primary',
  declined: 'border-destructive/30 bg-destructive/10 text-destructive',
  returned: 'border-border bg-muted text-foreground',
}

/**
 * One agent handing its work to another: who to whom, why, and what goes with it (a summary,
 * files, open questions), with whether the receiver took it. As a card it shows all of it; as
 * an inline row it fits between chat messages. On accept a pulse runs along the line between
 * the two, once.
 */
function AgentHandoff({
  from,
  to,
  reason,
  summary,
  files,
  questions,
  state = 'pending',
  variant = 'card',
  onAccept,
  onDecline,
  labels: labelsProp,
  className,
  ...props
}: AgentHandoffProps) {
  const labels = useLabels('agent-handoff', defaultAgentHandoffLabels, labelsProp)
  const pulse = React.useRef<HTMLSpanElement>(null)
  const status = React.useRef<HTMLSpanElement>(null)
  const prev = React.useRef(state)
  const acted = React.useRef(false)
  const inline = variant === 'inline'

  React.useEffect(() => {
    const was = prev.current
    prev.current = state
    if (was === state) return
    // The buttons go away once decided; focus lands on the state so it is not lost.
    if (acted.current) {
      acted.current = false
      status.current?.focus()
    }
    const reduced =
      typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
    if (state !== 'accepted' || reduced) return
    pulse.current?.animate?.(
      [
        { translate: '-100% 0', opacity: 1 },
        { translate: '100% 0', opacity: 1 },
      ],
      { duration: 600, easing: 'cubic-bezier(0.2, 0, 0, 1)' },
    )
  }, [state])

  const act = (handler: () => void) => () => {
    acted.current = true
    handler()
  }

  const actions = state === 'pending' && (onAccept || onDecline) && (
    <div className={cn('flex shrink-0 gap-2', !inline && 'justify-end')}>
      {onDecline && (
        <Button variant="outline" size="sm" onClick={act(onDecline)}>
          {labels.decline}
        </Button>
      )}
      {onAccept && (
        <Button size="sm" onClick={act(onAccept)}>
          {labels.accept}
        </Button>
      )}
    </div>
  )

  const badge = (
    <span
      ref={status}
      tabIndex={-1}
      className={cn(
        'shrink-0 rounded-full border px-2 py-0.5 font-medium text-xs outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
        stateClass[state],
      )}
    >
      {labels.state[state]}
    </span>
  )

  const connector = (
    <span
      aria-hidden="true"
      className={cn(
        'relative flex min-w-6 flex-1 items-center justify-center',
        inline ? 'max-w-10' : 'max-w-24',
      )}
    >
      <span
        className={cn(
          'absolute inset-x-0 top-1/2 h-px overflow-hidden transition-colors',
          state === 'accepted' ? 'bg-primary/50' : 'bg-border',
        )}
      >
        <span
          ref={pulse}
          className="absolute inset-0 bg-linear-to-r from-transparent via-primary to-transparent opacity-0"
        />
      </span>
      <ArrowRightIcon
        className={cn(
          'relative size-3.5 bg-card text-muted-foreground',
          state === 'returned' && 'rotate-180',
          state === 'accepted' && 'text-primary',
        )}
      />
    </span>
  )

  const name = labels.handoff(from.name, to.name)

  if (inline) {
    return (
      <article
        data-slot="agent-handoff"
        data-variant="inline"
        data-state={state}
        aria-label={name}
        className={cn(
          'flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border bg-card px-3 py-2 text-sm',
          className,
        )}
        {...props}
      >
        <div className="flex min-w-0 flex-1 basis-48 items-center gap-2">
          <AgentAvatar agent={from} size="sm" />
          {connector}
          <AgentAvatar agent={to} size="sm" />
          <p className="min-w-0 flex-1 truncate">
            <span className="font-medium">{from.name}</span>
            <span className="text-muted-foreground"> → </span>
            <span className="font-medium">{to.name}</span>
            {reason && <span className="text-muted-foreground"> · {reason}</span>}
          </p>
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-2">
          {badge}
          {actions}
        </div>
      </article>
    )
  }

  return (
    <article
      data-slot="agent-handoff"
      data-variant="card"
      data-state={state}
      aria-label={name}
      className={cn('flex min-w-0 flex-col gap-4 rounded-xl border bg-card p-4 text-sm', className)}
      {...props}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <Agent agent={from} />
          {connector}
          <Agent agent={to} />
        </div>
        {badge}
      </div>
      {reason && <p className="text-pretty">{reason}</p>}
      {summary && (
        <Part title={labels.summary}>
          <div className="text-muted-foreground">{summary}</div>
        </Part>
      )}
      {files && files.length > 0 && (
        <Part title={labels.files}>
          <ul className="flex flex-wrap gap-1.5">
            {files.map((file) => (
              <li
                key={file}
                className="flex min-w-0 max-w-full items-center gap-1.5 rounded-md border bg-muted/50 px-2 py-1 font-mono text-xs"
              >
                <FileIcon aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
                <span className="truncate">{file}</span>
              </li>
            ))}
          </ul>
        </Part>
      )}
      {questions && questions.length > 0 && (
        <Part title={labels.questions}>
          <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
            {questions.map((question) => (
              <li key={question}>{question}</li>
            ))}
          </ul>
        </Part>
      )}
      {actions}
    </article>
  )
}

function AgentAvatar({ agent, size }: { agent: HandoffAgent; size?: 'sm' }) {
  return (
    <Avatar aria-hidden="true" className={size === 'sm' ? 'size-6' : 'size-9'}>
      {agent.avatar && <AvatarImage src={agent.avatar} alt="" />}
      <AvatarFallback className={size === 'sm' ? 'text-[10px]' : 'text-xs'}>
        {agent.initials ?? initialsOf(agent.name)}
      </AvatarFallback>
    </Avatar>
  )
}

function Agent({ agent }: { agent: HandoffAgent }) {
  return (
    <div className="flex min-w-0 items-center gap-2">
      <AgentAvatar agent={agent} />
      <div className="flex min-w-0 flex-col">
        <span className="truncate font-medium">{agent.name}</span>
        {agent.role && <span className="truncate text-muted-foreground text-xs">{agent.role}</span>}
      </div>
    </div>
  )
}

function Part({ title, children }: { title: string; children: React.ReactNode }) {
  const id = React.useId()
  return (
    <section aria-labelledby={id} className="flex flex-col gap-1.5">
      <h4 id={id} className="font-medium text-muted-foreground text-xs">
        {title}
      </h4>
      {children}
    </section>
  )
}

export { AgentHandoff }
