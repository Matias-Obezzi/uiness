import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Global02 } from './global-02'
import { Global03 } from './global-03'
import { Global04, isDaylight, subsolarPoint } from './global-04'
import { Global05 } from './global-05'

const reduceMotion = (matches: boolean) =>
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  )

beforeEach(() => reduceMotion(false))

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('Global02', () => {
  it('adds the next event on top of the feed until it is paused', () => {
    vi.useFakeTimers()
    render(<Global02 interval={1000} />)
    const feed = screen.getByRole('list', { name: 'Latest activity' })
    const first = () => within(feed).getAllByRole('listitem')[0]?.textContent
    expect(within(feed).getAllByRole('listitem')).toHaveLength(4)
    expect(first()).toContain('New store opened')
    act(() => vi.advanceTimersByTime(1000))
    expect(first()).toContain('Order delivered')
    expect(first()).toContain('Tokyo → Sydney')
    fireEvent.click(screen.getByRole('button', { name: 'Pause the live feed' }))
    act(() => vi.advanceTimersByTime(5000))
    expect(first()).toContain('Tokyo → Sydney')
    expect(screen.getByRole('img', { name: /globe drawing a line/ })).toBeTruthy()
  })

  it('starts paused under reduced motion', () => {
    reduceMotion(true)
    vi.useFakeTimers()
    render(<Global02 interval={1000} />)
    act(() => vi.advanceTimersByTime(5000))
    expect(screen.getByRole('button', { name: 'Resume the live feed' })).toBeTruthy()
    expect(screen.getAllByRole('listitem')[0]?.textContent).toContain('New store opened')
  })
})

describe('Global03', () => {
  it('picks a region from the cards and from its pin on the map', () => {
    const onValueChange = vi.fn()
    const { container } = render(<Global03 onValueChange={onValueChange} />)
    expect(screen.getByRole('radio', { name: /European Union/ }).getAttribute('aria-checked')).toBe(
      'true',
    )
    expect(screen.getByText('Encrypted backups in Stockholm')).toBeTruthy()
    expect(screen.getByText('GDPR')).toBeTruthy()

    fireEvent.click(screen.getByRole('radio', { name: /Canada/ }))
    expect(onValueChange).toHaveBeenLastCalledWith('ca')
    expect(screen.getByText('PIPEDA')).toBeTruthy()
    expect(screen.getByText('Encrypted backups in Virginia')).toBeTruthy()

    // The pins are a pointer shortcut, hidden from the accessibility tree.
    const pins = container.querySelectorAll<HTMLButtonElement>('button[aria-hidden]')
    expect(pins).toHaveLength(6)
    fireEvent.click(pins[5] as HTMLButtonElement)
    expect(screen.getByRole('radio', { name: /Australia/ }).getAttribute('aria-checked')).toBe(
      'true',
    )
  })
})

describe('Global04', () => {
  it('finds day and night around the sun', () => {
    const noon = new Date(Date.UTC(2026, 2, 20, 12, 0))
    const sun = subsolarPoint(noon)
    expect(Math.abs(sun[0])).toBeLessThan(1.5)
    expect(sun[1]).toBe(0)
    expect(isDaylight(0, 10, sun)).toBe(true)
    expect(isDaylight(0, 170, sun)).toBe(false)
    // Midsummer in the north: the pole is lit at midnight.
    expect(isDaylight(80, 180, subsolarPoint(new Date(Date.UTC(2026, 5, 21, 12))))).toBe(true)
  })

  it('says which hubs are answering at the current minute', () => {
    vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] })
    vi.setSystemTime(new Date(Date.UTC(2026, 0, 14, 11, 30)))
    render(<Global04 />)
    const status = (name: string) =>
      screen.getByText(name).closest('li')?.textContent?.includes('Answering')
    expect(status('Lisbon')).toBe(true)
    expect(status('Singapore')).toBe(false)
    expect(status('San Francisco')).toBe(false)
    expect(screen.getByRole('img', { name: /lit where it is day/ })).toBeTruthy()

    act(() => {
      vi.setSystemTime(new Date(Date.UTC(2026, 0, 14, 2, 0)))
      vi.advanceTimersByTime(5000)
    })
    expect(status('Singapore')).toBe(true)
    expect(status('Lisbon')).toBe(false)
  })
})

describe('Global05', () => {
  it('tours the languages with real formatting and stops when one is picked', () => {
    vi.useFakeTimers()
    const { container } = render(<Global05 interval={1000} />)
    const card = () => container.querySelector('div[lang]') as HTMLElement
    expect(card().getAttribute('lang')).toBe('en-US')
    expect(card().textContent).toContain('$12.00')
    act(() => vi.advanceTimersByTime(1000))
    expect(card().getAttribute('lang')).toBe('es-AR')

    fireEvent.click(screen.getByRole('radio', { name: 'العربية' }))
    expect(card().getAttribute('dir')).toBe('rtl')
    act(() => vi.advanceTimersByTime(5000))
    expect(card().getAttribute('lang')).toBe('ar-EG')
  })

  it('stays on the first language with reduced motion', () => {
    reduceMotion(true)
    vi.useFakeTimers()
    const { container } = render(<Global05 interval={1000} />)
    act(() => vi.advanceTimersByTime(5000))
    expect(container.querySelector('div[lang]')?.getAttribute('lang')).toBe('en-US')
    const picker = screen.getByRole('radiogroup', { name: 'Preview language' })
    expect(
      within(picker).getByRole('radio', { name: 'English' }).getAttribute('aria-checked'),
    ).toBe('true')
  })
})
