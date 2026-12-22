import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Mail02 } from './mail-02'
import { Mail03 } from './mail-03'
import { Mail04 } from './mail-04'
import { Mail05 } from './mail-05'

let reduce = false
beforeEach(() => {
  reduce = false
  window.matchMedia = ((query: string) => ({
    matches: query.includes('reduce') && reduce,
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

describe('Mail02', () => {
  it('turns addresses into chips, sends after the undo window, and Undo brings the draft back', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    const onSend = vi.fn()
    render(<Mail02 onSend={onSend} />)
    const dialog = screen.getByRole('dialog', { name: 'New message' })
    const send = within(dialog).getByRole('button', { name: 'Send' })
    expect((send as HTMLButtonElement).disabled).toBe(true)

    const to = within(dialog).getByRole('textbox', { name: 'To' })
    await user.type(to, 'not-an-email{Enter}')
    expect(within(dialog).getByText('not-an-email is not an email address.')).toBeTruthy()
    await user.clear(to)
    await user.type(to, 'Wei@Acme.com{Enter}')
    expect(within(dialog).getByRole('button', { name: 'Remove wei@acme.com' })).toBeTruthy()

    await user.type(within(dialog).getByRole('textbox', { name: 'Subject' }), 'Slides')
    expect(screen.getByRole('dialog', { name: 'Slides' })).toBeTruthy()
    await user.click(send)
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getByRole('status').textContent).toContain('Message sent.')

    await user.click(screen.getByRole('button', { name: 'Undo' }))
    expect(screen.getByRole('textbox', { name: 'Subject' })).toHaveProperty('value', 'Slides')
    act(() => vi.advanceTimersByTime(6000))
    expect(onSend).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'Send' }))
    act(() => vi.advanceTimersByTime(5000))
    expect(onSend).toHaveBeenCalledWith(
      expect.objectContaining({ to: ['wei@acme.com'], subject: 'Slides', attachments: [] }),
    )
    expect(onSend.mock.calls[0]?.[0].sendAt).toBeUndefined()
  })

  it('minimizes, goes full screen and closes without losing the draft', async () => {
    const user = userEvent.setup()
    render(<Mail02 defaultDraft={{ to: ['a@b.co'], subject: 'Hello' }} />)
    const dialog = screen.getByRole('dialog', { name: 'Hello' })
    await user.click(within(dialog).getByRole('button', { name: 'Minimize' }))
    const title = within(dialog).getByRole('button', { name: 'Hello' })
    expect(title.getAttribute('aria-expanded')).toBe('false')
    expect(dialog.querySelector('form')?.hidden).toBe(true)
    await user.click(title)
    expect(title.getAttribute('aria-expanded')).toBe('true')

    await user.click(within(dialog).getByRole('button', { name: 'Full screen' }))
    expect(within(dialog).getByRole('button', { name: 'Exit full screen' })).toBeTruthy()
    within(dialog).getByRole('textbox', { name: 'Subject' }).focus()
    await user.keyboard('{Escape}')
    expect(within(dialog).getByRole('button', { name: 'Full screen' })).toBeTruthy()

    await user.click(within(dialog).getByRole('button', { name: 'Save and close' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Compose' }))
    expect(screen.getByRole('textbox', { name: 'Subject' })).toHaveProperty('value', 'Hello')
    expect(screen.getByRole('button', { name: 'Remove a@b.co' })).toBeTruthy()
  })

  it('schedules from the send menu', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    const onSend = vi.fn()
    render(<Mail02 defaultDraft={{ to: ['a@b.co'] }} onSend={onSend} />)
    await user.click(screen.getByRole('button', { name: 'Schedule send' }))
    await user.click(await screen.findByRole('menuitem', { name: /Tomorrow morning/ }))
    expect(screen.getByRole('status').textContent).toContain('Scheduled for')
    act(() => vi.advanceTimersByTime(5000))
    const sendAt = new Date(onSend.mock.calls[0]?.[0].sendAt)
    expect(sendAt.getHours()).toBe(8)
    expect(sendAt > new Date()).toBe(true)
  })
})

describe('Mail03', () => {
  it('folds earlier messages, opens quoted text and expands everything', async () => {
    const user = userEvent.setup()
    render(<Mail03 />)
    const heads = () =>
      screen
        .getAllByRole('button', { expanded: true })
        .concat(screen.queryAllByRole('button', { expanded: false }))
    const fold = screen.getByRole('button', { name: '3 earlier messages' })
    // First, the two latest, and the fold between.
    expect(heads().filter((b) => b.id).length).toBe(3)
    const last = screen.getByRole('button', { name: /Amara Nwosu.*to me, Oskar, Wei/ })
    expect(last.getAttribute('aria-expanded')).toBe('true')

    await user.click(
      screen.getAllByRole('button', { name: 'Show quoted text' }).at(-1) as HTMLElement,
    )
    expect(
      screen.getByText('Here is the final preview with all the screenshots in place.', {
        selector: 'blockquote',
      }),
    ).toBeTruthy()
    expect(
      screen.getByRole('button', { name: 'Hide quoted text' }).getAttribute('aria-expanded'),
    ).toBe('true')

    await user.click(fold)
    expect(screen.queryByRole('button', { name: '3 earlier messages' })).toBeNull()
    expect(heads().filter((b) => b.id).length).toBe(6)

    await user.click(screen.getByRole('button', { name: 'Expand all' }))
    expect(screen.getAllByRole('region')).toHaveLength(6)
    await user.click(screen.getByRole('button', { name: 'Collapse all' }))
    expect(screen.getAllByRole('region')).toHaveLength(1)
  })

  it('fills the answer from a suggested reply and adds it to the thread', async () => {
    const user = userEvent.setup()
    const onReply = vi.fn()
    render(<Mail03 onReply={onReply} />)
    const suggestions = screen.getByRole('list', { name: 'Suggested replies' })
    await user.click(within(suggestions).getByRole('button', { name: 'Looks great, go!' }))
    const box = screen.getByRole('textbox', { name: 'Reply' })
    expect(box).toHaveProperty('value', 'Looks great, go!')
    await waitFor(() => expect(document.activeElement).toBe(box))
    await user.type(box, ' Thanks all.')
    await user.keyboard('{Control>}{Enter}{/Control}')
    expect(onReply).toHaveBeenCalledWith('Looks great, go! Thanks all.', 'reply')
    expect(screen.getByText('Looks great, go! Thanks all.')).toBeTruthy()
    expect(screen.queryByRole('list', { name: 'Suggested replies' })).toBeNull()

    await user.click(screen.getByRole('button', { name: 'Forward' }))
    expect(screen.getByText('Forward', { selector: 'span' })).toBeTruthy()
  })
})

describe('Mail04', () => {
  it('archives, snoozes, replies and undoes from buttons and keys', async () => {
    reduce = true
    const user = userEvent.setup()
    const onArchive = vi.fn()
    const onSnooze = vi.fn()
    const onReply = vi.fn()
    const onUndo = vi.fn()
    render(<Mail04 onArchive={onArchive} onSnooze={onSnooze} onReply={onReply} onUndo={onUndo} />)
    expect(screen.getByText('0 of 4 done')).toBeTruthy()
    expect(screen.getByRole('article', { name: 'Offsite venue shortlist' })).toBeTruthy()

    await user.click(screen.getByRole('button', { name: /^Archive/ }))
    expect(onArchive).toHaveBeenCalledWith('f1')
    expect(screen.getByText('1 of 4 done')).toBeTruthy()
    const card = screen.getByRole('article', { name: 'Lunch on Friday?' })
    await waitFor(() => expect(document.activeElement).toBe(card))

    await user.keyboard('s')
    const group = screen.getByRole('group', { name: 'Snooze until' })
    await waitFor(() =>
      expect(document.activeElement).toBe(within(group).getAllByRole('button')[0]),
    )
    await user.keyboard('2')
    expect(onSnooze).toHaveBeenCalledWith('f2', expect.any(String))
    expect(new Date(onSnooze.mock.calls[0]?.[1]).getHours()).toBe(8)

    await user.click(screen.getByRole('button', { name: 'Undo' }))
    expect(onUndo).toHaveBeenCalledWith('f2', 'snooze')
    expect(screen.getByRole('article', { name: 'Lunch on Friday?' })).toBeTruthy()

    screen.getByRole('article', { name: 'Lunch on Friday?' }).focus()
    await user.keyboard('r')
    const box = screen.getByRole('textbox', { name: 'Reply' })
    await waitFor(() => expect(document.activeElement).toBe(box))
    await user.type(box, 'Noon works!')
    await user.keyboard('{Control>}{Enter}{/Control}')
    expect(onReply).toHaveBeenCalledWith('f2', 'Noon works!')
    expect(screen.getByText('2 of 4 done')).toBeTruthy()
  })

  it('swipes the card right to archive, left to snooze, and celebrates an empty pile', async () => {
    reduce = true
    const onArchive = vi.fn()
    render(
      <Mail04
        onArchive={onArchive}
        emails={[
          { id: 'x', from: 'A', subject: 'Only one', body: 'Hi', date: new Date().toISOString() },
        ]}
      />,
    )
    const card = screen.getByRole('article', { name: 'Only one' })
    fireEvent.pointerDown(card, { pointerId: 1, clientX: 100, clientY: 100, pointerType: 'touch' })
    fireEvent.pointerMove(card, { pointerId: 1, clientX: 60, clientY: 100, pointerType: 'touch' })
    fireEvent.pointerMove(card, { pointerId: 1, clientX: -60, clientY: 100, pointerType: 'touch' })
    fireEvent.pointerUp(card, { pointerId: 1, clientX: -60, clientY: 100, pointerType: 'touch' })
    expect(screen.getByRole('group', { name: 'Snooze until' })).toBeTruthy()
    fireEvent.keyDown(card, { key: 'Escape' })
    expect(screen.queryByRole('group', { name: 'Snooze until' })).toBeNull()

    fireEvent.pointerDown(card, { pointerId: 2, clientX: 100, clientY: 100, pointerType: 'touch' })
    fireEvent.pointerMove(card, { pointerId: 2, clientX: 160, clientY: 100, pointerType: 'touch' })
    fireEvent.pointerMove(card, { pointerId: 2, clientX: 260, clientY: 100, pointerType: 'touch' })
    fireEvent.pointerUp(card, { pointerId: 2, clientX: 260, clientY: 100, pointerType: 'touch' })
    expect(onArchive).toHaveBeenCalledWith('x')
    expect(screen.getByRole('heading', { name: 'Inbox zero' })).toBeTruthy()
    await waitFor(() => expect(document.activeElement?.textContent).toContain('Inbox zero'))
  })

  it('flies the card off before it goes when motion is allowed', async () => {
    const onArchive = vi.fn()
    render(<Mail04 onArchive={onArchive} />)
    const card = screen.getByRole('article', { name: 'Offsite venue shortlist' })
    fireEvent.keyDown(card, { key: 'ArrowRight' })
    expect(card.style.transform).toContain('140%')
    expect(onArchive).not.toHaveBeenCalled()
    await waitFor(() => expect(onArchive).toHaveBeenCalledWith('f1'))
  })
})

describe('Mail05', () => {
  it('groups by intent, drafts a reply and sends it', async () => {
    const user = userEvent.setup()
    const onReply = vi.fn()
    const onArchive = vi.fn()
    render(<Mail05 onReply={onReply} onArchive={onArchive} />)
    expect(document.querySelector('[data-slot="text-generate"]')?.textContent).toContain(
      '8 emails sorted for you. 3 need a reply',
    )
    expect(
      screen
        .getAllByRole('region')
        .filter((r) => r.hasAttribute('aria-labelledby'))
        .map((r) => within(r).getAllByRole('listitem').length),
    ).toEqual([3, 2, 3])

    await user.click(screen.getByRole('button', { name: /Sign off on the pricing page/ }))
    await user.click(screen.getByRole('button', { name: 'Draft a reply' }))
    const box = await screen.findByRole('textbox', { name: 'Reply' })
    expect(box).toHaveProperty('value', 'Hi Amara, it looks great. Go ahead and ship it.')
    await user.click(screen.getByRole('button', { name: 'Send' }))
    expect(onReply).toHaveBeenCalledWith('e1', 'Hi Amara, it looks great. Go ahead and ship it.')
    expect(onArchive).toHaveBeenCalledWith(['e1'])
    expect(screen.queryByText('Sign off on the pricing page')).toBeNull()
  })

  it('acts on a whole group and on a selection', async () => {
    const user = userEvent.setup()
    const onArchive = vi.fn()
    const onReadChange = vi.fn()
    render(<Mail05 onArchive={onArchive} onReadChange={onReadChange} />)
    await user.click(screen.getByRole('button', { name: 'Archive all: Newsletters' }))
    expect(onArchive).toHaveBeenCalledWith(['e6', 'e7', 'e8'])
    expect(screen.queryByRole('heading', { name: /Newsletters/ })).toBeNull()

    await user.click(screen.getByRole('checkbox', { name: 'Select all in FYI' }))
    const toolbar = screen.getByRole('toolbar', { name: 'Selected emails' })
    expect(toolbar.textContent).toContain('2 selected')
    await user.click(within(toolbar).getByRole('button', { name: 'Mark as read' }))
    expect(onReadChange).toHaveBeenCalledWith(['e4'], true)

    const toggle = screen.getByRole('button', { name: /^Needs reply/ })
    await user.click(toggle)
    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    expect(document.getElementById(toggle.getAttribute('aria-controls') ?? '')?.hidden).toBe(true)
  })

  it('shows the model writing while a draft is on its way', async () => {
    const user = userEvent.setup()
    let finish: (text: string) => void = () => {}
    const onDraft = vi.fn(() => new Promise<string>((resolve) => (finish = resolve)))
    render(<Mail05 onDraft={onDraft} />)
    await user.click(screen.getByRole('button', { name: /Lunch on Friday/ }))
    await user.click(screen.getByRole('button', { name: 'Draft a reply' }))
    expect(screen.getByText('Writing a draft…')).toBeTruthy()
    await act(async () => finish('See you at noon.'))
    expect(screen.getByRole('textbox', { name: 'Reply' })).toHaveProperty(
      'value',
      'See you at noon.',
    )
  })
})
