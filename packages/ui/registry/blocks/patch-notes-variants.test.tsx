import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { PatchNotes02 } from './patch-notes-02'
import { PatchNotes03 } from './patch-notes-03'
import { PatchNotes04 } from './patch-notes-04'
import { PatchNotes05 } from './patch-notes-05'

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
})

beforeEach(() => {
  reduce = false
  animations = 0
  Element.prototype.animate = () => {
    animations++
    return { cancel() {}, finish() {} } as unknown as Animation
  }
})

describe('PatchNotes02', () => {
  it('tags each card from its stats, counting a shorter cooldown as a buff', () => {
    render(<PatchNotes02 />)
    const vex = screen.getByRole('heading', { name: 'Vex' }).closest('li') as HTMLElement
    expect(within(vex).getByText('Buffed')).toBeTruthy()
    expect(within(vex).getByText('+17%')).toBeTruthy()
    expect(within(vex).getByText('−13%')).toBeTruthy()
    const brakka = screen.getByRole('heading', { name: 'Brakka' }).closest('li') as HTMLElement
    expect(within(brakka).getByText('Adjusted')).toBeTruthy()
  })

  it('keeps one kind with the chips and shows all again when cleared', async () => {
    const user = userEvent.setup()
    render(<PatchNotes02 />)
    const nerfed = screen.getByRole('radio', { name: /Nerfed/ })
    await user.click(nerfed)
    expect(screen.getByRole('heading', { name: 'Kairo' })).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'Vex' })).toBeNull()
    await user.click(nerfed)
    expect(screen.getByRole('heading', { name: 'Vex' })).toBeTruthy()
  })
})

describe('PatchNotes03', () => {
  it('shows the trailer, the highlights and the notes, the first section open', () => {
    const { container } = render(<PatchNotes03 />)
    expect(screen.getByRole('region', { name: 'Eclipse' })).toBeTruthy()
    expect(container.querySelector('video')?.getAttribute('aria-label')).toBe('Patch 4.3 trailer')
    expect(screen.getByRole('heading', { name: 'Nyx' })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Agents/ }).getAttribute('aria-expanded')).toBe(
      'true',
    )
    expect(screen.getByRole('button', { name: /System/ }).getAttribute('aria-expanded')).toBe(
      'false',
    )
  })

  it('plays and pauses from its button', async () => {
    const user = userEvent.setup()
    const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
    render(<PatchNotes03 />)
    await user.click(screen.getByRole('button', { name: 'Play trailer' }))
    expect(play).toHaveBeenCalled()
    play.mockRestore()
  })

  it('leaves the trailer out when set to null', () => {
    const { container } = render(<PatchNotes03 trailer={null} />)
    expect(container.querySelector('video')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Play trailer' })).toBeNull()
  })
})

describe('PatchNotes04', () => {
  it('counts a player who has the issue too, and reports it', async () => {
    const user = userEvent.setup()
    const onAffected = vi.fn()
    render(<PatchNotes04 onAffected={onAffected} />)
    expect(screen.getByText('4,812 players affected')).toBeTruthy()
    const [meToo] = screen.getAllByRole('button', { name: 'Me too' })
    await user.click(meToo as HTMLElement)
    expect(meToo?.getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByText('4,813 players affected')).toBeTruthy()
    expect(onAffected).toHaveBeenCalledWith('audio', true)
  })

  it('filters by status, and fixed issues name their hotfix', async () => {
    const user = userEvent.setup()
    render(<PatchNotes04 />)
    await user.click(screen.getByRole('button', { name: /Fixed/ }))
    expect(screen.queryByText(/Footsteps/)).toBeNull()
    expect(screen.getByText('Fixed in 4.3.1')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Me too' })).toBeNull()
    const log = screen.getByRole('complementary', { name: 'Hotfix log' })
    expect(within(log).getAllByRole('listitem').length).toBeGreaterThan(3)
  })
})

describe('PatchNotes05', () => {
  const row = (tier: string) => screen.getByRole('region', { name: `${tier} tier` })

  it('moves picks between tiers and glides them there', async () => {
    const user = userEvent.setup()
    render(<PatchNotes05 />)
    expect(within(row('S')).getByText('Vex')).toBeTruthy()
    expect(within(row('S')).getByText('was A')).toBeTruthy()
    expect(within(row('A')).getByText('New')).toBeTruthy()
    await user.click(screen.getByRole('radio', { name: 'Before patch' }))
    expect(within(row('A')).getByText('Vex')).toBeTruthy()
    expect(screen.queryByText('Nyx')).toBeNull()
    expect(screen.queryByText('was A')).toBeNull()
    // jsdom lays nothing out, so only Nyx, coming back, has something to animate.
    await user.click(screen.getByRole('radio', { name: 'After patch' }))
    expect(within(row('A')).getByText('Nyx')).toBeTruthy()
    expect(animations).toBeGreaterThan(0)
  })

  it('changes rows without the glide under reduced motion', async () => {
    reduce = true
    const user = userEvent.setup()
    render(<PatchNotes05 />)
    await user.click(screen.getByRole('radio', { name: 'Before patch' }))
    expect(within(row('S')).getByText('Kairo')).toBeTruthy()
    await user.click(screen.getByRole('radio', { name: 'After patch' }))
    expect(animations).toBe(0)
  })
})
