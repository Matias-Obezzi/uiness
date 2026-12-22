import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Chat01 } from './chat-01'
import { Chat02 } from './chat-02'
import { Chat03 } from './chat-03'
import { Chat04 } from './chat-04'
import { Chat05 } from './chat-05'

beforeEach(() => {
  window.matchMedia = ((query: string) => ({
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

describe('Chat01', () => {
  it('opens a channel, clears its badge and sends on Enter', async () => {
    const user = userEvent.setup()
    const onSend = vi.fn()
    render(<Chat01 onSend={onSend} />)
    const nav = screen.getByRole('navigation', { name: 'Channels' })
    const design = within(nav).getByRole('button', { name: /design, 1 mention/ })
    await user.click(design)
    expect(design.getAttribute('aria-current')).toBe('page')
    expect(design.textContent).not.toContain('1')
    expect(screen.getByRole('heading', { name: '#design' })).toBeTruthy()
    expect(screen.getByText(/lighter strokes/)).toBeTruthy()

    await user.type(
      screen.getByRole('textbox', { name: 'Message #design' }),
      'Yes, try 1.5px{Enter}',
    )
    expect(onSend).toHaveBeenCalledWith({
      channelId: 'design',
      text: 'Yes, try 1.5px',
      mentions: [],
      parentId: undefined,
    })
    expect(screen.getByText('Yes, try 1.5px')).toBeTruthy()
  })

  it('picks a mention with Enter instead of sending, then sends it', async () => {
    const user = userEvent.setup()
    const onSend = vi.fn()
    render(<Chat01 onSend={onSend} />)
    const box = screen.getByRole('textbox', { name: 'Message #general' })
    await user.type(box, 'thanks @Ken')
    await screen.findByRole('option', { name: /Kenji Mori/ })
    await user.keyboard('{Enter}')
    expect(onSend).not.toHaveBeenCalled()
    await user.keyboard('{Enter}')
    expect(onSend).toHaveBeenCalledWith(
      expect.objectContaining({ text: 'thanks @Kenji Mori', mentions: ['kenji'] }),
    )
  })

  it('opens a thread, replies in it and closes it back to the trigger', async () => {
    const user = userEvent.setup()
    const onSend = vi.fn()
    render(<Chat01 onSend={onSend} />)
    const trigger = screen.getByRole('button', { name: /3 replies/ })
    await user.click(trigger)
    const thread = screen.getByRole('complementary', { name: 'Thread' })
    await waitFor(() =>
      expect(document.activeElement).toBe(within(thread).getByRole('heading', { name: 'Thread' })),
    )
    expect(within(thread).getByText(/FAQ still says monthly/)).toBeTruthy()
    await user.type(within(thread).getByRole('textbox', { name: 'Reply…' }), 'Merged{Enter}')
    expect(onSend).toHaveBeenCalledWith(expect.objectContaining({ parentId: 'g3', text: 'Merged' }))
    expect(screen.getByRole('button', { name: /4 replies/ })).toBeTruthy()

    await user.click(within(thread).getByRole('button', { name: 'Close thread' }))
    expect(screen.queryByRole('complementary', { name: 'Thread' })).toBeNull()
  })

  it('takes your reaction away when you press it', async () => {
    const user = userEvent.setup()
    const onReact = vi.fn()
    render(<Chat01 onReact={onReact} />)
    const party = screen.getByRole('button', { name: '🎉 2' })
    expect(party.getAttribute('aria-pressed')).toBe('true')
    await user.click(party)
    expect(onReact).toHaveBeenCalledWith('g3', '🎉', false)
    expect(screen.getByRole('button', { name: '🎉 1' }).getAttribute('aria-pressed')).toBe('false')
  })
})

describe('Chat02', () => {
  it('lists pinned chats first, opens one and marks it read', async () => {
    const user = userEvent.setup()
    const onOpen = vi.fn()
    render(<Chat02 onOpen={onOpen} />)
    const rows = screen.getAllByRole('button').filter((b) => b.dataset.conversation)
    expect(rows[0]?.textContent).toContain('Maya Okafor')
    expect(screen.getByRole('button', { name: /Family.*3 unread messages/ })).toBeTruthy()

    await user.click(rows[0] as HTMLElement)
    expect(onOpen).toHaveBeenCalledWith('maya')
    const heading = screen.getByRole('heading', { name: 'Maya Okafor' })
    await waitFor(() => expect(document.activeElement).toBe(heading))
    expect(screen.getAllByRole('img', { name: 'Read' }).length).toBeGreaterThan(0)
    expect(screen.getByRole('status').textContent).toMatch(/typing/)

    await user.click(screen.getByRole('button', { name: 'Back to chats' }))
    expect(screen.getByRole('button', { name: /^Maya Okafor/ }).textContent).not.toMatch(/unread/)
  })

  it('replies to a message from its button or by swiping it', async () => {
    const user = userEvent.setup()
    const onSend = vi.fn()
    render(<Chat02 onSend={onSend} />)
    await user.click(screen.getByRole('button', { name: /^Maya Okafor/ }))

    await user.click(screen.getByRole('button', { name: 'Reply: Same time next week?' }))
    expect(screen.getByText('Replying to Maya Okafor')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Cancel reply' }))
    expect(screen.queryByText('Replying to Maya Okafor')).toBeNull()

    const bubble = screen
      .getByText('Also, did you see the photos?')
      .closest('[data-slot=chat-bubble]')
    const handle = bubble?.parentElement as HTMLElement
    fireEvent.pointerDown(handle, { pointerId: 1, clientX: 10, clientY: 10, pointerType: 'touch' })
    fireEvent.pointerMove(handle, { pointerId: 1, clientX: 40, clientY: 12, pointerType: 'touch' })
    fireEvent.pointerMove(handle, { pointerId: 1, clientX: 90, clientY: 12, pointerType: 'touch' })
    fireEvent.pointerUp(handle, { pointerId: 1, clientX: 90, clientY: 12, pointerType: 'touch' })
    expect(screen.getByText('Replying to Maya Okafor')).toBeTruthy()

    await user.type(screen.getByRole('textbox', { name: 'Message' }), 'Yes! Love them{Enter}')
    expect(onSend).toHaveBeenCalledWith('maya', { text: 'Yes! Love them', replyTo: 'm6' })
    expect(screen.queryByText('Replying to Maya Okafor')).toBeNull()
    expect(screen.getAllByText('Also, did you see the photos?').length).toBe(2)
    expect(screen.getAllByRole('img', { name: 'Sent' }).length).toBeGreaterThan(0)
  })

  it('searches the chats', async () => {
    const user = userEvent.setup()
    render(<Chat02 />)
    await user.type(screen.getByRole('searchbox', { name: 'Search chats' }), 'kenji')
    expect(screen.getAllByRole('button').filter((b) => b.dataset.conversation)).toHaveLength(1)
    await user.clear(screen.getByRole('searchbox'))
    await user.type(screen.getByRole('searchbox'), 'zzz')
    expect(screen.getByText('No chats match.')).toBeTruthy()
  })
})

describe('Chat03', () => {
  it('filters the queue by view', async () => {
    const user = userEvent.setup()
    render(<Chat03 />)
    expect(
      within(screen.getByRole('list', { name: 'Mine' })).getAllByRole('listitem'),
    ).toHaveLength(2)
    await user.click(screen.getByRole('radio', { name: /Open/ }))
    expect(
      within(screen.getByRole('list', { name: 'Open' })).getAllByRole('listitem'),
    ).toHaveLength(3)
    await user.click(screen.getByRole('radio', { name: /Closed/ }))
    expect(screen.getByRole('button', { name: /Rosa Martín/ })).toBeTruthy()
  })

  it('drops in a saved reply, sends it, and adds an internal note', async () => {
    const user = userEvent.setup()
    const onReply = vi.fn()
    render(<Chat03 onReply={onReply} />)
    expect(screen.getByRole('heading', { name: 'Charged twice this month' })).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Saved replies' }))
    await user.click(await screen.findByRole('menuitem', { name: /Refund on its way/ }))
    const box = screen.getByRole('textbox', { name: 'Reply' })
    expect((box as HTMLTextAreaElement).value).toMatch(/^Hi Priya, I have issued the refund/)
    await user.click(screen.getByRole('button', { name: 'Send' }))
    expect(onReply).toHaveBeenCalledWith('c1', expect.objectContaining({ note: false }))

    await user.click(screen.getByRole('radio', { name: 'Note' }))
    await user.type(screen.getByRole('textbox', { name: 'Internal note' }), 'Voided in Stripe')
    await user.click(screen.getByRole('button', { name: 'Add note' }))
    expect(onReply).toHaveBeenLastCalledWith('c1', { text: 'Voided in Stripe', note: true })
    expect(screen.getAllByText(/Internal note · You/).length).toBe(1)
  })

  it('assigns, closes and reopens a conversation', async () => {
    const user = userEvent.setup()
    const onAssign = vi.fn()
    const onStatusChange = vi.fn()
    render(<Chat03 onAssign={onAssign} onStatusChange={onStatusChange} />)
    await user.click(screen.getByRole('button', { name: 'Assign: Sam Rivera' }))
    await user.click(await screen.findByRole('menuitemradio', { name: 'Inés Duarte' }))
    expect(onAssign).toHaveBeenCalledWith('c1', 'ines')
    expect(screen.getByRole('button', { name: 'Assign: Inés Duarte' })).toBeTruthy()
    // No longer yours, so it leaves Mine.
    expect(
      within(screen.getByRole('list', { name: 'Mine' })).getAllByRole('listitem'),
    ).toHaveLength(1)

    await user.click(screen.getByRole('button', { name: 'Close' }))
    expect(onStatusChange).toHaveBeenCalledWith('c1', 'closed')
    expect(screen.getByText('This conversation is closed.')).toBeTruthy()
    expect(screen.queryByRole('textbox', { name: 'Reply' })).toBeNull()
    await user.click(screen.getAllByRole('button', { name: 'Reopen' })[0] as HTMLElement)
    expect(onStatusChange).toHaveBeenLastCalledWith('c1', 'open')
  })
})

describe('Chat04', () => {
  it('joins voice, mutes and disconnects', async () => {
    const user = userEvent.setup()
    const onVoiceChange = vi.fn()
    render(<Chat04 onVoiceChange={onVoiceChange} />)
    const lounge = screen.getByRole('list', { name: 'Lounge' })
    expect(within(lounge).getByText('Nova').closest('li')?.textContent).toContain(', speaking')

    const jam = screen.getByRole('button', { name: 'Game jam' })
    await user.click(jam)
    expect(jam.getAttribute('aria-pressed')).toBe('true')
    expect(onVoiceChange).toHaveBeenCalledWith('jam')
    expect(screen.getByText('Voice connected')).toBeTruthy()
    expect(within(screen.getByRole('list', { name: 'Game jam' })).getByText('Sam')).toBeTruthy()

    await user.click(screen.getByRole('button', { name: 'Mute' }))
    expect(screen.getByRole('button', { name: 'Mute' }).getAttribute('aria-pressed')).toBe('true')
    await user.click(screen.getByRole('button', { name: 'Disconnect' }))
    expect(onVoiceChange).toHaveBeenLastCalledWith(null)
    expect(screen.queryByRole('list', { name: 'Game jam' })).toBeNull()
  })

  it('switches channels and servers, and sends', async () => {
    const user = userEvent.setup()
    const onSend = vi.fn()
    render(<Chat04 onSend={onSend} />)
    expect(screen.getByRole('heading', { name: 'showcase' })).toBeTruthy()
    await user.click(screen.getByRole('button', { name: /help, 2 mentions/ }))
    expect(screen.getByRole('heading', { name: 'help' })).toBeTruthy()
    expect(screen.getByRole('button', { name: /^help$/ })).toBeTruthy()
    await user.type(screen.getByRole('textbox', { name: 'Message #help' }), 'File, Export{Enter}')
    expect(onSend).toHaveBeenCalledWith('help', 'File, Export')

    await user.click(screen.getByRole('button', { name: /Trail Runners/ }))
    expect(screen.getByRole('heading', { name: 'routes' })).toBeTruthy()
    expect(screen.getByText(/Ridge loop/)).toBeTruthy()
  })

  it('groups members by role, then online and offline', () => {
    render(<Chat04 />)
    const members = screen.getByRole('complementary', { name: 'Members' })
    const titles = within(members)
      .getAllByRole('heading')
      .map((h) => h.textContent)
    expect(titles).toEqual(['Moderators — 2', 'Crew — 2', 'Online — 2', 'Offline — 2'])
  })
})

describe('Chat05', () => {
  it('walks the pins from the bar and pins another', async () => {
    const user = userEvent.setup()
    const onPinChange = vi.fn()
    render(<Chat05 onPinChange={onPinChange} />)
    const bar = screen.getByRole('button', { name: /Pinned message 2 of 2/ })
    await user.click(bar)
    await waitFor(() =>
      expect(document.activeElement?.textContent).toContain('The contract is attached'),
    )
    expect(screen.getByRole('button', { name: /Pinned message 1 of 2.*Budget/ })).toBeTruthy()

    const pins = screen.getAllByRole('button', { name: 'Pin' })
    await user.click(pins[0] as HTMLElement)
    expect(onPinChange).toHaveBeenCalledWith('d1', true)
    expect(screen.getByRole('button', { name: /Pinned message 3 of 3/ })).toBeTruthy()
  })

  it('opens the gallery and steps through it with the arrow keys', async () => {
    const user = userEvent.setup()
    render(<Chat05 />)
    const details = screen.getByRole('complementary', { name: 'Details' })
    await user.click(within(details).getByRole('button', { name: 'farm.png' }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByRole('heading').textContent).toContain('farm.png')
    await user.keyboard('{ArrowRight}')
    expect(within(dialog).getByRole('heading').textContent).toContain('slides-cover.png')
    await user.keyboard('{ArrowLeft}{ArrowLeft}')
    expect(within(dialog).getByRole('heading').textContent).toContain('lake-house.png')
  })

  it('sends, and lists files and pins in the panel', async () => {
    const user = userEvent.setup()
    const onSend = vi.fn()
    render(<Chat05 onSend={onSend} />)
    await user.type(screen.getByRole('textbox', { name: 'Message Iris' }), 'See you then{Enter}')
    expect(onSend).toHaveBeenCalledWith({ text: 'See you then', files: [] })
    expect(screen.getByText('See you then')).toBeTruthy()

    const details = screen.getByRole('complementary', { name: 'Details' })
    await user.click(within(details).getByRole('tab', { name: /Files/ }))
    expect(within(details).getByText('venue-contract.pdf')).toBeTruthy()
    await user.click(within(details).getByRole('tab', { name: /Pinned/ }))
    await user.click(within(details).getAllByRole('button', { name: 'Unpin' })[0] as HTMLElement)
    expect(screen.getByRole('button', { name: /^Pinned message/ }).textContent).not.toMatch(/of/)
  })
})
