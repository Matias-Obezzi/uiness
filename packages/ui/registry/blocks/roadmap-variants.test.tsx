import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { Roadmap02 } from './roadmap-02'
import { Roadmap03 } from './roadmap-03'
import { Roadmap04 } from './roadmap-04'
import { Roadmap05 } from './roadmap-05'

let reduce = false

beforeAll(() => {
  window.matchMedia = ((query: string) => ({
    matches: reduce && query.includes('reduce'),
    media: query,
    onchange: null,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent: () => false,
  })) as typeof window.matchMedia
  window.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver
})

beforeEach(() => {
  reduce = false
  Element.prototype.animate = () =>
    ({ cancel() {}, finish() {}, play() {}, pause() {} }) as unknown as Animation
})

describe('Roadmap02', () => {
  it('lays quarters on a focusable row, marks the current one and fills the bars', () => {
    render(
      <Roadmap02
        quarters={['Q1', 'Q2']}
        current="Q2"
        milestones={[
          { id: 'a', title: 'Alpha', quarter: 'Q1', progress: 100 },
          { id: 'b', title: 'Beta', quarter: 'Q2', progress: 40 },
          { id: 'c', title: 'Gamma', quarter: 'Q2', progress: 0 },
        ]}
      />,
    )
    const row = screen.getByRole('region', { name: 'Quarters' })
    expect(row.tabIndex).toBe(0)
    const current = row.querySelector('[aria-current=date]') as HTMLElement
    expect(within(current).getByText('Now')).toBeTruthy()
    expect(within(current).getByText('0 of 2 done')).toBeTruthy()
    expect(screen.getByText('1 of 1 done')).toBeTruthy()
    expect(screen.getByRole('progressbar', { name: 'Beta' }).getAttribute('aria-valuenow')).toBe(
      '40',
    )
    expect(screen.getByText('Done')).toBeTruthy()
    expect(screen.getByText('In progress')).toBeTruthy()
    expect(screen.getByText('Planned')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Previous quarter' })).toBeTruthy()
  })

  it('swallows the click that ends a mouse drag', () => {
    const onClick = vi.fn()
    render(<Roadmap02 onClick={onClick} />)
    const row = screen.getByRole('region', { name: 'Quarters' })
    const pointer = { pointerType: 'mouse', button: 0, pointerId: 1 }
    fireEvent.pointerDown(row, { ...pointer, clientX: 200 })
    fireEvent.pointerMove(row, { ...pointer, clientX: 120 })
    expect(row.hasAttribute('data-dragging')).toBe(true)
    fireEvent.pointerUp(row, pointer)
    fireEvent.click(row)
    expect(onClick).not.toHaveBeenCalled()
    expect(row.hasAttribute('data-dragging')).toBe(false)
  })
})

describe('Roadmap03', () => {
  it('shows each horizon with its note and items, linking those with an href', () => {
    render(
      <Roadmap03
        horizons={[
          { label: 'Now', note: 'Committed', items: [{ id: 'a', title: 'Alpha', href: '/a' }] },
          { label: 'Next', items: [{ id: 'b', title: 'Beta' }] },
          { label: 'Later', items: [{ id: 'c', title: 'Gamma', description: 'Maybe' }] },
        ]}
        footnote={null}
      />,
    )
    expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual([
      'Now',
      'Next',
      'Later',
    ])
    expect(screen.getByText('Committed')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Alpha' }).getAttribute('href')).toBe('/a')
    expect(screen.getByText('Maybe')).toBeTruthy()
    expect(screen.queryByText('Updated every two weeks.')).toBeNull()
  })

  it('does not hide the columns under reduced motion', () => {
    reduce = true
    const { container } = render(<Roadmap03 />)
    for (const column of container.querySelectorAll('[data-slot=roadmap-horizon]'))
      expect(column.className).not.toMatch(/opacity-0|animate-in/)
  })
})

describe('Roadmap04', () => {
  const requests = [
    {
      id: 'a',
      title: 'Alpha export',
      status: 'planned' as const,
      votes: 10,
      authorId: 'me',
      createdAt: '2026-01-01',
    },
    {
      id: 'b',
      title: 'Beta widgets',
      status: 'review' as const,
      votes: 10,
      voted: true,
      authorId: 'me',
      createdAt: '2026-02-01',
    },
  ]
  const users = [{ id: 'me', name: 'Me' }]
  const titles = () =>
    screen
      .getAllByRole('heading', { level: 3 })
      .map((h) => h.textContent)
      .filter(Boolean)

  it('re-ranks by votes as they change and slides the rows', async () => {
    const user = userEvent.setup()
    const onVote = vi.fn()
    render(<Roadmap04 requests={requests} users={users} onVote={onVote} />)
    await user.click(screen.getByRole('button', { name: 'Vote for Alpha export, 10 votes' }))
    expect(onVote).toHaveBeenCalledWith('a', true)
    expect(screen.getByRole('button', { name: 'Vote for Alpha export, 11 votes' })).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Vote for Beta widgets, 10 votes' }))
    expect(onVote).toHaveBeenCalledWith('b', false)
    expect(titles()).toEqual(['Alpha export', 'Beta widgets'])
    await user.click(screen.getByRole('radio', { name: 'New' }))
    expect(titles()).toEqual(['Beta widgets', 'Alpha export'])
  })

  it('takes a failed vote back', async () => {
    const user = userEvent.setup()
    render(
      <Roadmap04
        requests={requests}
        users={users}
        onVote={() => Promise.reject(new Error('no'))}
      />,
    )
    await user.click(screen.getByRole('button', { name: /Vote for Alpha export/ }))
    expect(await screen.findByRole('alert')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Vote for Alpha export, 10 votes' })).toBeTruthy()
  })

  it('searches, filters by status and posts a new idea, shown on top under New, with its vote', async () => {
    const user = userEvent.setup()
    const onPost = vi.fn()
    render(<Roadmap04 requests={requests} users={users} onPost={onPost} />)
    const field = screen.getByRole('searchbox', { name: /Search ideas/ })
    await user.type(field, 'widgets')
    expect(titles()).toEqual(['Beta widgets'])
    await user.clear(field)
    await user.click(screen.getByRole('button', { name: /Planned/ }))
    expect(titles()).toEqual(['Alpha export'])
    await user.type(field, 'Gamma sync')
    await user.type(screen.getByRole('textbox', { name: 'Details (optional)' }), 'Please')
    await user.click(screen.getByRole('button', { name: 'Post idea' }))
    expect(onPost).toHaveBeenCalledWith({ title: 'Gamma sync', details: 'Please' })
    expect(await screen.findByText('Your idea is on the board.')).toBeTruthy()
    expect(titles()[0]).toBe('Gamma sync')
    expect(screen.getByRole('button', { name: 'Vote for Gamma sync, 1 votes' })).toBeTruthy()
  })

  it('opens a request in a sheet and adds a comment', async () => {
    const user = userEvent.setup()
    const onComment = vi.fn()
    render(<Roadmap04 requests={requests} users={users} onComment={onComment} />)
    await user.click(screen.getByRole('button', { name: 'Alpha export' }))
    const sheet = screen.getByRole('dialog', { name: 'Alpha export' })
    expect(within(sheet).getByText('No comments yet.')).toBeTruthy()
    await user.type(within(sheet).getByRole('textbox', { name: 'Add a comment' }), 'Yes please')
    await user.click(within(sheet).getByRole('button', { name: 'Comment' }))
    expect(onComment).toHaveBeenCalledWith('a', 'Yes please', undefined)
    expect(within(sheet).getByText('Yes please')).toBeTruthy()
  })
})

describe('Roadmap05', () => {
  const stages = [
    { id: 'a', horizon: '2027', title: 'Alpha' },
    { id: 'b', horizon: '2028', title: 'Beta' },
    { id: 'c', horizon: 'North star', title: 'Gamma' },
  ]

  it('lists the stages in order and lights them as the beam passes', () => {
    const { container } = render(<Roadmap05 stages={stages} />)
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
    expect(screen.getByText('North star')).toBeTruthy()
    // jsdom lays nothing out, so the path counts as scrolled past and every node is lit.
    expect(container.querySelectorAll('[data-state=lit]')).toHaveLength(3)
    expect(container.querySelector('[data-slot=glow-border]')).toBeTruthy()
  })

  it('lights the whole path at once under reduced motion', () => {
    reduce = true
    const { container } = render(<Roadmap05 stages={stages} />)
    expect(container.querySelectorAll('[data-state=lit]')).toHaveLength(3)
    expect((container.querySelector('[data-slot=roadmap-beam]') as HTMLElement).style.height).toBe(
      '100%',
    )
  })
})
