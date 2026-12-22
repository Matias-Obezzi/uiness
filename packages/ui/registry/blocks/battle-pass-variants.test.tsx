import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { BattlePass02 } from './battle-pass-02'
import { BattlePass03 } from './battle-pass-03'
import { BattlePass04 } from './battle-pass-04'
import { BattlePass05 } from './battle-pass-05'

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
  vi.restoreAllMocks()
})

describe('BattlePass02', () => {
  const stops = [1, 2, 3, 4, 5].map((level) => ({
    level,
    name: `Reward ${level}`,
    rarity: 'rare' as const,
  }))

  it('marks each stop claimed, ready, next or locked, and claims what is ready', async () => {
    const onClaim = vi.fn()
    render(<BattlePass02 stops={stops} tier={3} xp={500} claimed={[1]} onClaim={onClaim} />)
    expect(screen.getByRole('button', { name: /Tier 1: .*Claimed/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Tier 4: .*Next up/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Tier 5: .*Locked/ })).toBeTruthy()
    // The first reward left to claim is picked to start.
    const two = screen.getByRole('button', { name: /Tier 2: .*Ready to claim/ })
    expect(two.getAttribute('aria-pressed')).toBe('true')

    await userEvent.click(screen.getByRole('button', { name: 'Claim Reward 2' }))
    expect(onClaim).toHaveBeenCalledWith(stops[1])
    expect(two.getAttribute('aria-label')).toMatch(/Claimed/)
    expect(document.activeElement).toBe(two)
  })

  it('walks the path with the arrow keys and tells what is left to earn', async () => {
    render(<BattlePass02 stops={stops} tier={3} xp={500} xpPerTier={2000} claimed={[1, 2, 3]} />)
    const four = screen.getByRole('button', { name: /Tier 4/ })
    expect(four.getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByText('1,500')).toBeTruthy()
    four.focus()
    await userEvent.keyboard('{ArrowUp}')
    const five = screen.getByRole('button', { name: /Tier 5/ })
    expect(document.activeElement).toBe(five)
    expect(five.getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByText('Reach this tier to unlock it')).toBeTruthy()
    await userEvent.keyboard('{Home}')
    expect(document.activeElement).toBe(screen.getByRole('button', { name: /Tier 1/ }))
  })
})

describe('BattlePass03', () => {
  it('compares the tracks in a table and buys the chosen offer', async () => {
    const onBuy = vi.fn()
    render(<BattlePass03 onBuy={onBuy} />)
    expect(screen.getByRole('region', { name: 'Go premium' })).toBeTruthy()
    const row = screen.getByRole('row', { name: /Exclusive outfits/ })
    expect(row.textContent).toContain('Not included')
    expect(row.textContent).toContain('8')
    expect(screen.getByRole('button', { name: /Buy for 950/ })).toBeTruthy()

    await userEvent.click(screen.getByRole('radio', { name: 'Pass + 25 tiers' }))
    await userEvent.click(screen.getByRole('button', { name: /Buy for 2,800/ }))
    expect(onBuy).toHaveBeenCalledWith(expect.objectContaining({ id: 'bundle' }))
  })
})

describe('BattlePass04', () => {
  const sets = [
    {
      id: 'daily',
      label: 'Daily',
      resetsAt: 0,
      challenges: [
        { id: 'a', title: 'Win 3 matches', progress: 3, goal: 3, xp: 1500 },
        { id: 'b', title: 'Drift', progress: 1, goal: 4, xp: 300 },
      ],
    },
    {
      id: 'weekly',
      label: 'Weekly',
      challenges: [{ id: 'c', title: 'Win 15', progress: 15, goal: 15, xp: 100 }],
    },
  ]

  it('pours a claim into the tier bar and tiers up past the top', async () => {
    const onClaim = vi.fn()
    render(<BattlePass04 sets={sets} tier={4} xp={1000} xpPerTier={2000} onClaim={onClaim} />)
    expect(screen.getByRole('progressbar', { name: 'Drift' }).getAttribute('aria-valuenow')).toBe(
      '1',
    )
    expect(screen.queryByRole('button', { name: /Drift/ })).toBeNull()

    const claim = screen.getByRole('button', { name: 'Claim Win 3 matches' })
    await userEvent.click(claim)
    expect(onClaim).toHaveBeenCalledWith(sets[0]?.challenges[0])
    const bar = screen.getByRole('progressbar', { name: 'Experience to the next tier' })
    expect(bar.getAttribute('aria-valuenow')).toBe('500')
    expect(screen.getByRole('status').textContent).toBe('+1500 XP added. Tier up! Now tier 5')
    // The same button stays, focused, and claims nothing more.
    expect(claim.getAttribute('aria-label')).toBe('Claimed Win 3 matches')
    expect(document.activeElement).toBe(claim)
    await userEvent.click(claim)
    expect(onClaim).toHaveBeenCalledTimes(1)
  })

  it('counts each set down to its reset', async () => {
    vi.useFakeTimers()
    const now = new Date('2026-10-08T12:00:00Z').getTime()
    vi.setSystemTime(now)
    render(<BattlePass04 sets={[{ ...sets[0], resetsAt: now + 3723000 } as (typeof sets)[0]]} />)
    expect(screen.getByRole('timer').textContent).toBe('01:02:03')
    act(() => vi.advanceTimersByTime(3000))
    expect(screen.getByRole('timer').textContent).toBe('01:02:00')
  })
})

describe('BattlePass05', () => {
  const rewards = [
    { name: 'Track', rarity: 'common' as const },
    { name: 'Car', rarity: 'legendary' as const },
  ]

  it('opens rewards one by one into the collection, on one button', async () => {
    const onReveal = vi.fn()
    render(<BattlePass05 rewards={rewards} onReveal={onReveal} />)
    expect(screen.getByText('0/2 opened')).toBeTruthy()
    const button = screen.getByRole('button', { name: 'Open' })
    await userEvent.click(button)
    expect(onReveal).toHaveBeenCalledWith(rewards[0], 0)
    expect(screen.getByRole('status').textContent).toBe('You got: Track, Common')
    expect(screen.getByRole('heading', { name: 'Collected' })).toBeTruthy()
    expect(button.textContent).toBe('Next reward')

    await userEvent.click(button)
    expect(button.textContent).toBe('Open')
    await userEvent.click(button)
    expect(screen.getByText('2/2 opened')).toBeTruthy()
    expect(button.textContent).toBe('All rewards opened')
    expect(button.getAttribute('aria-disabled')).toBe('true')
  })

  it('shakes before it opens, but not with reduced motion', async () => {
    let finish = () => {}
    const animate = vi.fn(() => {
      const animation = { onfinish: null as null | (() => void) }
      finish = () => animation.onfinish?.()
      return animation
    })
    Element.prototype.animate = animate as unknown as typeof Element.prototype.animate
    const { unmount } = render(<BattlePass05 rewards={rewards} />)
    await userEvent.click(screen.getByRole('button', { name: 'Open' }))
    expect(animate).toHaveBeenCalledTimes(1)
    expect(screen.getByText('0/2 opened')).toBeTruthy()
    act(() => finish())
    expect(screen.getByText('1/2 opened')).toBeTruthy()
    unmount()

    reduced = true
    animate.mockClear()
    render(<BattlePass05 rewards={rewards} />)
    await userEvent.click(screen.getByRole('button', { name: 'Open' }))
    expect(animate).not.toHaveBeenCalled()
    expect(screen.getByText('1/2 opened')).toBeTruthy()
    // @ts-expect-error jsdom has no animate; put it back the way it was
    delete Element.prototype.animate
  })
})
