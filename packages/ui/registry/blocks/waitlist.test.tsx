import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { Integrations01 } from './integrations-01'
import { Waitlist01 } from './waitlist-01'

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
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('Waitlist01', () => {
  it('counts down to the launch on flaps', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2027-01-01T00:00:00Z'))
    render(<Waitlist01 launchAt="2027-01-02T02:03:04Z" live={false} />)
    const timer = screen.getByRole('timer')
    expect(timer.getAttribute('aria-label')).toBe('Launches in 1d 2h 3m 4s')
    act(() => vi.advanceTimersByTime(2000))
    expect(timer.getAttribute('aria-label')).toBe('Launches in 1d 2h 3m 2s')
    // Past the launch it stops at zero instead of counting negative.
    act(() => vi.setSystemTime(new Date('2027-02-01T00:00:00Z')))
    act(() => vi.advanceTimersByTime(1000))
    expect(timer.getAttribute('aria-label')).toBe('Launches in 0d 0h 0m 0s')
  })

  it('grows the line every few seconds until turned off', () => {
    vi.useFakeTimers()
    vi.spyOn(Math, 'random').mockReturnValue(0)
    const { rerender } = render(<Waitlist01 count={1284} launchAt={null} />)
    expect(screen.getByText('1,284')).toBeTruthy()
    act(() => vi.advanceTimersByTime(2000))
    expect(screen.getByText('1,285')).toBeTruthy()
    rerender(<Waitlist01 count={1284} launchAt={null} live={false} />)
    act(() => vi.advanceTimersByTime(10_000))
    expect(screen.getByText('1,285')).toBeTruthy()
  })

  it('checks the address before sending anything', async () => {
    const user = userEvent.setup()
    const onJoin = vi.fn(() => 1)
    render(<Waitlist01 onJoin={onJoin} live={false} />)
    await user.type(screen.getByLabelText('Email address'), 'nope')
    await user.click(screen.getByRole('button', { name: /Join the waitlist/ }))
    expect(screen.getByRole('alert').textContent).toMatch(/Enter an email address/)
    expect(screen.getByLabelText('Email address').getAttribute('aria-invalid')).toBe('true')
    expect(onJoin).not.toHaveBeenCalled()
  })

  it('joins and shows the spot, the referral link and the invite progress', async () => {
    const user = userEvent.setup()
    const onJoin = vi.fn(async () => 1285)
    render(
      <Waitlist01
        onJoin={onJoin}
        live={false}
        invited={1}
        referralUrl={(position) => `https://lumen.test/r/${position}`}
      />,
    )
    await user.type(screen.getByLabelText('Email address'), ' ada@example.com ')
    await user.click(screen.getByRole('button', { name: /Join the waitlist/ }))
    expect(onJoin).toHaveBeenCalledWith('ada@example.com')
    const spot = await screen.findByText('You’re #1,285')
    expect(document.activeElement).toBe(spot)
    expect(screen.getByText(/We’ll email ada@example.com/)).toBeTruthy()
    expect((screen.getByLabelText('Your referral link') as HTMLInputElement).value).toBe(
      'https://lumen.test/r/1285',
    )
    expect(screen.getByRole('button', { name: 'Copy link' })).toBeTruthy()
    expect(screen.getByText('1 of 3 joined')).toBeTruthy()
    expect(
      screen
        .getByRole('progressbar', { name: 'Move up by inviting friends' })
        .getAttribute('aria-valuenow'),
    ).toBe('1')
    expect(screen.queryByText('people ahead of you')).toBeNull()
  })

  it('shows the error onJoin throws', async () => {
    const user = userEvent.setup()
    render(
      <Waitlist01
        live={false}
        onJoin={() => {
          throw new Error('The list is full.')
        }}
      />,
    )
    await user.type(screen.getByLabelText('Email address'), 'ada@example.com')
    await user.click(screen.getByRole('button', { name: /Join the waitlist/ }))
    expect((await screen.findByRole('alert')).textContent).toBe('The list is full.')
  })
})

describe('Integrations01', () => {
  const orbit = () => screen.getByRole('group', { name: 'Featured integrations' })
  const cards = () =>
    within(screen.getByRole('list'))
      .queryAllByRole('heading', { level: 3 })
      .map((h) => h.textContent)

  it('puts ten logos on two rings around the product and every integration in the grid', () => {
    render(<Integrations01 />)
    expect(within(orbit()).getByRole('img', { name: 'Lumen' })).toBeTruthy()
    expect(within(orbit()).getAllByRole('button')).toHaveLength(10)
    expect(cards()).toHaveLength(14)
  })

  it('stops the rings and says what a logo does while it is pointed at or focused', () => {
    render(<Integrations01 />)
    const relay = within(orbit()).getByRole('button', { name: 'Relay' })
    expect(relay.getAttribute('aria-describedby')).toBeTruthy()
    expect(document.getElementById(relay.getAttribute('aria-describedby') ?? '')?.textContent).toBe(
      'Post updates to any channel.',
    )
    fireEvent.pointerEnter(relay)
    expect(orbit().hasAttribute('data-paused')).toBe(true)
    expect(screen.getAllByText('Post updates to any channel.').length).toBe(3)
    fireEvent.pointerLeave(relay)
    expect(orbit().hasAttribute('data-paused')).toBe(false)
    act(() => relay.focus())
    expect(orbit().hasAttribute('data-paused')).toBe(true)
    act(() => relay.blur())
    expect(orbit().hasAttribute('data-paused')).toBe(false)
  })

  it('filters the grid by search and by category', async () => {
    const user = userEvent.setup()
    render(<Integrations01 />)
    await user.type(screen.getByRole('searchbox', { name: 'Search integrations…' }), 'invoice')
    expect(cards()).toEqual(['Ledgerly'])
    await user.clear(screen.getByRole('searchbox'))
    await user.click(screen.getByRole('radio', { name: 'Storage' }))
    expect(cards()).toEqual(['Vaultbox', 'Driftwood'])
    // Turning the picked chip off goes back to all of them.
    await user.click(screen.getByRole('radio', { name: 'Storage' }))
    expect(cards()).toHaveLength(14)
    await user.type(screen.getByRole('searchbox'), 'zzz')
    expect(screen.getByText('Nothing matches “zzz”.')).toBeTruthy()
    expect(screen.getByText('0 integrations')).toBeTruthy()
  })

  it('finds a logo in the grid when it is pressed', async () => {
    const user = userEvent.setup()
    render(<Integrations01 />)
    await user.click(within(orbit()).getByRole('button', { name: 'Forge' }))
    expect(cards()).toEqual(['Forge'])
    expect((screen.getByRole('searchbox') as HTMLInputElement).value).toBe('Forge')
  })
})
