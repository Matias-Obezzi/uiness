import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { groupActivity, Notifications02 } from './notifications-02'
import { Notifications03 } from './notifications-03'
import { Notifications04 } from './notifications-04'
import { Notifications05 } from './notifications-05'

let reduce = false
let animations = 0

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
  // Radix menus measure and observe.
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver
  Element.prototype.scrollIntoView ??= () => {}
  Element.prototype.hasPointerCapture ??= () => false
})

beforeEach(() => {
  reduce = false
  animations = 0
  Element.prototype.animate = () => {
    animations++
    return { cancel() {}, pause() {}, finish() {} } as unknown as Animation
  }
})

afterEach(() => {
  vi.useRealTimers()
})

const now = new Date('2026-12-22T12:00:00')
const at = (minutes: number) => new Date(now.getTime() - minutes * 60000).toISOString()

describe('Notifications02', () => {
  const events = [
    { id: 'r', kind: 'request' as const, actor: { name: 'Lucía' }, target: 'Roadmap', time: at(1) },
    { id: 'l1', kind: 'like' as const, actor: { name: 'Ana' }, target: 'Post', time: at(2) },
    {
      id: 'c',
      kind: 'comment' as const,
      actor: { name: 'Priya' },
      target: 'Post',
      time: at(3),
      text: 'Nice',
    },
    { id: 'l2', kind: 'like' as const, actor: { name: 'Tomás' }, target: 'Post', time: at(4) },
    { id: 'l3', kind: 'like' as const, actor: { name: 'Kenji' }, target: 'Post', time: at(5) },
  ]

  it('folds likes on the same target into one line', () => {
    expect(groupActivity(events).map((g) => g.events.length)).toEqual([1, 3, 1])
    render(<Notifications02 events={events} now={now} locale="en-US" />)
    expect(screen.getByText('and 2 others')).toBeTruthy()
    expect(screen.getByText('Nice').tagName).toBe('BLOCKQUOTE')
    expect(screen.getAllByRole('listitem').length).toBeGreaterThanOrEqual(3)
  })

  it('settles a request in place and undoes it', async () => {
    const user = userEvent.setup()
    const onDecide = vi.fn()
    render(<Notifications02 events={events} now={now} onDecide={onDecide} />)
    await user.click(screen.getByRole('button', { name: 'Approve, Lucía' }))
    expect(onDecide).toHaveBeenLastCalledWith('r', 'approve')
    expect(screen.getByText('Approved')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Undo, Lucía' }))
    expect(onDecide).toHaveBeenLastCalledWith('r', null)
    expect(screen.getByRole('button', { name: 'Decline, Lucía' })).toBeTruthy()
  })
})

describe('Notifications03', () => {
  const items = [
    { id: 'a', reason: 'mention' as const, title: 'Alpha', source: 'web', time: at(5) },
    { id: 'b', reason: 'assigned' as const, title: 'Beta', source: 'core', time: at(10) },
    {
      id: 'c',
      reason: 'update' as const,
      title: 'Gamma',
      source: 'core',
      time: at(20),
      read: true,
    },
  ]

  it('filters by tab and unread only', async () => {
    const user = userEvent.setup()
    render(<Notifications03 items={items} now={now} />)
    expect(screen.getAllByRole('checkbox', { name: /^Select (Alpha|Beta|Gamma)$/ })).toHaveLength(3)
    await user.click(screen.getByRole('tab', { name: /Mentions/ }))
    expect(screen.getAllByRole('checkbox', { name: /^Select (Alpha|Beta|Gamma)$/ })).toHaveLength(1)
    await user.click(screen.getByRole('tab', { name: /^All/ }))
    await user.click(screen.getByRole('checkbox', { name: 'Unread only' }))
    expect(screen.queryByText('Gamma')).toBeNull()
  })

  it('selects all, marks read, archives with undo', async () => {
    const user = userEvent.setup()
    const onAction = vi.fn()
    render(<Notifications03 items={items} now={now} onAction={onAction} />)
    await user.click(screen.getByRole('checkbox', { name: 'Select Alpha' }))
    expect(screen.getByRole('checkbox', { name: 'Select all' }).getAttribute('data-state')).toBe(
      'indeterminate',
    )
    await user.click(screen.getByRole('checkbox', { name: 'Select all' }))
    expect(screen.getByText('3 selected')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Mark as read' }))
    expect(onAction).toHaveBeenLastCalledWith('read', ['a', 'b', 'c'], undefined)
    await user.click(screen.getByRole('button', { name: 'Archive' }))
    expect(screen.getByText('Inbox zero')).toBeTruthy()
    await user.click(within(screen.getByRole('status')).getByRole('button', { name: 'Undo' }))
    expect(onAction).toHaveBeenLastCalledWith('restore', ['a', 'b', 'c'], undefined)
    expect(screen.getByText('Alpha')).toBeTruthy()
  })

  it('snoozes into the Snoozed tab', async () => {
    const user = userEvent.setup()
    const onAction = vi.fn()
    render(<Notifications03 items={items} now={now} onAction={onAction} />)
    await user.click(screen.getByRole('checkbox', { name: 'Select Beta' }))
    await user.click(screen.getByRole('button', { name: 'Snooze' }))
    await user.click(await screen.findByRole('menuitem', { name: /Tomorrow/ }))
    expect(onAction.mock.calls[0]?.[0]).toBe('snooze')
    expect((onAction.mock.calls[0] as [string, string[], Date])[2].getDate()).toBe(23)
    expect(screen.queryByText('Beta')).toBeNull()
    await user.click(screen.getByRole('tab', { name: /Snoozed/ }))
    expect(screen.getByText('Beta')).toBeTruthy()
    expect(screen.getByText(/^Until /)).toBeTruthy()
  })
})

describe('Notifications04', () => {
  it('fans a pile out and folds it back, moving focus and animating', async () => {
    const user = userEvent.setup()
    render(<Notifications04 now={now} locale="en-US" />)
    expect(screen.getByText('12:00')).toBeTruthy()
    const pile = screen.getByRole('button', { name: 'Messages, 3 notifications. Show all' })
    await user.click(pile)
    const less = screen.getByRole('button', { name: 'Show less' })
    expect(document.activeElement).toBe(less)
    expect(animations).toBeGreaterThan(0)
    await user.click(less)
    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: 'Messages, 3 notifications. Show all' }),
    )
  })

  it('holds still with reduced motion and clears a pile', async () => {
    reduce = true
    const user = userEvent.setup()
    const onClear = vi.fn()
    render(<Notifications04 now={now} onClear={onClear} />)
    await user.click(screen.getByRole('button', { name: /Messages, 3 notifications/ }))
    expect(animations).toBe(0)
    await user.click(screen.getByRole('button', { name: 'Clear Wallet notifications' }))
    expect(onClear).toHaveBeenCalledWith(['l5', 'l6'])
    expect(screen.queryByRole('heading', { name: /Wallet/ })).toBeNull()
  })
})

describe('Notifications05', () => {
  it('streams alerts, pins urgent ones and lets calm ones expire', () => {
    vi.useFakeTimers()
    render(<Notifications05 interval={1000} />)
    const region = screen.getByRole('region', { name: 'Alerts' })
    act(() => vi.advanceTimersByTime(1000))
    expect(within(region).getByText('Deploy finished')).toBeTruthy()
    act(() => vi.advanceTimersByTime(3000))
    // The fourth alert is urgent and sits on top.
    expect(within(region).getByRole('alert').textContent).toMatch(/Error rate/)
    act(() => vi.advanceTimersByTime(2500))
    // The low one from second 2 hid after 4 seconds; the urgent one stays.
    expect(within(region).queryByText('Backup completed')).toBeNull()
    expect(within(region).getByRole('alert')).toBeTruthy()
  })

  it('sends by hand, pauses timers while held and reports actions', async () => {
    const onAction = vi.fn()
    render(<Notifications05 interval={0} onAction={onAction} />)
    expect(screen.queryByRole('button', { name: 'Pause feed' })).toBeNull()
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Send normal' }))
    const region = screen.getByRole('region', { name: 'Alerts' })
    await user.click(within(region).getByRole('button', { name: 'View' }))
    expect(onAction).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Deploy finished' }),
      'action',
    )
    expect(within(region).queryByText('Deploy finished')).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Send urgent' }))
    await user.click(within(region).getByRole('button', { name: 'Dismiss' }))
    expect(onAction).toHaveBeenLastCalledWith(
      expect.objectContaining({ priority: 'urgent' }),
      'dismiss',
    )
  })
})
