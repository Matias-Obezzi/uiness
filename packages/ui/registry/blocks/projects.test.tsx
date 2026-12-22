import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { Projects01 } from './projects-01'
import { Projects02 } from './projects-02'
import { Projects03 } from './projects-03'
import { Projects04 } from './projects-04'
import { Projects05 } from './projects-05'

beforeAll(() => {
  window.matchMedia = ((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent: () => false,
  })) as typeof window.matchMedia
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver
  Element.prototype.scrollIntoView ??= () => {}
  Element.prototype.hasPointerCapture ??= () => false
})

const row = (key: string) =>
  screen
    .getAllByRole('button')
    .find((b) => b.dataset.issue && b.textContent?.includes(key)) as HTMLElement

describe('Projects01', () => {
  it('groups issues by status and walks them with J and K', async () => {
    const user = userEvent.setup()
    render(<Projects01 />)
    const groups = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)
    expect(groups).toEqual([
      'In progress2 issues',
      'In review1 issue',
      'Todo3 issues',
      'Backlog2 issues',
      'Done1 issue',
    ])
    row('ENG-142').focus()
    await user.keyboard('j')
    expect(document.activeElement).toBe(row('ENG-139'))
    await user.keyboard('j')
    // Across the group boundary, into In review.
    expect(document.activeElement).toBe(row('ENG-131'))
    await user.keyboard('k')
    expect(document.activeElement).toBe(row('ENG-139'))
    // One focus stop for the list.
    expect(row('ENG-139').tabIndex).toBe(0)
    expect(row('ENG-142').tabIndex).toBe(-1)
  })

  it('changes the status from the S picker and keeps the focus on the moved row', async () => {
    const user = userEvent.setup()
    const onStatusChange = vi.fn()
    render(<Projects01 onStatusChange={onStatusChange} />)
    row('ENG-147').focus()
    await user.keyboard('s')
    const dialog = screen.getByRole('dialog', { name: 'Change status of ENG-147' })
    await user.click(within(dialog).getByRole('option', { name: 'Done' }))
    expect(onStatusChange).toHaveBeenCalledWith('i4', 'done')
    const done = screen.getByRole('region', { name: /^Done/ })
    expect(within(done).getByText('Rate limit the public search endpoint')).toBeTruthy()
    await waitFor(() => expect(document.activeElement).toBe(row('ENG-147')))
  })

  it('filters by priority and text, and opens an issue in the panel', async () => {
    const user = userEvent.setup()
    const onPriorityChange = vi.fn()
    render(<Projects01 onPriorityChange={onPriorityChange} />)
    await user.click(screen.getByRole('button', { name: /Urgent/, pressed: false }))
    expect(screen.getAllByRole('listitem')).toHaveLength(1)
    await user.click(screen.getByRole('button', { name: /Urgent/, pressed: true }))
    await user.type(screen.getByRole('searchbox', { name: 'Filter issues' }), 'eng-120')
    expect(screen.getAllByRole('listitem')).toHaveLength(1)

    await user.click(row('ENG-120'))
    const panel = screen.getByRole('complementary', { name: 'Audit log for workspace settings' })
    await user.click(within(panel).getByRole('button', { name: 'Priority: Medium' }))
    await user.click(screen.getByRole('option', { name: 'High' }))
    expect(onPriorityChange).toHaveBeenCalledWith('i8', 'high')
    expect(within(panel).getByRole('button', { name: 'Priority: High' })).toBeTruthy()
    await user.click(within(panel).getByRole('button', { name: 'Close' }))
    expect(screen.queryByRole('complementary')).toBeNull()
    await waitFor(() => expect(document.activeElement).toBe(row('ENG-120')))
  })
})

const headers = () =>
  [
    ...document.querySelectorAll('[data-slot=block-projects-02] .grid > div[class*=rounded-md]'),
  ].map((el) => el.textContent)

describe('Projects02', () => {
  it('counts each column against its WIP limit and adds up points', () => {
    render(<Projects02 />)
    expect(headers()).toEqual([
      'To do 39 pts',
      'In progress 3/321 pts',
      'In review 1/22 pts',
      'Done 23 pts',
    ])
    expect(screen.getAllByText('3 of 35 points done')).not.toHaveLength(0)
    expect(screen.getByRole('progressbar', { name: '3 of 35 points done' })).toBeTruthy()
  })

  it('moves a story across columns and lanes with the keyboard', async () => {
    const user = userEvent.setup()
    const onMove = vi.fn()
    render(<Projects02 onMove={onMove} />)
    screen.getByRole('button', { name: /^APP-34,/ }).focus()
    await user.keyboard(' ')
    await user.keyboard('{ArrowRight}')
    await user.keyboard(' ')
    expect(onMove).toHaveBeenCalledWith('s2', { status: 'progress', assignee: 'Ana Ruiz' })
    expect(headers()[1]).toBe('In progress 4/3, over the limit24 pts')
    expect(document.querySelector('[data-over-limit]')).toBeTruthy()

    // From Ana's Done, right carries on into Tom's lane.
    screen.getByRole('button', { name: /^APP-28,/ }).focus()
    await user.keyboard(' ')
    await user.keyboard('{ArrowRight}')
    await user.keyboard(' ')
    expect(onMove).toHaveBeenLastCalledWith('s3', { status: 'todo', assignee: 'Tom Becker' })
    expect(screen.getAllByText('1 of 35 points done')).not.toHaveLength(0)
  })
})

describe('Projects03', () => {
  const today = new Date(2026, 11, 22)
  const day = (n: number) => new Date(2026, 11, 22 + n)

  it('adds progress up from the teams and counts open risks as they are checked off', async () => {
    const user = userEvent.setup()
    const onRiskChange = vi.fn()
    render(
      <Projects03
        today={today}
        due={day(-2)}
        milestones={[
          { id: 'a', name: 'Design', start: day(-10), end: day(-3), progress: 1 },
          { id: 'b', name: 'Build', start: day(-2), end: day(8), progress: 0.4, dependsOn: ['a'] },
        ]}
        onRiskChange={onRiskChange}
      />,
    )
    const stat = (label: string) =>
      screen.getByText(label, { selector: 'dt' }).nextElementSibling?.textContent ??
      screen.getByText(label, { selector: 'dt' }).parentElement?.querySelector('dd')?.textContent
    expect(stat('Progress')).toBe('53%')
    expect(stat('Milestones')).toBe('1 of 2 done')
    expect(stat('Open risks')).toBe('2')
    expect(stat('Due')).toBe('2 days late')
    expect(screen.getByRole('region', { name: 'Timeline' })).toBeTruthy()
    expect(screen.getByRole('progressbar', { name: 'Mobile' }).getAttribute('aria-valuenow')).toBe(
      '32',
    )

    await user.click(screen.getByRole('checkbox', { name: /App store review/ }))
    expect(onRiskChange).toHaveBeenCalledWith('r1', true)
    expect(stat('Open risks')).toBe('1')
  })
})

describe('Projects04', () => {
  it('ticks, adds and reorders subtasks, and the progress follows', async () => {
    const user = userEvent.setup()
    const onSubtasksChange = vi.fn()
    render(<Projects04 onSubtasksChange={onSubtasksChange} />)
    expect(screen.getByText('2 of 5')).toBeTruthy()
    const box = screen.getByRole('checkbox', { name: 'Plan cards with the yearly toggle' })
    box.focus()
    // Space ticks the box instead of picking the row up.
    await user.keyboard(' ')
    expect(box.getAttribute('aria-checked')).toBe('true')
    expect(screen.getByText('3 of 5')).toBeTruthy()

    await user.type(
      screen.getByRole('textbox', { name: 'Add a subtask' }),
      'Launch checklist{Enter}',
    )
    expect(screen.getByText('3 of 6')).toBeTruthy()
    expect(onSubtasksChange).toHaveBeenLastCalledWith(
      expect.arrayContaining([expect.objectContaining({ title: 'Launch checklist' })]),
    )

    const titles = () =>
      within(screen.getByRole('list', { name: 'Subtasks' }))
        .getAllByRole('listitem')
        .map((li) => li.getAttribute('aria-label'))
    screen.getByRole('listitem', { name: 'Audit the current page' }).focus()
    await user.keyboard(' ')
    await user.keyboard('{ArrowDown}')
    await user.keyboard(' ')
    expect(titles().slice(0, 2)).toEqual([
      'Wireframes for desktop and mobile',
      'Audit the current page',
    ])
  })

  it('reports property changes and new comments', async () => {
    const user = userEvent.setup()
    const onTaskChange = vi.fn()
    const onComment = vi.fn()
    render(<Projects04 onTaskChange={onTaskChange} onComment={onComment} />)
    const panel = screen.getByRole('complementary', { name: 'Properties' })
    await user.selectOptions(within(panel).getByRole('combobox', { name: 'Status' }), 'review')
    expect(onTaskChange).toHaveBeenCalledWith({ status: 'review' })
    await user.selectOptions(within(panel).getByRole('combobox', { name: 'Assignee' }), '')
    expect(onTaskChange).toHaveBeenLastCalledWith({ assignee: undefined })

    await user.type(screen.getByRole('textbox', { name: 'Add a comment' }), 'Looks good')
    await user.click(screen.getByRole('button', { name: 'Comment' }))
    expect(onComment).toHaveBeenCalledWith('Looks good', undefined)
    expect(screen.getByText('Looks good')).toBeTruthy()
  })
})

describe('Projects05', () => {
  const today = new Date(2026, 11, 22)
  const projects = [
    {
      id: 'a',
      name: 'Alpha',
      health: 'on-track' as const,
      owner: { name: 'Ana Ruiz' },
      due: '2027-01-10',
      progress: 0.5,
    },
    {
      id: 'b',
      name: 'Beta',
      health: 'at-risk' as const,
      owner: { name: 'Tom Becker' },
      due: '2026-12-01',
      progress: 0.9,
    },
    {
      id: 'c',
      name: 'Gamma',
      health: 'off-track' as const,
      owner: { name: 'Kai Tanaka' },
      due: '2026-12-30',
      progress: 0.2,
    },
  ]

  it('filters by health on the board and marks overdue projects', async () => {
    const user = userEvent.setup()
    const onOpen = vi.fn()
    render(<Projects05 projects={projects} today={today} onOpen={onOpen} />)
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(3)
    expect(screen.getByText(/Overdue/).closest('li')?.textContent).toContain('Beta')
    await user.click(screen.getByRole('button', { name: /At risk/ }))
    expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual(['Beta'])
    await user.click(screen.getByRole('button', { name: 'Beta' }))
    expect(onOpen).toHaveBeenCalledWith(expect.objectContaining({ id: 'b' }))
  })

  it('switches to a sortable table that keeps the filter', async () => {
    const user = userEvent.setup()
    render(<Projects05 projects={projects} today={today} />)
    await user.click(screen.getByRole('button', { name: /Off track/ }))
    await user.click(screen.getByRole('radio', { name: 'Table' }))
    const table = screen.getByRole('table')
    expect(within(table).getAllByRole('row')).toHaveLength(2)
    expect(within(table).getByText('Gamma')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: /^All/ }))
    expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(4)
  })
})
