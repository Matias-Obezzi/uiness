import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { AgentMetroMap, layoutMetro, type MetroAgent } from './agent-metro-map'

const agents: MetroAgent[] = [
  {
    id: 'lead',
    name: 'Lead',
    steps: [
      { id: 'plan', label: 'Plan', status: 'done' },
      { id: 'delegate', label: 'Delegate', status: 'done', handoffTo: 'search' },
      { id: 'merge', label: 'Merge', status: 'pending' },
    ],
  },
  {
    id: 'research',
    name: 'Research',
    steps: [
      { id: 'search', label: 'Search', status: 'done' },
      { id: 'read', label: 'Read', status: 'running' },
      { id: 'report', label: 'Report', status: 'pending', handoffTo: 'merge' },
    ],
  },
]

describe('layoutMetro', () => {
  it('starts a line at the station that hands it work and runs the giver on into the receiver', () => {
    const { stations, lines } = layoutMetro(agents)
    // Research starts at Delegate; Report runs on into Merge, which waits for it.
    expect(lines[1]?.route).toEqual(['delegate', 'search', 'read', 'report', 'merge'])
    expect(stations.get('search')?.col).toBe(2)
    expect(stations.get('merge')?.col).toBe(5)
    expect(stations.get('delegate')?.lines.size).toBe(2)
    expect(stations.get('merge')?.lines.size).toBe(2)
    expect(stations.get('plan')?.lines.size).toBe(1)
    // Every line runs left to right.
    for (const line of lines) {
      const cols = line.route.map((id) => stations.get(id)?.col ?? 0)
      expect(cols).toEqual([...cols].sort((a, b) => a - b))
      expect(line.stops).toHaveLength(line.route.length)
    }
  })

  it('lays the same agents out the same way every time', () => {
    expect(layoutMetro(agents).lines).toEqual(layoutMetro(agents).lines)
  })
})

describe('AgentMetroMap', () => {
  it('makes each station a button that says its agent, step, status and handoff', async () => {
    const user = userEvent.setup()
    const onStationSelect = vi.fn()
    render(<AgentMetroMap agents={agents} onStationSelect={onStationSelect} />)
    expect(screen.getByRole('region', { name: 'Agent map' })).toBeTruthy()
    const delegate = screen.getByRole('button', {
      name: 'Lead: Delegate, Done, hands off to Research',
    })
    await user.click(delegate)
    expect(onStationSelect).toHaveBeenCalledWith(agents[0]?.steps[1], agents[0])
    expect(screen.getByRole('button', { name: 'Research: Read, In progress' })).toBeTruthy()
  })

  it('lists every agent and step in order for screen readers', () => {
    const { container } = render(<AgentMetroMap agents={agents} />)
    const list = container.querySelector('ol.sr-only')
    expect(list?.textContent).toContain('Lead')
    expect([...(list?.querySelectorAll('li li') ?? [])].map((li) => li.textContent)).toEqual([
      'Plan, Done',
      'Delegate, Done, hands off to Research',
      'Merge, To do',
      'Search, Done',
      'Read, In progress',
      'Report, To do, hands off to Lead',
    ])
  })

  it('puts a train on each line that has started', () => {
    const { container } = render(<AgentMetroMap agents={agents} />)
    expect(container.querySelectorAll('[data-slot=agent-metro-map-train]')).toHaveLength(2)
  })
})
