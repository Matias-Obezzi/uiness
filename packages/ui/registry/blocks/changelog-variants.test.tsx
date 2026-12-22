import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { Changelog02 } from './changelog-02'
import { Changelog03 } from './changelog-03'
import { Changelog04 } from './changelog-04'
import { Changelog05 } from './changelog-05'

let reduce = false
let pops = 0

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
})

beforeEach(() => {
  reduce = false
  pops = 0
  Element.prototype.animate = () => {
    pops++
    return { cancel() {}, finish() {} } as unknown as Animation
  }
})

describe('Changelog02', () => {
  it('lists releases on the beam with their media and links', () => {
    const { container } = render(<Changelog02 locale="en-US" />)
    expect(container.querySelector('[data-slot=tracing-beam]')).toBeTruthy()
    const articles = screen.getAllByRole('article')
    expect(articles).toHaveLength(4)
    expect(within(articles[0] as HTMLElement).getByText('Latest')).toBeTruthy()
    expect(container.querySelector('video')?.getAttribute('aria-label')).toBe(
      'A tour of the new editor',
    )
    expect(screen.getByRole('img', { name: /share dialog/ })).toBeTruthy()
    expect(screen.getByRole('link', { name: /Read the release notes\s*v2\.8\.0/ })).toBeTruthy()
    expect(screen.getByText('Oct 14, 2026')).toBeTruthy()
  })
})

describe('Changelog03', () => {
  const items = [
    { id: 'a', date: '2026-12-18', tag: 'New', title: 'Alpha', reactions: { '🎉': 2 } },
    { id: 'b', date: '2026-12-01', tag: 'Fixed', title: 'Beta', href: '/b' },
  ]

  it('counts unread items, keeps their dots while open and marks them seen', async () => {
    const user = userEvent.setup()
    const onSeen = vi.fn()
    render(<Changelog03 items={items} lastSeen="2026-12-10" onSeen={onSeen} />)
    const trigger = screen.getByRole('button', { name: /What’s new, 1 unread update/ })
    await user.click(trigger)
    expect(onSeen).toHaveBeenCalledWith('2026-12-18')
    const panel = screen.getByRole('dialog', { name: 'What’s new' })
    expect(within(panel).getAllByText('Unread')).toHaveLength(1)
    expect(
      within(panel)
        .getByRole('link', { name: /Learn more: Beta/ })
        .getAttribute('href'),
    ).toBe('/b')
    // The trigger's count is gone once seen.
    expect(trigger.textContent).not.toMatch(/unread/)
  })

  it('toggles a reaction with a pop, and without one under reduced motion', async () => {
    const user = userEvent.setup()
    const onReact = vi.fn()
    render(<Changelog03 items={items} onReact={onReact} />)
    await user.click(screen.getByRole('button', { name: /What’s new/ }))
    const party = screen.getByRole('button', { name: 'React with 🎉, 2' })
    await user.click(party)
    expect(party.getAttribute('aria-pressed')).toBe('true')
    expect(party.getAttribute('aria-label')).toBe('React with 🎉, 3')
    expect(onReact).toHaveBeenLastCalledWith('a', '🎉', true)
    expect(pops).toBe(1)
    await user.click(party)
    expect(onReact).toHaveBeenLastCalledWith('a', '🎉', false)
  })

  it('reacts without the pop under reduced motion', async () => {
    reduce = true
    const user = userEvent.setup()
    render(<Changelog03 items={items} />)
    await user.click(screen.getByRole('button', { name: /What’s new/ }))
    await user.click(screen.getByRole('button', { name: 'React with 🎉, 2' }))
    expect(pops).toBe(0)
  })
})

describe('Changelog04', () => {
  it('reads each bump from the release after it and filters by it', async () => {
    const user = userEvent.setup()
    render(<Changelog04 stats={null} locale="en-US" />)
    const titles = () => screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)
    expect(titles()).toHaveLength(5)
    await user.click(screen.getByRole('radio', { name: 'Patch' }))
    expect(titles()).toEqual(['v3.8.2: Polish', 'v3.7.1: Fixes'])
    await user.click(screen.getByRole('radio', { name: 'Major' }))
    expect(titles()).toEqual(['v4.0.0: Workspaces, rebuilt'])
  })

  it('shows the stats and an empty message', async () => {
    const user = userEvent.setup()
    render(<Changelog04 releases={[{ version: '1.0.0', date: '2026-01-01', title: 'One' }]} />)
    expect(screen.getByText('releases this year')).toBeTruthy()
    await user.click(screen.getByRole('radio', { name: 'Minor' }))
    expect(screen.getByText('No releases of this kind yet.')).toBeTruthy()
  })
})

describe('Changelog05', () => {
  it('hides a kind of change when its filter is turned off', async () => {
    const user = userEvent.setup()
    render(<Changelog05 />)
    const log = screen.getByRole('region', { name: 'Changelog' })
    expect(within(log).getByText('Node 18 support')).toBeTruthy()
    const removed = screen.getByRole('button', { name: /removed/ })
    await user.click(removed)
    expect(removed.getAttribute('aria-pressed')).toBe('false')
    expect(within(log).queryByText('Node 18 support')).toBeNull()
    await user.click(screen.getByRole('button', { name: /fixed/ }))
    // 1.9.4 only had a fix, so it is left with the empty line.
    expect(within(log).getByText('nothing matching')).toBeTruthy()
  })

  it('jumps the log to a version and focuses its heading', async () => {
    const user = userEvent.setup()
    render(<Changelog05 />)
    const log = screen.getByRole('region', { name: 'Changelog' })
    log.scrollTo = vi.fn()
    const nav = screen.getByRole('navigation', { name: 'Versions' })
    const link = within(nav).getByRole('link', { name: /v2\.2\.0/ })
    await user.click(link)
    expect(log.scrollTo).toHaveBeenCalled()
    expect(document.activeElement?.textContent).toMatch(/\[2\.2\.0\]/)
    expect(link.getAttribute('aria-current')).toBe('location')
  })

  it('copies what is shown as Keep a Changelog Markdown', async () => {
    const user = userEvent.setup()
    render(
      <Changelog05
        releases={[
          {
            version: '1.0.0',
            date: '2026-01-02',
            changes: [
              { type: 'added', text: 'A' },
              { type: 'fixed', text: 'B' },
            ],
          },
        ]}
      />,
    )
    await user.click(screen.getByRole('button', { name: /fixed/ }))
    await user.click(screen.getByRole('button', { name: 'Copy as Markdown' }))
    expect(await navigator.clipboard.readText()).toBe('## [1.0.0] - 2026-01-02\n\n### Added\n\n- A')
  })
})
