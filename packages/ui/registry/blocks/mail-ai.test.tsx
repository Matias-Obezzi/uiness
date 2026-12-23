import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { AiChat01, type AiChatRespond } from './ai-chat-01'
import { Mail01 } from './mail-01'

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
  vi.unstubAllGlobals()
})

const list = () => screen.getByRole('list', { name: 'Conversations' })
const rows = () => [...list().querySelectorAll<HTMLElement>('[data-thread]')]
const row = (text: string) => {
  const found = rows().find((r) => r.textContent?.includes(text))
  if (!found) throw new Error(`No row for ${text}`)
  return found
}

describe('Mail01', () => {
  it('counts unread mail per folder and opens a thread into the pane, marking it read', async () => {
    const user = userEvent.setup()
    const onReadChange = vi.fn()
    render(<Mail01 onReadChange={onReadChange} />)
    const inbox = within(screen.getByRole('navigation', { name: 'Folders' })).getByRole('button', {
      name: /Inbox/,
    })
    expect(inbox.textContent).toContain('3 unread')
    expect(inbox.getAttribute('aria-current')).toBe('page')
    expect(screen.getByText('Pick a conversation to read it.')).toBeTruthy()
    expect(screen.getByRole('separator')).toBeTruthy()

    await user.click(row('Offsite venue shortlist'))
    expect(onReadChange).toHaveBeenCalledWith(['t1'], true)
    const article = screen.getByRole('article', { name: 'Offsite venue shortlist' })
    expect(within(article).getByRole('list', { name: 'Attachments' }).textContent).toContain(
      'venues.pdf',
    )
    expect(inbox.textContent).toContain('2 unread')
  })

  it('moves with j and k, archives with e, replies with r and searches with /', async () => {
    const user = userEvent.setup()
    const onMove = vi.fn()
    const onReply = vi.fn()
    render(<Mail01 onMove={onMove} onReply={onReply} />)
    rows()[0]?.focus()
    await user.keyboard('j')
    expect(screen.getByRole('article', { name: 'Offsite venue shortlist' })).toBeTruthy()
    await user.keyboard('j')
    const second = row('Keyboard shortcuts spec')
    expect(document.activeElement).toBe(second)
    await user.keyboard('k')
    await user.keyboard('j')

    await user.keyboard('e')
    expect(onMove).toHaveBeenCalledWith(['t2'], 'archive')
    expect(rows().some((r) => r.textContent?.includes('Keyboard shortcuts spec'))).toBe(false)
    // The next thread opens in its place.
    expect(screen.getByRole('article', { name: 'Your invoice for November' })).toBeTruthy()
    // And takes the focus the archived row had.
    await waitFor(() => expect(document.activeElement).toBe(row('Your invoice for November')))

    await user.keyboard('r')
    const reply = screen.getByRole('textbox', { name: 'Reply' })
    expect(document.activeElement).toBe(reply)
    await user.type(reply, 'Thanks, paid.')
    await user.click(screen.getByRole('button', { name: 'Send' }))
    expect(onReply).toHaveBeenCalledWith('t3', 'Thanks, paid.')
    expect(screen.getByRole('article').textContent).toContain('Thanks, paid.')

    reply.blur()
    rows()[0]?.focus()
    await user.keyboard('/')
    expect(document.activeElement).toBe(screen.getByRole('searchbox', { name: 'Search mail' }))
    await user.keyboard('lunch')
    expect(rows().map((r) => r.textContent)).toEqual([expect.stringContaining('Lunch on Friday?')])
  })

  it('selects many and acts on them from the bulk toolbar', async () => {
    const user = userEvent.setup()
    const onMove = vi.fn()
    const onReadChange = vi.fn()
    render(<Mail01 onMove={onMove} onReadChange={onReadChange} />)
    await user.click(screen.getByRole('checkbox', { name: 'Select Lunch on Friday?' }))
    await user.click(screen.getByRole('checkbox', { name: 'Select Quarterly roadmap review' }))
    const toolbar = screen.getByRole('toolbar', { name: 'Selected conversations' })
    expect(toolbar.textContent).toContain('2 selected')
    expect(screen.getByRole('checkbox', { name: 'Select all' }).getAttribute('aria-checked')).toBe(
      'mixed',
    )
    await user.click(within(toolbar).getByRole('button', { name: 'Mark as read' }))
    expect(onReadChange).toHaveBeenCalledWith(['t5'], true)
    await user.click(within(toolbar).getByRole('button', { name: 'Delete' }))
    expect(onMove).toHaveBeenCalledWith(['t4', 't5'], 'trash')
    expect(screen.queryByRole('toolbar')).toBeNull()
    expect(rows()).toHaveLength(4)

    await user.click(screen.getByRole('button', { name: /^Trash/ }))
    expect(rows()).toHaveLength(2)
  })

  it('folds the folders to icons', async () => {
    const user = userEvent.setup()
    render(<Mail01 />)
    await user.click(screen.getByRole('button', { name: 'Collapse folders' }))
    const sent = screen.getByRole('button', { name: 'Sent' })
    expect(sent.getAttribute('title')).toBe('Sent')
    expect(screen.getByRole('button', { name: 'Expand folders' })).toBeTruthy()
  })

  it('becomes list then thread in a narrow container', async () => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(private cb: ResizeObserverCallback) {}
        observe() {
          this.cb(
            [{ contentRect: { width: 390 } } as ResizeObserverEntry],
            this as unknown as ResizeObserver,
          )
        }
        disconnect() {}
      },
    )
    const user = userEvent.setup()
    render(<Mail01 />)
    expect(screen.queryByRole('separator')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Collapse folders' })).toBeNull()
    await user.click(row('Lunch on Friday'))
    expect(screen.queryByRole('list', { name: 'Conversations' })).toBeNull()
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Lunch on Friday?' }))
    await user.click(screen.getByRole('button', { name: 'Back to conversations' }))
    expect(list()).toBeTruthy()
  })
})

/** A reply that streams at once, for tests. */
const instant: AiChatRespond = async function* () {
  yield { reasoning: 'Thinking it over.' }
  yield { text: 'Hello ' }
  yield { text: '**there**' }
}

describe('AiChat01', () => {
  it('keeps the default history in the right day groups just after midnight', () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 23, 0, 10))
    try {
      render(<AiChat01 />)
      const history = screen.getByRole('navigation', { name: 'Chat history' })
      expect(
        within(history)
          .getAllByRole('heading')
          .map((h) => h.textContent),
      ).toEqual(['Today', 'Yesterday', 'Previous 7 days', 'Older'])
    } finally {
      vi.useRealTimers()
    }
  })

  it('shows the history by day and a conversation with reasoning, citations and a tool call', async () => {
    const onToolDecision = vi.fn(() => 'Created 3 events')
    render(<AiChat01 onToolDecision={onToolDecision} />)
    const history = screen.getByRole('navigation', { name: 'Chat history' })
    expect(
      within(history)
        .getAllByRole('heading')
        .map((h) => h.textContent),
    ).toEqual(['Today', 'Yesterday', 'Previous 7 days', 'Older'])
    expect(
      within(history)
        .getByRole('button', { name: 'Team offsite in May' })
        .getAttribute('aria-current'),
    ).toBe('page')
    expect(screen.getByText('Thought for 6s')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Source 1: Running effective offsites' })).toBeTruthy()
    expect(screen.getByRole('button', { name: /^Model: Atlas,/ })).toBeTruthy()

    const ask = screen.getByRole('group', { name: 'Allow calendar.create_events?' })
    fireEvent.click(within(ask).getByRole('button', { name: 'Approve' }))
    expect(onToolDecision).toHaveBeenCalledWith(expect.objectContaining({ id: 'tc1' }), true)
    await waitFor(() => expect(screen.getByText('Created 3 events')).toBeTruthy())
  })

  it('starts a new chat from a suggestion and streams the reply in', async () => {
    const user = userEvent.setup()
    const onSend = vi.fn()
    render(<AiChat01 respond={instant} onSend={onSend} />)
    await user.click(screen.getAllByRole('button', { name: 'New chat' })[0] as HTMLElement)
    expect(screen.getByRole('heading', { name: 'What can I help with?' })).toBeTruthy()
    const suggestions = screen.getByRole('list', { name: 'Suggestions' })
    await user.click(within(suggestions).getAllByRole('button')[1] as HTMLElement)
    expect(onSend).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ text: 'Explain container queries with an example' }),
    )
    await waitFor(() => expect(screen.getByText('there').tagName).toBe('STRONG'))
    expect(
      within(screen.getByRole('navigation', { name: 'Chat history' })).getByRole('button', {
        name: 'Explain container queries with an example',
      }),
    ).toBeTruthy()
  })

  it('stops a reply with Stop', async () => {
    const user = userEvent.setup()
    let aborted = false
    const slow: AiChatRespond = async function* ({ signal }) {
      yield { text: 'Partial' }
      await new Promise<void>((resolve) =>
        signal.addEventListener('abort', () => {
          aborted = true
          resolve()
        }),
      )
      yield { text: ' never shown' }
    }
    render(<AiChat01 respond={slow} />)
    await user.type(screen.getByPlaceholderText('Ask anything…'), 'Hi{Enter}')
    await user.click(await screen.findByRole('button', { name: 'Stop' }))
    expect(aborted).toBe(true)
    await waitFor(() => expect(screen.getByRole('button', { name: 'Send' })).toBeTruthy())
    expect(screen.getByText('Partial')).toBeTruthy()
    expect(screen.queryByText(/never shown/)).toBeNull()
  })

  it('renames and deletes conversations from their menu', async () => {
    const user = userEvent.setup()
    const onRename = vi.fn()
    const onDelete = vi.fn()
    render(<AiChat01 onRename={onRename} onDelete={onDelete} />)
    await user.click(screen.getByRole('button', { name: 'Options for Container queries' }))
    await user.click(await screen.findByRole('menuitem', { name: 'Rename' }))
    const field = screen.getByRole('textbox', { name: 'Rename' })
    await act(async () => {
      await new Promise((resolve) => requestAnimationFrame(resolve))
    })
    await user.clear(field)
    await user.type(field, 'CSS notes{Enter}')
    expect(onRename).toHaveBeenCalledWith('c2', 'CSS notes')
    expect(screen.getByRole('button', { name: 'CSS notes' })).toBeTruthy()

    await user.click(screen.getByRole('button', { name: 'Options for CSS notes' }))
    await user.click(await screen.findByRole('menuitem', { name: 'Delete' }))
    expect(onDelete).toHaveBeenCalledWith('c2')
    expect(screen.queryByRole('button', { name: 'CSS notes' })).toBeNull()
  })
})
