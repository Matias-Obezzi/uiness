import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { layoutOrgChart, OrgChart, type OrgChartPerson } from './org-chart'

const org: OrgChartPerson = {
  id: 'ceo',
  name: 'Ada Lovelace',
  title: 'CEO',
  department: 'Exec',
  children: [
    {
      id: 'cto',
      name: 'Alan Turing',
      title: 'CTO',
      department: 'Engineering',
      children: [
        { id: 'e1', name: 'Grace Hopper', title: 'Engineer', department: 'Engineering' },
        { id: 'e2', name: 'Linus Torvalds', title: 'Engineer', department: 'Engineering' },
        { id: 'e3', name: 'Inés Moreno', title: 'Engineer', department: 'Engineering' },
      ],
    },
    { id: 'cfo', name: 'Mary Jackson', title: 'CFO', department: 'Finance' },
    {
      id: 'cmo',
      name: 'Joan Clarke',
      title: 'CMO',
      department: 'Marketing',
      children: [{ id: 'm1', name: 'Hedy Lamarr', title: 'Designer', department: 'Marketing' }],
    },
  ],
}

const item = (name: RegExp) => screen.getByRole('treeitem', { name })

describe('layoutOrgChart', () => {
  it('keeps cards apart on every level and centers managers over their reports', () => {
    const placed = layoutOrgChart(org)
    const at = (id: string) => placed.find((p) => p.person.id === id)
    for (const a of placed)
      for (const b of placed)
        if (a !== b && a.y === b.y) expect(Math.abs(a.x - b.x)).toBeGreaterThanOrEqual(208 + 16)
    expect(at('cto')?.x).toBeCloseTo(((at('e1')?.x ?? 0) + (at('e3')?.x ?? 0)) / 2)
    expect(at('ceo')?.x).toBeCloseTo(((at('cto')?.x ?? 0) + (at('cmo')?.x ?? 0)) / 2)
    expect(at('e1')?.y).toBeGreaterThan(at('cto')?.y ?? 0)
    expect(at('ceo')?.total).toBe(7)
  })

  it('leaves out the reports of a folded manager', () => {
    const placed = layoutOrgChart(org, new Set(['cto']))
    expect(placed.map((p) => p.person.id)).toEqual(['ceo', 'cto', 'cfo', 'cmo', 'm1'])
    expect(placed.find((p) => p.person.id === 'cto')?.reports).toEqual([])
  })
})

describe('OrgChart', () => {
  it('draws a tree with levels, connectors and a department legend', () => {
    render(<OrgChart data={org} />)
    expect(screen.getByRole('tree', { name: 'Organization chart' })).toBeTruthy()
    const ceo = item(/^Ada Lovelace/)
    expect(ceo.getAttribute('aria-level')).toBe('1')
    expect(ceo.getAttribute('aria-expanded')).toBe('true')
    expect(ceo.tabIndex).toBe(0)
    expect(item(/^Mary Jackson/).getAttribute('aria-posinset')).toBe('2')
    expect(item(/^Grace Hopper/).getAttribute('aria-level')).toBe('3')
    expect(item(/^Grace Hopper/).getAttribute('aria-label')).toBe(
      'Grace Hopper, Engineer, Engineering',
    )
    expect(document.querySelectorAll('[data-slot=org-chart-lines] path')).toHaveLength(7)
    expect(screen.getByText('Finance')).toBeTruthy()
  })

  it('walks managers, reports and siblings with the arrow keys and folds with Enter', async () => {
    const user = userEvent.setup()
    render(<OrgChart data={org} />)
    item(/^Ada Lovelace/).focus()
    await user.keyboard('{ArrowDown}')
    await waitFor(() => expect(document.activeElement).toBe(item(/^Alan Turing/)))
    await user.keyboard('{ArrowRight}{ArrowRight}')
    await waitFor(() => expect(document.activeElement).toBe(item(/^Joan Clarke/)))
    await user.keyboard('{ArrowDown}')
    await waitFor(() => expect(document.activeElement).toBe(item(/^Hedy Lamarr/)))
    await user.keyboard('{ArrowUp}{ArrowLeft}{ArrowLeft}')
    await waitFor(() => expect(document.activeElement).toBe(item(/^Alan Turing/)))
    await user.keyboard('{Enter}')
    expect(item(/^Alan Turing/).getAttribute('aria-expanded')).toBe('false')
    expect(screen.queryByRole('treeitem', { name: /^Grace Hopper/ })).toBeNull()
    expect(
      screen.getByRole('button', { name: 'Show 3 people under Alan Turing' }).textContent,
    ).toBe('3')
    await user.click(screen.getByRole('button', { name: 'Show 3 people under Alan Turing' }))
    expect(item(/^Grace Hopper/)).toBeTruthy()
  })

  it('selects a person on click and with Space', async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    render(<OrgChart data={org} onSelect={onSelect} />)
    await user.click(item(/^Mary Jackson/))
    expect(onSelect).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'cfo' }))
    expect(item(/^Mary Jackson/).getAttribute('aria-selected')).toBe('true')
    item(/^Ada Lovelace/).focus()
    await user.keyboard(' ')
    expect(onSelect).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'ceo' }))
  })

  it('unfolds and lights the path to a searched person, ignoring accents', async () => {
    const user = userEvent.setup()
    render(<OrgChart data={org} />)
    item(/^Alan Turing/).focus()
    await user.keyboard('{Enter}')
    await user.type(screen.getByRole('searchbox', { name: 'Search people' }), 'ines')
    const ines = item(/^Inés Moreno/)
    expect(ines.hasAttribute('data-match')).toBe(true)
    expect(item(/^Alan Turing/).hasAttribute('data-path')).toBe(true)
    expect(item(/^Mary Jackson/).hasAttribute('data-path')).toBe(false)
    expect(document.querySelectorAll('[data-slot=org-chart-lines] [data-lit]')).toHaveLength(2)
    await user.type(screen.getByRole('searchbox'), 'zzz')
    expect(screen.getByRole('status').textContent).toBe('No one found')
  })

  it('hides titles in compact mode', () => {
    render(<OrgChart data={org} compact />)
    expect(screen.queryByText('CTO')).toBeNull()
    expect(item(/^Alan Turing, CTO/)).toBeTruthy()
  })
})
