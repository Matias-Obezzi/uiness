import { act, fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Cta03 } from './cta-03'
import { Cta04 } from './cta-04'
import { Cta05 } from './cta-05'

describe('Cta03', () => {
  it('renders the headline, store links, rating, code and phone', () => {
    render(<Cta03 />)
    const heading = screen.getByRole('heading', { level: 2 })
    expect(screen.getByRole('region', { name: heading.textContent ?? '' })).toBeTruthy()
    expect(screen.getByRole('link', { name: /App Store/ }).getAttribute('href')).toBe('#')
    expect(screen.getByRole('link', { name: /Google Play/ })).toBeTruthy()
    expect(
      screen.getByRole('img', { name: 'Scan with your phone camera to get the app' }),
    ).toBeTruthy()
    expect(screen.getByRole('img', { name: /home screen/ })).toBeTruthy()
    expect(screen.getByText('4.9 from 12,000+ reviews')).toBeTruthy()
  })

  it('hides what is turned off and shows a given screen', () => {
    render(
      <Cta03
        stores={[]}
        qrValue={null}
        rating={null}
        screen={<p>Custom screen</p>}
        screenAlt="Our app"
      />,
    )
    expect(screen.queryByRole('link')).toBeNull()
    expect(screen.queryByRole('img', { name: /Scan/ })).toBeNull()
    expect(screen.getByRole('img', { name: 'Our app' }).textContent).toBe('Custom screen')
  })
})

describe('Cta04', () => {
  // A Monday, so the five days run Monday to Friday.
  const date = new Date(2026, 11, 21)
  const bookings = () => [{ start: 10 * 60, end: 11 * 60 }]

  it('offers the next weekdays and starts on the first free time', () => {
    render(<Cta04 date={date} days={5} getBookings={bookings} locale="en-US" />)
    expect(screen.getByRole('radiogroup', { name: 'Pick a day' })).toBeTruthy()
    expect(screen.getAllByRole('radio')).toHaveLength(5)
    // 10:00 is taken, so the default lands on the nearest free start before it.
    expect(screen.getByRole('button', { name: /^Book Mon, Dec 21, 9:30\sAM$/ })).toBeTruthy()
  })

  it('skips the weekend', () => {
    render(<Cta04 date={new Date(2026, 11, 25)} days={2} locale="en-US" />)
    const days = screen.getAllByRole('radio').map((r) => r.textContent)
    expect(days).toEqual(['Fri 25', 'Mon 28'])
  })

  it('books the chosen day and time and confirms it', async () => {
    const onBook = vi.fn()
    render(<Cta04 date={date} getBookings={bookings} locale="en-US" onBook={onBook} />)
    fireEvent.click(screen.getByRole('radio', { name: 'Wed 23' }))
    // One step on would overlap the 10:00 booking, so it hops past it.
    fireEvent.keyDown(screen.getByRole('slider'), { key: 'ArrowRight' })
    const button = screen.getByRole('button', { name: /^Book Wed, Dec 23, 11:00\sAM$/ })
    await act(async () => fireEvent.click(button))
    expect(onBook).toHaveBeenCalledWith({
      start: new Date(2026, 11, 23, 11, 0),
      end: new Date(2026, 11, 23, 11, 30),
    })
    const done = screen.getByText(/You’re booked for Wed, Dec 23, 11:00\sAM/)
    expect(document.activeElement).toBe(done)
  })

  it('shows the error when booking fails and keeps the picker', async () => {
    const onBook = () => Promise.reject(new Error('Calendar is down'))
    render(<Cta04 date={date} locale="en-US" onBook={onBook} />)
    await act(async () => fireEvent.click(screen.getByRole('button', { name: /^Book/ })))
    expect(screen.getByRole('alert').textContent).toBe('Calendar is down')
    expect(screen.getByRole('slider')).toBeTruthy()
  })
})

describe('Cta05', () => {
  it('renders the headline with its underline, the action and the benefits once', () => {
    const { container } = render(<Cta05 />)
    const heading = screen.getByRole('heading', { level: 2 })
    expect(heading.textContent).toBe('Make the work people remember.')
    // No IntersectionObserver in jsdom, so the stroke counts as on screen and drawn.
    expect(heading.dataset.inView).toBe('true')
    expect(screen.getByRole('region', { name: heading.textContent ?? '' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Start now' }).getAttribute('href')).toBe('#')
    expect(screen.getAllByRole('listitem')).toHaveLength(5)
    expect(container.querySelector('[data-slot="marquee"]')?.getAttribute('aria-hidden')).toBe(
      'true',
    )
  })

  it('leaves out what is not given', () => {
    const { container } = render(
      <Cta05 title="Ship it" highlight={null} action={null} benefits={[]} />,
    )
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Ship it')
    expect(screen.queryByRole('link')).toBeNull()
    expect(container.querySelector('[data-slot="marquee"]')).toBeNull()
  })
})
