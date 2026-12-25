import { useState } from 'react'
import { AgentTree, type AgentTreeNode } from '@/components/ui/agent-tree'

function agentsFrom(now: number): AgentTreeNode[] {
  const ago = (s: number) => now - s * 1000
  return [
    {
      id: 'lead',
      name: 'Lead: compare CRM vendors',
      status: 'running',
      startedAt: ago(94),
      cost: 0.09,
      tokens: 18_400,
      children: [
        {
          id: 'pricing',
          name: 'Pricing research',
          status: 'done',
          startedAt: ago(88),
          endedAt: ago(41),
          cost: 0.11,
          tokens: 22_100,
          children: [
            {
              id: 'scrape',
              name: 'Scrape pricing pages',
              status: 'done',
              startedAt: ago(85),
              endedAt: ago(60),
              cost: 0.04,
              tokens: 9_800,
            },
          ],
        },
        {
          id: 'reviews',
          name: 'Review summaries',
          status: 'running',
          startedAt: ago(70),
          cost: 0.08,
          tokens: 15_600,
          children: [
            {
              id: 'g2',
              name: 'Fetch G2 reviews',
              status: 'failed',
              startedAt: ago(66),
              endedAt: ago(52),
              cost: 0.02,
              tokens: 3_100,
            },
            {
              id: 'reddit',
              name: 'Search Reddit threads',
              status: 'cancelled',
              startedAt: ago(52),
              endedAt: ago(49),
            },
          ],
        },
        { id: 'write', name: 'Write the report', status: 'queued', cost: 0.08 },
      ],
    },
  ]
}

export default function AgentTreeDemo() {
  const [agents] = useState(() => agentsFrom(Date.now()))
  const [picked, setPicked] = useState<AgentTreeNode>()
  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <AgentTree agents={agents} onSelect={setPicked} className="rounded-xl border bg-card p-3" />
      <p className="text-muted-foreground text-sm">
        {picked ? `Showing the transcript of “${picked.name}”.` : 'Pick an agent to see its work.'}
      </p>
    </div>
  )
}
