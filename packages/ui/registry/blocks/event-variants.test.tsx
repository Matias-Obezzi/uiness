import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { Event02 } from './event-02'
import { Event03 } from './event-03'
import { Event04 } from './event-04'
import { Event05 } from './event-05'

let reduce = false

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
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver
  HTMLMediaElement.prototype.play = () => Promise.resolve()
  HTMLMediaElement.prototype.pause = () => {}
})

afterEach(() => {
  reduce = false
  vi.useRealTimers()
})

const h = (hours: number) => new Date(Date.UTC(2027, 2, 9, 9 + hours))

describe('Event02', () => {
  const tracks = [
    { id: 'a', name: 'Main' },
    { id: 'b', name: 'Lab' },
  ]
  const sessions = [
    { id: 'k', title: 'Keynote', track: 'a', start: h(0), end: h(1) },
    {
      id: 'w',
      title: 'Workshop',
      track: 'b',
      start: h(0.5),
      end: h(2),
      speakers: [{ name: 'Ada Okafor', bio: 'Built the sync engine.' }],
    },
    { id: 'n', title: 'Next day', track: 'a', start: h(24), end: h(25) },
  ]

  it('stars sessions, flags clashes and filters to my schedule', async () => {
    const onSavedChange = vi.fn()
    render(
      <Event02
        tracks={tracks}
        sessions={sessions}
        defaultSaved={['k']}
        onSavedChange={onSavedChange}
        timeZone="UTC"
      />,
    )
    expect(screen.getAllByRole('radio')).toHaveLength(2)
    const star = screen.getByRole('button', { name: 'Save Workshop to my schedule' })
    expect(star.getAttribute('aria-pressed')).toBe('false')
    expect(screen.queryByText('Clash')).toBeNull()
    await userEvent.click(star)
    expect(star.getAttribute('aria-pressed')).toBe('true')
    expect(onSavedChange).toHaveBeenLastCalledWith(['k', 'w'])
    expect(screen.getAllByText('Clash')).toHaveLength(2)
    expect(screen.getByText('2 sessions saved')).toBeTruthy()

    await userEvent.click(screen.getByRole('button', { name: 'Save Keynote to my schedule' }))
    await userEvent.click(screen.getByRole('switch'))
    expect(screen.queryByText('Keynote')).toBeNull()
    expect(screen.getByText('Workshop')).toBeTruthy()
  })

  it('opens a session with its speakers and saves it from the dialog', async () => {
    render(<Event02 tracks={tracks} sessions={sessions} defaultSaved={[]} timeZone="UTC" />)
    await userEvent.click(screen.getByRole('button', { name: /Workshop\s*Ada/ }))
    const dialog = screen.getByRole('dialog')
    expect(within(dialog).getByText('Built the sync engine.')).toBeTruthy()
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add to my schedule' }))
    expect(within(dialog).getByRole('button', { name: 'Remove from my schedule' })).toBeTruthy()
  })

  it('marks the session running now', () => {
    const now = Date.now()
    render(
      <Event02
        tracks={tracks}
        sessions={[
          { id: 'x', title: 'Running', track: 'a', start: now - 60_000, end: now + 3_600_000 },
        ]}
      />,
    )
    const item = screen.getByText('Running').closest('li')
    expect(item?.getAttribute('aria-current')).toBe('time')
  })
})

describe('Event03', () => {
  it('skips the sold-out tier, previews the name and books the order', async () => {
    reduce = true
    const onPurchase = vi.fn()
    render(<Event03 onPurchase={onPurchase} locale="en-US" />)
    expect(screen.getByRole('radio', { name: 'General' }).getAttribute('aria-checked')).toBe('true')
    expect(screen.getByRole('radio', { name: 'Backstage' }).hasAttribute('disabled')).toBe(true)

    await userEvent.click(screen.getByRole('button', { name: /Get tickets/ }))
    expect(screen.getByRole('alert').textContent).toBe('Enter the name to print on the ticket.')
    expect(onPurchase).not.toHaveBeenCalled()

    await userEvent.click(screen.getByRole('radio', { name: 'Plus' }))
    await userEvent.type(screen.getByLabelText('Name on the ticket'), 'Ada Okafor')
    await userEvent.click(screen.getByRole('button', { name: 'Increase' }))
    const ticket = screen.getByRole('figure')
    expect(within(ticket).getByText('Ada Okafor')).toBeTruthy()
    expect(within(ticket).getByText('Admit 2')).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Get tickets · $258' }))
    expect(onPurchase).toHaveBeenCalledWith(
      expect.objectContaining({
        quantity: 2,
        name: 'Ada Okafor',
        tier: expect.objectContaining({ id: 'plus' }),
      }),
    )
    expect(await screen.findByText('Confirmed')).toBeTruthy()
    expect(screen.getByText('17 left')).toBeTruthy()
  })

  it('shows an error when the purchase fails', async () => {
    render(<Event03 onPurchase={() => Promise.reject(new Error('Card declined'))} />)
    await userEvent.type(screen.getByLabelText('Name on the ticket'), 'Ada')
    await userEvent.click(screen.getByRole('button', { name: /Get tickets/ }))
    expect((await screen.findByRole('alert')).textContent).toBe('Card declined')
    expect(screen.queryByText('Confirmed')).toBeNull()
  })
})

describe('Event04', () => {
  it('sends a message, counts reactions and sets reminders', async () => {
    reduce = true
    const onSend = vi.fn()
    const onReact = vi.fn()
    const onRemind = vi.fn()
    render(<Event04 incoming={[]} onSend={onSend} onReact={onReact} onRemind={onRemind} />)
    const log = screen.getByRole('log', { name: 'Live chat' })
    await userEvent.type(screen.getByRole('textbox', { name: 'Message' }), 'Hi all{Enter}')
    expect(within(log).getByText('Hi all')).toBeTruthy()
    expect(onSend).toHaveBeenCalledWith(expect.objectContaining({ text: 'Hi all', author: 'You' }))

    const clap = screen.getByRole('button', { name: 'React with 👏' })
    expect(clap.textContent).toContain('212')
    await userEvent.click(clap)
    expect(clap.textContent).toContain('213')
    expect(onReact).toHaveBeenCalledWith('👏')
    expect(document.querySelector('[data-slot=event-04-reactions]')?.childElementCount).toBe(0)

    const [remind] = screen.getAllByRole('button', { name: 'Remind me' })
    await userEvent.click(remind as HTMLElement)
    expect(remind?.getAttribute('aria-pressed')).toBe('true')
    expect(onRemind).toHaveBeenCalledWith('u1', true)
  })

  it('plays the demo messages into the chat', () => {
    vi.useFakeTimers()
    render(<Event04 messages={[]} incoming={[{ author: 'Kenji', text: 'First!' }]} />)
    expect(screen.queryByText('First!')).toBeNull()
    act(() => {
      vi.advanceTimersByTime(3600)
    })
    expect(screen.getByText('First!')).toBeTruthy()
  })

  it('drops the local copy once the server sends the same message', async () => {
    let sent: { id: string; author: string; text: string } | undefined
    const { rerender } = render(<Event04 messages={[]} incoming={[]} onSend={(m) => (sent = m)} />)
    await userEvent.type(screen.getByRole('textbox', { name: 'Message' }), 'Once{Enter}')
    rerender(<Event04 messages={sent ? [sent] : []} incoming={[]} />)
    expect(screen.getAllByText('Once')).toHaveLength(1)
  })
})

describe('Event05', () => {
  it('sends a yes with guests and counts them as going', async () => {
    const onRsvp = vi.fn()
    render(<Event05 going={10} capacity={20} onRsvp={onRsvp} timeZone="UTC" />)
    expect(screen.getByText('10 going')).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Increase' }))
    await userEvent.click(screen.getByRole('button', { name: 'Send RSVP' }))
    expect(onRsvp).toHaveBeenCalledWith({ response: 'yes', guests: 1, waitlist: false })
    expect(await screen.findByText('You’re going. See you there!')).toBeTruthy()
    expect(screen.getByText('12 going')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Add to calendar' })).toBeTruthy()

    await userEvent.click(screen.getByRole('button', { name: 'Change RSVP' }))
    await userEvent.click(screen.getByRole('radio', { name: 'Can’t go' }))
    await userEvent.click(screen.getByRole('button', { name: 'Send RSVP' }))
    expect(await screen.findByText('Thanks for letting us know.')).toBeTruthy()
    expect(screen.getByText('10 going')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Add to calendar' })).toBeNull()
  })

  it('puts a yes on the waitlist when full', async () => {
    const onRsvp = vi.fn()
    render(<Event05 going={30} capacity={30} onRsvp={onRsvp} />)
    expect(screen.getByRole('radio', { name: 'Waitlist' })).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Send RSVP' }))
    expect(onRsvp).toHaveBeenCalledWith({ response: 'yes', guests: 0, waitlist: true })
    expect(await screen.findByText(/on the waitlist/)).toBeTruthy()
  })

  it('builds a calendar file in the browser', async () => {
    const createObjectURL = vi.fn((_: Blob) => 'blob:x')
    URL.createObjectURL = createObjectURL
    URL.revokeObjectURL = () => {}
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    render(<Event05 title="Coffee, code" start={h(0)} end={h(2)} onRsvp={() => {}} />)
    await userEvent.click(screen.getByRole('button', { name: 'Send RSVP' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Add to calendar' }))
    const blob = createObjectURL.mock.calls[0]?.[0] as Blob
    const text = await blob.text()
    expect(text).toContain('DTSTART:20270309T090000Z')
    expect(text).toContain('SUMMARY:Coffee\\, code')
    expect(click).toHaveBeenCalled()
    click.mockRestore()
  })
})
