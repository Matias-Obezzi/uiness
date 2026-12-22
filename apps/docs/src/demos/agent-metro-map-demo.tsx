import { useEffect, useState } from 'react'
import {
  AgentMetroMap,
  type MetroAgent,
  type MetroStepStatus,
} from '@/components/ui/agent-metro-map'

const agents: MetroAgent[] = [
  {
    id: 'lead',
    name: 'Lead',
    steps: [
      { id: 'plan', label: 'Plan', status: 'pending' },
      { id: 'split', label: 'Split work', status: 'pending', handoffTo: 'p-search' },
      { id: 'brief', label: 'Brief', status: 'pending', handoffTo: 'r-search' },
      { id: 'merge', label: 'Merge', status: 'pending' },
      { id: 'answer', label: 'Answer', status: 'pending' },
    ],
  },
  {
    id: 'pricing',
    name: 'Pricing',
    steps: [
      { id: 'p-search', label: 'Search', status: 'pending' },
      { id: 'p-read', label: 'Read pages', status: 'pending' },
      { id: 'p-table', label: 'Price table', status: 'pending', handoffTo: 'merge' },
    ],
  },
  {
    id: 'reviews',
    name: 'Reviews',
    steps: [
      { id: 'r-search', label: 'Search', status: 'pending' },
      { id: 'r-fetch', label: 'Fetch G2', status: 'pending' },
      { id: 'r-sum', label: 'Summary', status: 'pending', handoffTo: 'merge' },
    ],
  },
]

// The order the run plays out in: each tick starts one step and ends the one before on its line.
const script: [string, MetroStepStatus][] = [
  ['plan', 'done'],
  ['split', 'done'],
  ['p-search', 'done'],
  ['brief', 'done'],
  ['p-read', 'done'],
  ['r-search', 'done'],
  ['r-fetch', 'error'],
  ['p-table', 'done'],
  ['r-sum', 'done'],
  ['merge', 'done'],
  ['answer', 'done'],
]

export default function AgentMetroMapDemo() {
  const [tick, setTick] = useState(0)
  const [picked, setPicked] = useState('')
  useEffect(() => {
    if (tick > script.length) return
    const timer = setTimeout(() => setTick(tick + 1), 1400)
    return () => clearTimeout(timer)
  }, [tick])
  const status = new Map<string, MetroStepStatus>(script.slice(0, tick - 1))
  const [current] = script[tick - 1] ?? []
  const live: MetroAgent[] = agents.map((agent) => ({
    ...agent,
    steps: agent.steps.map((step) => ({
      ...step,
      status: step.id === current ? 'running' : (status.get(step.id) ?? 'pending'),
    })),
  }))
  return (
    <div className="flex w-full max-w-2xl flex-col gap-3">
      <AgentMetroMap
        agents={live}
        onStationSelect={(step, agent) => setPicked(`${agent.name} · ${step.label}`)}
      />
      <p className="text-muted-foreground text-xs">{picked || 'Pick a station.'}</p>
    </div>
  )
}
