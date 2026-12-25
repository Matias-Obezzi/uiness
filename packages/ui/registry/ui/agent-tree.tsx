'use client'

import { BanIcon, CheckIcon, CircleIcon, LoaderCircleIcon, XIcon } from 'lucide-react'
import * as React from 'react'
import { type TreeNode, TreeView } from '@/components/ui/tree-view'
import { useLabels, useLocale } from '@/lib/labels'
import { cn } from '@/lib/utils'

export type AgentTreeStatus = 'queued' | 'running' | 'done' | 'failed' | 'cancelled'

export interface AgentTreeNode {
  /** Unique across the whole tree. */
  id: string
  name: string
  status: AgentTreeStatus
  /** When it began, as `Date.now()`. The time counts up from it while it runs. */
  startedAt?: number
  /** When it ended; leave out while it runs. */
  endedAt?: number
  /** What it has cost so far, in `currency`. */
  cost?: number
  tokens?: number
  /** The sub-agents it spawned. */
  children?: AgentTreeNode[]
}

export interface AgentTreeLabels {
  /** Names the tree. */
  tree: string
  /** Read out with each agent's name. */
  status: Record<AgentTreeStatus, string>
  /** The parts of the summary line. */
  agents: (count: number) => string
  running: (count: number) => string
  failed: (count: number) => string
  tokens: (amount: string) => string
}

export const defaultAgentTreeLabels: AgentTreeLabels = {
  tree: 'Agents',
  status: {
    queued: 'Queued',
    running: 'Running',
    done: 'Done',
    failed: 'Failed',
    cancelled: 'Cancelled',
  },
  agents: (count) => (count === 1 ? '1 agent' : `${count} agents`),
  running: (count) => `${count} running`,
  failed: (count) => `${count} failed`,
  tokens: (amount) => `${amount} tokens`,
}

export interface AgentTreeProps
  extends Omit<React.ComponentProps<'section'>, 'children' | 'onSelect'> {
  /** The agents at the top, usually one lead, each with the sub-agents it spawned. */
  agents: AgentTreeNode[]
  /** Called with the agent a click, Enter or Space selects. */
  onSelect?: (agent: AgentTreeNode) => void
  /** Ids of the agents open at first. Default every agent with sub-agents. */
  defaultExpanded?: string[]
  /** ISO 4217 code of `cost`. Default `USD`. */
  currency?: string
  /** Locale of the numbers. Defaults to the browser's. */
  locale?: string
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<AgentTreeLabels>
}

const flatten = (nodes: AgentTreeNode[]): AgentTreeNode[] =>
  nodes.flatMap((n) => [n, ...flatten(n.children ?? [])])

const elapsedText = (ms: number) => {
  const s = Math.max(0, Math.round(ms / 1000))
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${s % 60}s`
}

/**
 * An agent and the sub-agents it spawned, as a tree: each row shows its status, how long it has
 * run and what it cost, and opens to show its own sub-agents. A line on top sums up the run.
 * Built on `TreeView`, so it has the whole tree keyboard.
 */
function AgentTree({
  agents,
  onSelect,
  defaultExpanded,
  currency = 'USD',
  locale: localeProp,
  labels: labelsProp,
  className,
  ...props
}: AgentTreeProps) {
  const labels = useLabels('agent-tree', defaultAgentTreeLabels, labelsProp)
  const locale = useLocale(localeProp)
  const all = React.useMemo(() => flatten(agents), [agents])
  const ticking = all.some((a) => a.status === 'running' && a.startedAt !== undefined && !a.endedAt)
  const [now, setNow] = React.useState(() => Date.now())
  React.useEffect(() => {
    if (!ticking) return
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [ticking])
  const [initialExpanded] = React.useState(
    () => defaultExpanded ?? all.filter((a) => a.children?.length).map((a) => a.id),
  )

  const money = React.useMemo(
    () => new Intl.NumberFormat(locale, { style: 'currency', currency }),
    [locale, currency],
  )
  const compact = React.useMemo(
    () => new Intl.NumberFormat(locale, { notation: 'compact' }),
    [locale],
  )

  const running = all.filter((a) => a.status === 'running').length
  const failed = all.filter((a) => a.status === 'failed').length
  const costs = all.filter((a) => a.cost !== undefined)
  const summary = [
    labels.agents(all.length),
    running > 0 && labels.running(running),
    failed > 0 && labels.failed(failed),
    costs.length > 0 && money.format(costs.reduce((sum, a) => sum + (a.cost ?? 0), 0)),
  ].filter(Boolean)

  const byId = new Map(all.map((a) => [a.id, a]))
  const toNode = (agent: AgentTreeNode): TreeNode => {
    const elapsed =
      agent.startedAt === undefined
        ? undefined
        : elapsedText((agent.endedAt ?? now) - agent.startedAt)
    return {
      id: agent.id,
      textValue: agent.name,
      icon: <StatusIcon status={agent.status} />,
      label: (
        <span
          data-slot="agent-tree-row"
          data-status={agent.status}
          className="flex min-w-0 items-center gap-2"
        >
          <span
            className={cn(
              'min-w-0 flex-1 truncate',
              (agent.status === 'queued' || agent.status === 'cancelled') &&
                'text-muted-foreground',
              agent.status === 'cancelled' && 'line-through',
            )}
          >
            {agent.name}
            <span className="sr-only">, {labels.status[agent.status]}</span>
          </span>
          {/* Tokens give way first on narrow screens. */}
          {agent.tokens !== undefined && (
            <span className="hidden shrink-0 text-muted-foreground text-xs tabular-nums @xs:inline">
              {labels.tokens(compact.format(agent.tokens))}
            </span>
          )}
          {agent.cost !== undefined && (
            <span className="shrink-0 text-muted-foreground text-xs tabular-nums">
              {money.format(agent.cost)}
            </span>
          )}
          {elapsed && (
            <span className="w-12 shrink-0 text-end font-mono text-muted-foreground text-xs tabular-nums">
              {elapsed}
            </span>
          )}
        </span>
      ),
      children: agent.children?.map(toNode),
    }
  }

  return (
    <section
      data-slot="agent-tree"
      className={cn('@container flex flex-col gap-2 text-sm', className)}
      {...props}
    >
      <p data-slot="agent-tree-summary" className="text-muted-foreground text-xs tabular-nums">
        {summary.join(', ')}
      </p>
      <TreeView
        aria-label={labels.tree}
        data={agents.map(toNode)}
        defaultExpanded={initialExpanded}
        onSelectedChange={([id]) => {
          const agent = id === undefined ? undefined : byId.get(id)
          if (agent) onSelect?.(agent)
        }}
      />
    </section>
  )
}

function StatusIcon({ status }: { status: AgentTreeStatus }) {
  if (status === 'running')
    return (
      <LoaderCircleIcon className="size-4 animate-spin text-primary motion-reduce:animate-none" />
    )
  if (status === 'done')
    return (
      <span className="flex size-4 items-center justify-center rounded-full bg-primary text-primary-foreground">
        <CheckIcon className="size-2.5" strokeWidth={3} />
      </span>
    )
  if (status === 'failed')
    return (
      <span className="flex size-4 items-center justify-center rounded-full bg-destructive text-white">
        <XIcon className="size-2.5" strokeWidth={3} />
      </span>
    )
  if (status === 'cancelled') return <BanIcon className="size-4" />
  return <CircleIcon className="size-4 text-border" />
}

export { AgentTree }
