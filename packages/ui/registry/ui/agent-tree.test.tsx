import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { AgentTree, type AgentTreeNode } from './agent-tree'

const agents: AgentTreeNode[] = [
  {
    id: 'lead',
    name: 'Lead',
    status: 'running',
    startedAt: 0,
    endedAt: 65_000,
    cost: 0.2,
    children: [
      { id: 'pricing', name: 'Pricing', status: 'done', startedAt: 0, endedAt: 12_000, cost: 0.12 },
      {
        id: 'reviews',
        name: 'Reviews',
        status: 'failed',
        cost: 0.1,
        children: [{ id: 'g2', name: 'G2 reader', status: 'cancelled' }],
      },
      { id: 'docs', name: 'Docs', status: 'queued' },
    ],
  },
]

const item = (name: string) => screen.getByRole('treeitem', { name: new RegExp(`^${name}`) })

describe('AgentTree', () => {
  it('sums up the run and shows each agent with its status, time and cost', () => {
    render(<AgentTree agents={agents} locale="en-US" />)
    expect(screen.getByText('5 agents, 1 running, 1 failed, $0.42')).toBeTruthy()
    expect(screen.getByRole('tree', { name: 'Agents' })).toBeTruthy()
    expect(item('Lead, Running').textContent).toContain('1m 5s')
    expect(item('Pricing, Done').textContent).toContain('$0.12')
    expect(item('G2 reader, Cancelled').getAttribute('aria-level')).toBe('3')
  })

  it('leaves out what did not happen from the summary', () => {
    render(<AgentTree agents={[{ id: 'a', name: 'Solo', status: 'done' }]} />)
    expect(screen.getByText('1 agent')).toBeTruthy()
  })

  it('is a tree for the keyboard and selects with Enter', async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    render(<AgentTree agents={agents} onSelect={onSelect} />)
    await user.tab()
    expect(document.activeElement).toBe(item('Lead'))
    // Every agent with sub-agents starts open.
    expect(item('Reviews').getAttribute('aria-expanded')).toBe('true')
    await user.keyboard('{ArrowDown}{ArrowDown}{ArrowLeft}')
    expect(item('Reviews').getAttribute('aria-expanded')).toBe('false')
    await user.keyboard('{ArrowRight}')
    expect(item('Reviews').getAttribute('aria-expanded')).toBe('true')
    await user.keyboard('{End}{Enter}')
    expect(onSelect).toHaveBeenLastCalledWith(agents[0]?.children?.[2])
    await user.keyboard('{Home}{ArrowLeft}')
    expect(item('Lead').getAttribute('aria-expanded')).toBe('false')
  })

  it('opens only the agents it is told to', () => {
    render(<AgentTree agents={agents} defaultExpanded={[]} />)
    expect(item('Lead').getAttribute('aria-expanded')).toBe('false')
  })
})
