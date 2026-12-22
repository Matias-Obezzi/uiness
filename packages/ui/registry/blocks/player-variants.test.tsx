import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { Player02 } from './player-02'
import { Player03 } from './player-03'
import { Player04 } from './player-04'
import { Player05 } from './player-05'

let reduced = false
beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver
})

beforeEach(() => {
  reduced = false
  window.matchMedia = ((query: string) => ({
    matches: query.includes('reduce') && reduced,
    media: query,
    onchange: null,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent: () => false,
  })) as typeof window.matchMedia
})

describe('Player02', () => {
  it('names both players and reads each row with who has what', () => {
    render(<Player02 />)
    expect(screen.getByRole('region', { name: 'Hexa VS Vanta' })).toBeTruthy()
    expect(screen.getByText('K/D: Hexa 1.84, Vanta 1.52')).toBeTruthy()
    expect(screen.getByText('Win rate: Hexa 57%, Vanta 61%')).toBeTruthy()
    expect(screen.getByRole('figure', { name: /Hexa, Vanta across Aim/ })).toBeTruthy()
  })

  it('lights the smaller number when lower wins', () => {
    render(
      <Player02
        attributes={[]}
        stats={[{ label: 'Deaths', a: 9, b: 4, lowerWins: true }]}
        record={{ a: 1, b: 2 }}
      />,
    )
    const [a, b] = screen.getAllByText(/^[49]$/)
    expect(a?.className).not.toContain('font-bold')
    expect(b?.className).toContain('font-bold')
    expect(screen.queryByRole('figure')).toBeNull()
  })
})

describe('Player03', () => {
  it('flips to the back and hides the face it turned away from', async () => {
    render(<Player03 />)
    const front = screen.getByText('OVR').closest('[inert]') ?? null
    expect(front).toBeNull()
    const back = screen.getByText('Signature').closest('[inert]')
    expect(back).toBeTruthy()

    await userEvent.click(screen.getByRole('button', { name: 'Show stats' }))
    expect(screen.getByText('OVR').closest('[inert]')).toBeTruthy()
    expect(screen.getByText('Signature').closest('[inert]')).toBeNull()
    expect(screen.getByRole('button', { name: 'Show card' })).toBeTruthy()
  })

  it('names the rarity and leaves out the side text when empty', () => {
    render(<Player03 title={null} description={null} facts={[]} />)
    expect(screen.getByText('Legendary')).toBeTruthy()
    expect(screen.queryByRole('heading')).toBeNull()
  })
})

describe('Player04', () => {
  it('previews what an item changes and equips it on click', async () => {
    const onEquip = vi.fn()
    render(<Player04 onEquip={onEquip} />)
    const longshot = screen.getByRole('button', { name: /Longshot/ })
    expect(longshot.getAttribute('aria-pressed')).toBe('false')
    expect(
      document.getElementById(longshot.getAttribute('aria-describedby') ?? '')?.textContent,
    ).toBe('Damage +16, Fire rate −14, Range +18, Mobility −8')

    fireEvent.focus(longshot)
    expect(screen.getByText('+16')).toBeTruthy()
    expect(screen.getByText('70')).toBeTruthy()
    fireEvent.blur(longshot)
    expect(screen.queryByText('+16')).toBeNull()

    await userEvent.click(longshot)
    expect(onEquip).toHaveBeenCalledWith('primary', 'longshot')
    expect(longshot.getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByRole('tab', { name: /Primary/ }).textContent).toContain('Longshot')
  })

  it('switches slots with the tabs', async () => {
    render(<Player04 />)
    await userEvent.click(screen.getByRole('tab', { name: /Armor/ }))
    expect(
      within(screen.getByRole('tabpanel')).getByRole('button', { name: /Phase Suit/ }),
    ).toBeTruthy()
  })
})

describe('Player05', () => {
  it('counts completion and points and shows the rarest one unlocked', () => {
    render(<Player05 />)
    expect(screen.getByRole('meter', { name: 'Completion' }).getAttribute('aria-valuenow')).toBe(
      '44',
    )
    expect(screen.getByText('185')).toBeTruthy()
    expect(screen.getByText('Rarest unlocked').parentElement?.textContent).toContain('Ghost')
  })

  it('keeps secrets until unlocked and filters by state', async () => {
    render(<Player05 />)
    expect(screen.queryByText('Moonshot')).toBeNull()
    expect(screen.getByText('Secret achievement')).toBeTruthy()
    const items = () => screen.getAllByRole('listitem')
    expect(items()).toHaveLength(9)
    await userEvent.click(screen.getByRole('radio', { name: /Unlocked/ }))
    expect(items()).toHaveLength(4)
    await userEvent.click(screen.getByRole('radio', { name: /^Locked/ }))
    expect(items()).toHaveLength(5)
    expect(screen.getByRole('progressbar', { name: 'Reaper' }).getAttribute('aria-valuenow')).toBe(
      '6820',
    )
  })

  it('shows the meter at once with reduced motion', () => {
    reduced = true
    render(
      <Player05
        achievements={[{ id: 'a', name: 'A', description: 'a', percent: 50, unlockedAt: 'x' }]}
      />,
    )
    expect(screen.getByRole('meter', { name: 'Completion' }).getAttribute('aria-valuetext')).toBe(
      '100%',
    )
  })
})
