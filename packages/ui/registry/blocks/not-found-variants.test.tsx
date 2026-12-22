import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { NotFound02 } from './not-found-02'
import { NotFound03 } from './not-found-03'
import { NotFound04 } from './not-found-04'
import { NotFound05 } from './not-found-05'

beforeAll(() => {
  window.matchMedia ??= ((query: string) => ({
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
})

afterEach(() => {
  vi.useRealTimers()
})

describe('NotFound02', () => {
  it('says the code once, searches and offers both ways back', async () => {
    const user = userEvent.setup()
    const onSearch = vi.fn()
    render(<NotFound02 onSearch={onSearch} />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('404. You drove off the map')
    await user.type(screen.getByRole('searchbox', { name: 'Search the site' }), ' pricing ')
    await user.click(screen.getByRole('button', { name: 'Search' }))
    expect(onSearch).toHaveBeenCalledWith('pricing')
    expect(screen.getByRole('button', { name: 'Go back' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Home' }).getAttribute('href')).toBe('/')
  })

  it('falls back to a plain GET form', () => {
    render(<NotFound02 />)
    const form = document.querySelector('search > form')
    expect(form?.getAttribute('action')).toBe('/search')
    expect(form?.getAttribute('method')).toBe('get')
  })
})

describe('NotFound03', () => {
  it('guesses the page from a typo and marks the missing letters', () => {
    render(<NotFound03 path="/pricng" />)
    const link = screen.getByRole('link', { name: /\/pricing\s*Pricing/ })
    expect(link.getAttribute('href')).toBe('/pricing')
    const marked = link.querySelector('.text-primary')
    expect(marked?.textContent).toBe('i')
  })

  it('finds a page from one word of a longer address', () => {
    render(<NotFound03 path="/docs/instalation-guide" />)
    const closest = screen.getByRole('navigation', { name: 'Closest pages' })
    expect(within(closest).getAllByRole('link')[0]?.getAttribute('href')).toBe('/docs/installation')
  })

  it('says so when nothing is close', () => {
    render(<NotFound03 path="/zzzzzzzzzz" />)
    expect(screen.getByText(/Nothing close to that address/)).toBeTruthy()
  })

  it('re-ranks as you type and searches on Enter', async () => {
    const user = userEvent.setup()
    const onSearch = vi.fn()
    render(<NotFound03 path="/pricng" onSearch={onSearch} />)
    await user.type(screen.getByRole('searchbox', { name: 'Search pages' }), 'chnglog')
    const closest = screen.getByRole('navigation', { name: 'Closest pages' })
    expect(within(closest).getAllByRole('link')[0]?.getAttribute('href')).toBe('/changelog')
    expect(screen.getByText(/pages? match/)).toBeTruthy()
    await user.keyboard('{Enter}')
    expect(onSearch).toHaveBeenCalledWith('chnglog')
  })
})

describe('NotFound04', () => {
  const setup = () => {
    const onNavigate = vi.fn()
    const onSearch = vi.fn()
    render(<NotFound04 path="/old" onNavigate={onNavigate} onSearch={onSearch} />)
    const input = screen.getByRole('textbox', { name: 'Command' })
    return { onNavigate, onSearch, input, user: userEvent.setup() }
  }

  it('starts with the failed cd and a plain link home', () => {
    setup()
    expect(screen.getByText('cd: no such page: /old')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Back to home' }).getAttribute('href')).toBe('/')
  })

  it('lists pages with ls and goes there with cd', async () => {
    const { input, user, onNavigate } = setup()
    await user.type(input, 'ls{Enter}')
    const log = screen.getByRole('log', { name: 'Terminal output' })
    expect(within(log).getByRole('link', { name: 'docs/' }).getAttribute('href')).toBe('/docs')
    await user.type(input, 'cd docs{Enter}')
    expect(onNavigate).toHaveBeenCalledWith('/docs')
    await user.type(input, 'cd ~{Enter}')
    expect(onNavigate).toHaveBeenLastCalledWith('/')
    await user.type(input, 'cd nowhere{Enter}')
    expect(within(log).getByText('cd: no such page: nowhere')).toBeTruthy()
  })

  it('searches, explains unknown commands and recalls the last one', async () => {
    const { input, user, onSearch } = setup()
    await user.type(input, 'search dark mode{Enter}')
    expect(onSearch).toHaveBeenCalledWith('dark mode')
    await user.type(input, 'rm -rf{Enter}')
    expect(screen.getByText('command not found: rm. Try help.')).toBeTruthy()
    await user.keyboard('{ArrowUp}')
    expect((input as HTMLInputElement).value).toBe('rm -rf')
    await user.keyboard('{ArrowUp}')
    expect((input as HTMLInputElement).value).toBe('search dark mode')
  })

  it('runs commands from the buttons, so nobody has to type', async () => {
    const { input, user } = setup()
    await user.click(screen.getByRole('button', { name: 'help' }))
    expect(screen.getByText('cd <page>')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'search …' }))
    expect((input as HTMLInputElement).value).toBe('search ')
    expect(document.activeElement).toBe(input)
    await user.click(screen.getByRole('button', { name: 'ls' }))
    await user.clear(input)
    await user.type(input, 'clear{Enter}')
    expect(within(screen.getByRole('log')).queryByRole('link')).toBeNull()
  })
})

describe('NotFound05', () => {
  it('counts down, then tries again on its own', async () => {
    vi.useFakeTimers()
    const onRetry = vi.fn()
    render(<NotFound05 retryIn={3} onRetry={onRetry} />)
    expect(screen.getByText('Trying again in 3s')).toBeTruthy()
    act(() => vi.advanceTimersByTime(1000))
    expect(screen.getByText('Trying again in 2s')).toBeTruthy()
    await act(async () => vi.advanceTimersByTime(2000))
    expect(onRetry).toHaveBeenCalledTimes(1)
    expect(screen.getByText('Trying again in 3s')).toBeTruthy()
  })

  it('pauses the countdown, and retries now from the button', async () => {
    vi.useFakeTimers()
    const onRetry = vi.fn()
    render(<NotFound05 retryIn={3} onRetry={onRetry} />)
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }))
    act(() => vi.advanceTimersByTime(5000))
    expect(onRetry).not.toHaveBeenCalled()
    expect(screen.getByText('Paused')).toBeTruthy()
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Try again now' })))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it('shows each service with its state in words, a search and the way home', () => {
    render(<NotFound05 retryIn={0} />)
    expect(screen.queryByRole('button', { name: 'Pause' })).toBeNull()
    const systems = screen.getByRole('list', { name: 'System status' })
    expect(within(systems).getByText('API').nextSibling?.textContent).toBe('Down')
    expect(screen.getByRole('searchbox', { name: 'Search the site' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Back to home' })).toBeTruthy()
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
      '500. Something broke on our side',
    )
  })
})
