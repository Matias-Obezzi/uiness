import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { Leaderboard02 } from './leaderboard-02'
import { Leaderboard03 } from './leaderboard-03'
import { Leaderboard04 } from './leaderboard-04'
import { Leaderboard05 } from './leaderboard-05'

const confetti = vi.hoisted(() => vi.fn())
vi.mock('@/components/ui/confetti', () => ({ confetti }))

let reduced = false
beforeAll(() => {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: reduced && query.includes('reduce'),
    media: query,
    onchange: null,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent: () => false,
  }))
})

afterEach(() => {
  reduced = false
  confetti.mockClear()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

/** What screen readers get from an odometer: the formatted value, once. */
const scores = (root: ParentNode) =>
  [...root.querySelectorAll('[data-slot="odometer"] > .sr-only')].map((n) => n.textContent)

describe('Leaderboard02', () => {
  it('reads the podium in rank order, then lists the rest from fourth with the gap', () => {
    render(<Leaderboard02 you="hexa" />)
    const [podium, rest] = screen.getAllByRole('list') as HTMLElement[]
    expect(
      within(podium as HTMLElement)
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual([
      expect.stringContaining('Kairo'),
      expect.stringContaining('Vex'),
      expect.stringContaining('NovaByte'),
    ])
    expect(within(podium as HTMLElement).getByText('Rank 1')).toBeTruthy()
    expect(rest?.getAttribute('start')).toBe('4')
    const mine = within(rest as HTMLElement)
      .getAllByRole('listitem')
      .find((li) => li.getAttribute('aria-current'))
    expect(mine?.textContent).toContain('Hexa')
    expect(mine?.textContent).toContain('Behind by −140')
  })

  it('celebrates the winner on arrival and again on replay', () => {
    render(<Leaderboard02 />)
    expect(confetti).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByRole('button', { name: 'Replay the ceremony' }))
    expect(confetti).toHaveBeenCalledTimes(2)
  })

  it('stands still with reduced motion', () => {
    reduced = true
    render(<Leaderboard02 />)
    expect(confetti).not.toHaveBeenCalled()
    expect(screen.queryByRole('button', { name: 'Replay the ceremony' })).toBeNull()
  })
})

describe('Leaderboard03', () => {
  const players = [
    { id: 'a', name: 'Alpha', score: 300 },
    { id: 'b', name: 'Bravo', score: 200 },
    { id: 'c', name: 'Charlie', score: 100 },
  ]

  it('sorts, then reorders as trailing players score, and announces a new leader', () => {
    vi.useFakeTimers()
    // The pick lands on the last row, the amount is the largest step.
    vi.spyOn(Math, 'random').mockReturnValue(0.99)
    const { container } = render(<Leaderboard03 players={[...players].reverse()} interval={1000} />)
    expect(scores(container)).toEqual(['300', '200', '100'])
    act(() => vi.advanceTimersByTime(1000))
    expect(scores(container)).toEqual(['300', '240', '200'])
    act(() => vi.advanceTimersByTime(1000))
    act(() => vi.advanceTimersByTime(1000))
    const rows = screen.getAllByRole('listitem')
    expect(rows[0]?.textContent).toContain('Charlie')
    expect(within(rows[0] as HTMLElement).getByText('Up 2')).toBeTruthy()
    expect(screen.getByText('Charlie takes the lead')).toBeTruthy()
  })

  it('stops while paused, and starts paused with reduced motion', () => {
    vi.useFakeTimers()
    reduced = true
    const { container } = render(<Leaderboard03 players={players} interval={1000} />)
    act(() => vi.advanceTimersByTime(5000))
    expect(scores(container)).toEqual(['300', '200', '100'])
    fireEvent.click(screen.getByRole('button', { name: 'Resume live updates' }))
    act(() => vi.advanceTimersByTime(1000))
    expect(scores(container)).not.toEqual(['300', '200', '100'])
    fireEvent.click(screen.getByRole('button', { name: 'Pause live updates' }))
    const frozen = scores(container)
    act(() => vi.advanceTimersByTime(5000))
    expect(scores(container)).toEqual(frozen)
  })

  it('follows standings passed from a real feed', () => {
    const { container, rerender } = render(<Leaderboard03 players={players} simulate={false} />)
    expect(screen.queryByRole('button')).toBeNull()
    rerender(
      <Leaderboard03
        players={[...players.slice(0, 2), { id: 'c', name: 'Charlie', score: 250 }]}
        simulate={false}
      />,
    )
    expect(scores(container)).toEqual(['300', '250', '200'])
    expect(screen.getByText('Up 1')).toBeTruthy()
  })
})

describe('Leaderboard04', () => {
  it('places the rating in its tier and division with the next promotion', () => {
    render(<Leaderboard04 rating={2347} />)
    expect(screen.getByText('Diamond II')).toBeTruthy()
    const bar = screen.getByRole('progressbar', { name: 'Promotion to Diamond I' })
    expect(bar.getAttribute('aria-valuenow')).toBe('10')
    expect(screen.getByText('120 SR to go')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Diamond' }).getAttribute('aria-current')).toBe(
      'true',
    )
  })

  it('shows a tier when it is picked', () => {
    render(<Leaderboard04 />)
    const master = screen.getByRole('button', { name: 'Master' })
    fireEvent.click(master)
    expect(master.getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByText('2,600–2,999')).toBeTruthy()
    expect(screen.getByText('Master title')).toBeTruthy()
  })

  it('says so at the top tier', () => {
    render(<Leaderboard04 rating={3200} />)
    expect(screen.getByText('Highest tier reached')).toBeTruthy()
    expect(screen.queryByRole('progressbar')).toBeNull()
  })
})

describe('Leaderboard05', () => {
  it('crowns the final winner and follows their run by default', () => {
    render(<Leaderboard05 />)
    expect(screen.getByText("NovaByte's run")).toBeTruthy()
    expect(screen.getByText(/beat Vex/)).toBeTruthy()
    const final = screen.getByRole('group', { name: 'Grand final 1' })
    expect(final.hasAttribute('data-lit')).toBe(true)
    expect(within(final).getByRole('button', { name: /NovaByte.*winner/ })).toBeTruthy()
  })

  it('lights up the matches of the picked player', () => {
    render(<Leaderboard05 />)
    fireEvent.click(screen.getAllByRole('button', { name: /^4\s*Hexa/ })[0] as HTMLElement)
    expect(screen.getByText("Hexa's run")).toBeTruthy()
    expect(screen.getByText(/lost to Mira\.exe/)).toBeTruthy()
    expect(screen.getByRole('group', { name: 'Quarterfinals 2' }).hasAttribute('data-lit')).toBe(
      true,
    )
    expect(screen.getByRole('group', { name: 'Grand final 1' }).hasAttribute('data-lit')).toBe(
      false,
    )
  })
})
