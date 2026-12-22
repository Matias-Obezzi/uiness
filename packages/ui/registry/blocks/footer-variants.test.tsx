import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { Footer03 } from './footer-03'
import { Footer04, officeTime } from './footer-04'
import { Footer05 } from './footer-05'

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
})

describe('Footer03', () => {
  it('renders six columns, the status pill, the app badges and the small print', () => {
    const { container } = render(<Footer03 />)
    const footer = screen.getByRole('contentinfo')
    expect(footer.dataset.slot).toBe('block-footer-03')
    expect(footer.className).toContain('@container')
    const grid = container.querySelector('[data-slot=footer-03-columns]') as HTMLElement
    expect(
      within(grid)
        .getAllByRole('heading')
        .map((h) => h.textContent),
    ).toEqual(['Product', 'Solutions', 'Developers', 'Resources', 'Company', 'Support'])
    const status = screen.getByRole('link', { name: 'All systems normal' })
    expect(status.dataset.state).toBe('ok')
    expect(screen.getByRole('link', { name: /App Store/ })).toBeTruthy()
    expect(screen.getByRole('link', { name: /Google Play/ })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'GitHub' })).toBeTruthy()
    expect(screen.getByText(/© \d{4} Acme, Inc\./)).toBeTruthy()
    expect(container.innerHTML).not.toMatch(/\s(sm|md|lg):/)
  })

  it('folds the columns into an accordion for narrow containers, one open at a time', async () => {
    const user = userEvent.setup()
    const { container } = render(<Footer03 />)
    const accordion = container.querySelector('[data-slot=footer-03-accordion]') as HTMLElement
    // CSS shows one layout or the other.
    expect(accordion.className).toContain('@2xl:hidden')
    expect(
      (container.querySelector('[data-slot=footer-03-columns]') as HTMLElement).className,
    ).toContain('hidden')
    const product = within(accordion).getByRole('button', { name: 'Product' })
    const company = within(accordion).getByRole('button', { name: 'Company' })
    expect(product.getAttribute('aria-expanded')).toBe('false')
    await user.click(product)
    expect(product.getAttribute('aria-expanded')).toBe('true')
    await user.click(company)
    expect(company.getAttribute('aria-expanded')).toBe('true')
    expect(product.getAttribute('aria-expanded')).toBe('false')
  })

  it('colors the status by state, stops the pulse when not ok, and hides parts', () => {
    const { rerender } = render(
      <Footer03
        status={{ label: 'Partial outage', href: '/status', state: 'down' }}
        apps={[]}
        socials={[]}
      />,
    )
    const status = screen.getByRole('link', { name: 'Partial outage' })
    expect(status.dataset.state).toBe('down')
    expect(status.querySelector('.bg-red-500')).toBeTruthy()
    expect(status.querySelector('.animate-ping')).toBeNull()
    expect(screen.queryByRole('link', { name: /App Store/ })).toBeNull()
    rerender(<Footer03 status={null} />)
    expect(document.querySelector('[data-slot=footer-03-status]')).toBeNull()
  })
})

describe('Footer04', () => {
  it('works out the local time and opening hours of an office', () => {
    // A Wednesday, 12:30 UTC.
    const date = new Date('2026-12-16T12:30:00Z')
    expect(officeTime(date, 'Europe/Lisbon', [9, 18]).open).toBe(true)
    expect(officeTime(date, 'Asia/Singapore', [9, 18]).open).toBe(false) // 20:30
    expect(officeTime(date, 'America/New_York', [9, 18]).open).toBe(false) // 07:30
    // Saturday at noon in Lisbon.
    expect(officeTime(new Date('2026-12-19T12:00:00Z'), 'Europe/Lisbon', [9, 18]).open).toBe(false)
    expect(officeTime(date, 'UTC', [9, 18]).time).toMatch(/12.?30/)
  })

  it('is dark, maps the offices and shows a ticking clock for each', () => {
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] })
    vi.setSystemTime(new Date('2026-12-16T12:30:10Z'))
    const { container } = render(<Footer04 />)
    const footer = screen.getByRole('contentinfo')
    expect(footer.dataset.slot).toBe('block-footer-04')
    expect(footer.className).toMatch(/\bdark\b/)
    expect(screen.getByRole('img', { name: 'Map of our offices' })).toBeTruthy()
    expect(container.querySelectorAll('svg title')).toHaveLength(4)
    for (const city of ['Lisbon', 'New York', 'São Paulo', 'Singapore']) {
      expect(screen.getByRole('link', { name: city })).toBeTruthy()
    }
    const clocks = () =>
      Array.from(container.querySelectorAll('[data-slot=footer-04-clock]')).map(
        (c) => c.textContent,
      )
    expect(clocks()[0]).toMatch(/12.?30/)
    // Lisbon at 12:30 and São Paulo at 09:30.
    expect(screen.getAllByText('Open')).toHaveLength(2)
    act(() => {
      vi.advanceTimersByTime(60_000)
    })
    expect(clocks()[0]).toMatch(/12.?31/)
  })

  it('lights up the pin of the office in focus', () => {
    const { container } = render(<Footer04 />)
    const radius = () =>
      Array.from(container.querySelectorAll('svg g > circle:last-child')).map((c) =>
        c.getAttribute('r'),
      )
    expect(radius()).toEqual(['3.5', '3.5', '3.5', '3.5'])
    fireEvent.focus(screen.getByRole('link', { name: 'Singapore' }))
    expect(radius()).toEqual(['3.5', '3.5', '3.5', '6'])
    expect(screen.getByRole('link', { name: 'Singapore' }).closest('li')?.dataset.active).toBe(
      'true',
    )
    fireEvent.blur(screen.getByRole('link', { name: 'Singapore' }))
    expect(radius()).toEqual(['3.5', '3.5', '3.5', '3.5'])
  })
})

describe('Footer05', () => {
  it('renders the card, the stickers and the links', () => {
    render(<Footer05 />)
    const footer = screen.getByRole('contentinfo')
    expect(footer.dataset.slot).toBe('block-footer-05')
    expect(screen.getByRole('heading', { name: 'Ready when you are.' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Start free' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Talk to us' })).toBeTruthy()
    const layer = footer.querySelector('[data-slot=footer-05-stickers]') as HTMLElement
    const stickers = within(layer).getAllByText(/./, { selector: '[data-slot=draggable]' })
    expect(stickers.map((s) => s.textContent)).toEqual([
      'Made with love',
      'v2 is out',
      'Ship it',
      'Zero bugs*',
    ])
    expect(stickers[0]?.style.rotate).toBe('-8deg')
    expect(screen.getByText(/the stickers move/)).toBeTruthy()
  })

  it('moves a sticker from the keyboard and announces it', async () => {
    const user = userEvent.setup()
    render(<Footer05 stickers={[{ label: 'Hello', top: '0', left: '0' }]} />)
    const sticker = screen.getByText('Hello', { selector: '[data-slot=draggable]' })
    // jsdom lays nothing out: give the layer the stickers are kept inside some room.
    const layer = sticker.parentElement as HTMLElement
    layer.getBoundingClientRect = () => DOMRect.fromRect({ x: 0, y: 0, width: 400, height: 300 })
    sticker.focus()
    await user.keyboard(' ')
    await user.keyboard('{ArrowRight}')
    await user.keyboard(' ')
    expect(sticker.style.transform).toBe('translate3d(20px, 0px, 0)')
    expect(sticker.querySelector('[aria-live]')?.textContent).toMatch(/Hello/)
  })

  it('hides the hint and the actions on request', () => {
    const { container } = render(
      <Footer05 stickers={[]} primaryAction={null} secondaryAction={null} />,
    )
    expect(screen.queryByText(/the stickers move/)).toBeNull()
    expect(container.querySelector('[data-slot=footer-05-stickers]')).toBeNull()
    expect(screen.queryByRole('link', { name: 'Start free' })).toBeNull()
  })
})
