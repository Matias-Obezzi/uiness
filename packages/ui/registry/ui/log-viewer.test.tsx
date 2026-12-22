import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LabelsProvider } from '@/lib/labels'
import { type LogLine, LogViewer } from './log-viewer'

const levels = ['debug', 'info', 'warn', 'error'] as const
const lines: LogLine[] = Array.from({ length: 5000 }, (_, i) => ({
  id: i,
  level: levels[i % 4] as LogLine['level'],
  message: i % 1000 === 7 ? `request ${i} timed out` : `request ${i} ok`,
  time: Date.UTC(2026, 0, 1, 12, 0, 0, i),
}))

describe('LogViewer', () => {
  // jsdom has no layout: give every element a 100px viewport.
  beforeEach(() => {
    vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(100)
  })
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('draws only the lines on screen, with level badges and timestamps', () => {
    render(<LogViewer lines={lines} />)
    const list = screen.getByRole('list', { name: 'Log' })
    const rows = within(list).getAllByRole('listitem')
    expect(rows.length).toBeLessThan(30)
    expect(rows[0]?.getAttribute('aria-setsize')).toBe('5000')
    expect(rows[0]?.textContent).toContain('debug')
    expect(rows[0]?.querySelector('time')?.getAttribute('dateTime')).toBe(
      '2026-01-01T12:00:00.000Z',
    )
  })

  it('filters by level and counts each one', async () => {
    render(<LogViewer lines={lines} />)
    const debug = screen.getByRole('button', { name: 'Debug 1250' })
    expect(debug.getAttribute('aria-pressed')).toBe('true')
    await userEvent.click(debug)
    expect(debug.getAttribute('aria-pressed')).toBe('false')
    const list = screen.getByRole('list', { name: 'Log' })
    expect(within(list).getAllByRole('listitem')[0]?.getAttribute('aria-setsize')).toBe('3750')
    expect(list.querySelector('[data-level="debug"]')).toBeNull()
  })

  it('searches, highlights matches and steps through them', async () => {
    render(<LogViewer lines={lines} />)
    const search = screen.getByRole('searchbox', { name: 'Search logs' })
    await userEvent.type(search, 'TIMED')
    const status = screen
      .getAllByRole('status')
      .find((el) => el.dataset.slot === 'log-viewer-matches')
    expect(status?.textContent).toBe('1 of 5')
    await userEvent.keyboard('{Enter}')
    expect(status?.textContent).toBe('2 of 5')
    await userEvent.keyboard('{Shift>}{Enter}{Enter}{/Shift}')
    expect(status?.textContent).toBe('5 of 5')
    await userEvent.click(screen.getByRole('button', { name: 'Next match' }))
    expect(status?.textContent).toBe('1 of 5')
    expect(document.querySelector('mark')?.textContent).toBe('timed')
    await userEvent.clear(search)
    await userEvent.type(search, 'nothing here')
    expect(status?.textContent).toBe('No matches')
    expect(screen.getByRole('button', { name: 'Next match' })).toHaveProperty('disabled', true)
  })

  it('pauses following when scrolled up and jumps back to the latest', () => {
    render(<LogViewer lines={lines} />)
    const scroller = document.querySelector('[data-slot="virtual-list"]') as HTMLElement
    Object.defineProperty(scroller, 'scrollHeight', { value: 140_000, configurable: true })
    expect(screen.queryByRole('button', { name: 'Jump to latest' })).toBeNull()
    scroller.scrollTop = 139_900
    fireEvent.scroll(scroller)
    scroller.scrollTop = 50_000
    fireEvent.scroll(scroller)
    const jump = screen.getByRole('button', { name: 'Jump to latest' })
    fireEvent.click(jump)
    expect(screen.queryByRole('button', { name: 'Jump to latest' })).toBeNull()
  })

  it('toggles wrapping and has a copy button per line', async () => {
    render(<LogViewer lines={lines.slice(0, 3)} />)
    const wrap = screen.getByRole('button', { name: 'Wrap lines' })
    await userEvent.click(wrap)
    expect(wrap.getAttribute('aria-pressed')).toBe('true')
    expect(screen.getAllByRole('button', { name: 'Copy line' })).toHaveLength(3)
  })

  it('says when there are no lines, and takes labels from a provider', () => {
    render(
      <LabelsProvider labels={{ 'log-viewer': { empty: 'Sin líneas' } }}>
        <LogViewer lines={[]} />
      </LabelsProvider>,
    )
    expect(screen.getByText('Sin líneas')).toBeTruthy()
  })
})
