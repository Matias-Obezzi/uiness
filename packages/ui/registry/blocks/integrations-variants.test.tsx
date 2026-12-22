import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { Integrations02 } from './integrations-02'
import { Integrations03 } from './integrations-03'
import { Integrations04 } from './integrations-04'
import { Integrations05 } from './integrations-05'

let reduced = false

beforeAll(() => {
  window.matchMedia = ((query: string) => ({
    matches: reduced && query.includes('reduce'),
    media: query,
    onchange: null,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent: () => false,
  })) as typeof window.matchMedia
})

afterEach(() => {
  reduced = false
  vi.useRealTimers()
})

describe('Integrations02', () => {
  const apps = [
    { name: 'Relay', category: 'Chat', description: 'Post updates.', installed: true },
    {
      name: 'Forge',
      category: 'Code',
      description: 'Link commits.',
      publisher: 'Forge Inc.',
      permissions: ['Read repositories'],
    },
    { name: 'Pigeon', category: 'Chat', description: 'Reply from email.' },
  ]

  it('filters by category, by installed and by search', async () => {
    const user = userEvent.setup()
    render(<Integrations02 apps={apps} />)
    const nav = screen.getByRole('navigation', { name: 'Categories' })
    const names = () =>
      screen.getAllByRole('button', { name: /details$/ }).map((button) => button.textContent)
    expect(names()).toEqual(['Relay', 'Forge', 'Pigeon'])

    await user.click(within(nav).getByRole('button', { name: /^Chat/ }))
    expect(names()).toEqual(['Relay', 'Pigeon'])

    await user.click(within(nav).getByRole('button', { name: /^Installed/ }))
    expect(names()).toEqual(['Relay'])

    await user.click(within(nav).getByRole('button', { name: /^All apps/ }))
    await user.type(screen.getByRole('searchbox', { name: 'Search apps…' }), 'commits')
    expect(names()).toEqual(['Forge'])
    expect(screen.getByText('1 app')).toBeTruthy()
  })

  it('installs from the switch and from the details, with the permissions shown', async () => {
    const user = userEvent.setup()
    const onInstalledChange = vi.fn()
    render(<Integrations02 apps={apps} onInstalledChange={onInstalledChange} />)
    const forge = screen.getByRole('switch', { name: 'Forge' })
    expect(forge.getAttribute('aria-checked')).toBe('false')
    await user.click(forge)
    expect(forge.getAttribute('aria-checked')).toBe('true')
    expect(onInstalledChange).toHaveBeenLastCalledWith('Forge', true)

    await user.click(screen.getByRole('button', { name: 'Forge details' }))
    const dialog = screen.getByRole('dialog', { name: 'Forge' })
    expect(dialog.textContent).toContain('Read repositories')
    expect(dialog.textContent).toContain('By Forge Inc.')
    await user.click(within(dialog).getByRole('button', { name: 'Uninstall' }))
    expect(onInstalledChange).toHaveBeenLastCalledWith('Forge', false)
    expect(within(dialog).getByRole('button', { name: 'Install' })).toBeTruthy()
  })
})

describe('Integrations03', () => {
  it('lists sources and destinations as links described by what flows', () => {
    render(<Integrations03 />)
    const sources = screen.getByRole('list', { name: 'Sources' })
    const destinations = screen.getByRole('list', { name: 'Destinations' })
    expect(within(sources).getAllByRole('link')).toHaveLength(4)
    const relay = within(destinations).getByRole('link', { name: 'Relay' })
    expect(relay.getAttribute('aria-describedby')).toBeTruthy()
    expect(screen.getByRole('img', { name: 'Lumen' })).toBeTruthy()
  })

  it('lights the logo under the pointer and tours the logos while nobody points', () => {
    vi.useFakeTimers()
    const { container } = render(<Integrations03 />)
    const lit = () => container.querySelector('[data-active]')?.getAttribute('aria-label')
    expect(lit()).toBe('Forge')
    act(() => vi.advanceTimersByTime(2600))
    expect(lit()).toBe('Northstar')
    fireEvent.pointerEnter(screen.getByRole('link', { name: 'Quill' }))
    expect(lit()).toBe('Quill')
    act(() => vi.advanceTimersByTime(6000))
    expect(lit()).toBe('Quill')
    expect(container.querySelectorAll('[data-slot=animated-beam]')).toHaveLength(1)
  })

  it('stays on one logo with reduced motion', () => {
    reduced = true
    vi.useFakeTimers()
    const { container } = render(<Integrations03 />)
    act(() => vi.advanceTimersByTime(8000))
    expect(container.querySelector('[data-active]')?.getAttribute('aria-label')).toBe('Forge')
  })
})

describe('Integrations04', () => {
  it('walks from picking an app through authorizing to a finished sync', () => {
    vi.useFakeTimers()
    render(<Integrations04 />)
    fireEvent.click(screen.getByRole('button', { name: 'Connect Tally' }))
    const heading = screen.getByRole('heading', { name: 'Lumen wants to connect to Tally' })
    expect(document.activeElement).toBe(heading)
    expect(screen.getByText('Read project activity')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Authorize' }))
    expect(screen.getByRole('progressbar', { name: 'First sync' })).toBeTruthy()
    expect(screen.getByText('0 of 860 records')).toBeTruthy()
    act(() => vi.advanceTimersByTime(3000))

    const done = screen.getByRole('heading', { name: 'Tally is connected' })
    expect(document.activeElement).toBe(done)
    fireEvent.click(screen.getByRole('button', { name: 'Connect another' }))
    expect(screen.getByRole('heading', { name: 'Which tool do you want to connect?' })).toBeTruthy()
  })

  it('goes back from the authorize step', async () => {
    const user = userEvent.setup()
    render(<Integrations04 />)
    await user.click(screen.getByRole('button', { name: 'Connect Relay' }))
    await user.click(screen.getByRole('button', { name: 'Back' }))
    expect(screen.getByRole('button', { name: 'Connect Relay' })).toBeTruthy()
  })
})

describe('Integrations05', () => {
  it('switches the code by tab and logs every delivery with its status', async () => {
    reduced = true
    const user = userEvent.setup()
    render(<Integrations05 />)
    expect(screen.getByRole('link', { name: 'Read the docs' })).toBeTruthy()
    const tabs = screen.getByRole('tablist', { name: 'Code samples' })
    expect(screen.getByText(/curl https/)).toBeTruthy()
    await user.click(within(tabs).getByRole('tab', { name: 'Python' }))
    expect(screen.getByText('subscribe.py')).toBeTruthy()

    // With reduced motion the whole log is there at once, newest first, the last five.
    const log = screen.getByRole('list', { name: 'Webhook deliveries' })
    const rows = within(log).getAllByRole('listitem')
    expect(rows).toHaveLength(5)
    expect(rows.some((row) => row.textContent?.includes('503'))).toBe(true)
  })
})
