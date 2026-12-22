import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { type AiCanvasRespond, AiChat02, changedLines } from './ai-chat-02'
import { AiChat03, type AiVoiceConverse } from './ai-chat-03'
import { type AgentRunner, AiChat04 } from './ai-chat-04'
import { AiChat05, type SupportRespond } from './ai-chat-05'

let reduced = false
beforeAll(() => {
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
  // jsdom has no canvas; the orb only needs a context that draws nothing.
  HTMLCanvasElement.prototype.getContext = (() => null) as never
})

afterEach(() => {
  reduced = false
})

describe('AiChat02', () => {
  it('marks the lines a version changed', () => {
    expect(changedLines(undefined, 'a\nb')).toEqual([])
    expect(changedLines('a\nb', 'a\nc\nb')).toEqual([2])
  })

  it('steps through versions and restores an old one as the newest', async () => {
    const user = userEvent.setup()
    const onVersion = vi.fn()
    render(<AiChat02 onVersion={onVersion} />)
    const canvas = screen.getByRole('region', { name: 'Canvas' })
    expect(within(canvas).getByText('Version 2 of 2')).toBeTruthy()
    expect(canvas.querySelectorAll('[data-highlighted]').length).toBeGreaterThan(0)
    expect(within(canvas).queryByRole('button', { name: 'Restore this version' })).toBeNull()

    await user.click(within(canvas).getByRole('button', { name: 'Previous version' }))
    expect(within(canvas).getByText('Version 1 of 2')).toBeTruthy()
    expect(canvas.querySelectorAll('[data-highlighted]').length).toBe(0)
    await user.click(within(canvas).getByRole('button', { name: 'Restore this version' }))
    expect(within(canvas).getByText('Version 3 of 3')).toBeTruthy()
    expect(onVersion).toHaveBeenCalledWith('use-debounce', expect.stringContaining('delay = 300)'))

    await user.click(within(canvas).getByRole('button', { name: 'Close canvas' }))
    expect(screen.queryByRole('region', { name: 'Canvas' })).toBeNull()
    await user.click(
      screen.getAllByRole('button', {
        name: 'Open useDebounce.ts in the canvas',
      })[0] as HTMLElement,
    )
    expect(
      within(screen.getByRole('region', { name: 'Canvas' })).getByText('Version 1 of 3'),
    ).toBeTruthy()
  })

  it('streams a new artifact into the canvas and saves it as a version', async () => {
    const user = userEvent.setup()
    const onVersion = vi.fn()
    const respond: AiCanvasRespond = async function* () {
      yield { text: 'Drafted it.' }
      yield { artifact: { id: 'doc', title: 'Plan', kind: 'document', content: '# Pl' } }
      yield {
        artifact: { id: 'doc', title: 'Plan', kind: 'document', content: '# Plan\n\nShip it' },
      }
    }
    render(<AiChat02 messages={[]} artifacts={[]} respond={respond} onVersion={onVersion} />)
    expect(screen.queryByRole('region', { name: 'Canvas' })).toBeNull()
    await user.type(screen.getByPlaceholderText('Ask anything…'), 'Write a plan{Enter}')
    const canvas = await screen.findByRole('region', { name: 'Canvas' })
    await waitFor(() => expect(within(canvas).getByText('Ship it')).toBeTruthy())
    expect(within(canvas).getByRole('heading', { name: 'Plan', level: 2 })).toBeTruthy()
    await waitFor(() => expect(onVersion).toHaveBeenCalledWith('doc', '# Plan\n\nShip it'))
    expect(screen.getByRole('button', { name: 'Open Plan in the canvas' }).textContent).toContain(
      'Version 1 of 1',
    )
  })
})

describe('AiChat03', () => {
  it('falls back to a sample without a microphone, shows captions and ends', async () => {
    const user = userEvent.setup()
    const onEnd = vi.fn()
    let finish = () => {}
    const converse: AiVoiceConverse = async function* ({ microphone, signal }) {
      expect(microphone).toBeNull()
      yield { state: 'listening', you: 'Hello ' }
      yield { you: 'there' }
      yield { state: 'speaking', assistant: 'Hi!', level: 0.7 }
      await new Promise<void>((resolve) => {
        finish = resolve
        signal.addEventListener('abort', () => resolve())
      })
    }
    render(<AiChat03 converse={converse} onEnd={onEnd} />)
    expect(screen.getByRole('status').textContent).toBe('Press start and say something.')
    await user.click(screen.getByRole('button', { name: 'Start talking' }))
    expect(
      await screen.findByText('No microphone, so this plays a sample conversation.'),
    ).toBeTruthy()
    await waitFor(() => expect(screen.getByRole('img').dataset.state).toBe('speaking'))
    expect(screen.getByRole('status').textContent).toBe('Speaking…')
    expect(screen.getByText('Hi!')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Mute' }).hasAttribute('disabled')).toBe(true)

    await user.click(screen.getByRole('button', { name: 'Captions' }))
    expect(screen.queryByText('Hi!')).toBeNull()
    await user.click(screen.getByRole('button', { name: 'End' }))
    finish()
    expect(onEnd).toHaveBeenCalledWith([
      expect.objectContaining({ role: 'user', text: 'Hello there' }),
      expect.objectContaining({ role: 'assistant', text: 'Hi!' }),
    ])
    expect(screen.getByRole('button', { name: 'Start talking' })).toBeTruthy()
  })

  it('reads the microphone while listening, mutes its tracks, and stops them at the end', async () => {
    const user = userEvent.setup()
    const track = { enabled: true, stop: vi.fn() }
    const stream = { getTracks: () => [track], getAudioTracks: () => [track] }
    vi.stubGlobal('navigator', {
      ...navigator,
      mediaDevices: { getUserMedia: vi.fn(async () => stream) },
    })
    const onStart = vi.fn()
    const converse: AiVoiceConverse = async function* ({ signal }) {
      yield { state: 'listening' }
      await new Promise((resolve) => signal.addEventListener('abort', resolve))
    }
    render(<AiChat03 converse={converse} onStart={onStart} />)
    await user.click(screen.getByRole('button', { name: 'Start talking' }))
    await waitFor(() => expect(onStart).toHaveBeenCalledWith(stream))
    const mute = screen.getByRole('button', { name: 'Mute' })
    await user.click(mute)
    expect(mute.getAttribute('aria-pressed')).toBe('true')
    expect(track.enabled).toBe(false)
    expect(screen.getByRole('status').textContent).toBe('Your microphone is off.')
    await user.click(screen.getByRole('button', { name: 'End' }))
    expect(track.stop).toHaveBeenCalled()
    vi.unstubAllGlobals()
  })

  it('is a still orb with reduced motion', () => {
    reduced = true
    render(<AiChat03 />)
    expect(screen.getByRole('img').querySelector('[data-slot=voice-orb-still]')).toBeTruthy()
  })
})

describe('AiChat04', () => {
  it('shows a finished run with timed steps that fold open to their sources', async () => {
    const user = userEvent.setup()
    render(<AiChat04 />)
    expect(screen.getByText(/Done in 18s/)).toBeTruthy()
    const steps = screen.getByRole('list', { name: 'Steps' })
    expect(within(steps).getAllByRole('listitem')).toHaveLength(6)
    expect(within(steps).getByText('2.3s')).toBeTruthy()
    const search = within(steps).getByRole('button', { name: /Searching for/ })
    expect(search.getAttribute('aria-expanded')).toBe('false')
    await user.click(search)
    expect(search.getAttribute('aria-expanded')).toBe('true')
    expect(within(steps).getAllByRole('link', { name: /Zustand: getting started/ }).length).toBe(1)
    expect(screen.getByRole('complementary', { name: 'Sources' }).textContent).toContain('4')
  })

  it('runs a task live, then stops the next one and marks its open step failed', async () => {
    const user = userEvent.setup()
    const onSend = vi.fn()
    const agent: AgentRunner = async function* ({ task, signal }) {
      yield { step: { id: 'a', kind: 'search', title: 'Searching', status: 'running' } }
      if (task === 'Slow') {
        await new Promise((resolve) => signal.addEventListener('abort', resolve))
        return
      }
      yield { step: { id: 'a', status: 'done' } }
      yield { text: 'All **done**' }
    }
    render(<AiChat04 runs={[]} agent={agent} onSend={onSend} />)
    const field = screen.getByPlaceholderText('Give the agent a task…')
    await user.type(field, 'Find it{Enter}')
    await waitFor(() => expect(screen.getByText('done').tagName).toBe('STRONG'))
    expect(onSend).toHaveBeenCalledWith(expect.objectContaining({ text: 'Find it' }))
    expect(screen.getByRole('list', { name: 'Steps' }).textContent).toContain('Searching, done')

    await user.type(field, 'Slow{Enter}')
    await user.click(await screen.findByRole('button', { name: 'Stop' }))
    await waitFor(() => expect(screen.getByText(/Stopped after/)).toBeTruthy())
    const slow = screen.getByRole('article', { name: 'Slow' })
    expect(slow.textContent).toContain('Searching, failed')
  })
})

describe('AiChat05', () => {
  const instant: SupportRespond = async function* ({ agent }) {
    yield agent ? `Hi from ${agent.name}` : 'Try Settings.'
  }

  it('counts the greeting as unread, opens into a dialog and answers a suggestion', async () => {
    const user = userEvent.setup()
    const onSend = vi.fn()
    render(<AiChat05 respond={instant} onSend={onSend} />)
    const launcher = screen.getByRole('button', { name: 'Open chat, 1 unread' })
    expect(launcher.getAttribute('aria-expanded')).toBe('false')
    expect(screen.getByText(/I can answer questions/)).toBeTruthy()

    await user.click(launcher)
    const dialog = screen.getByRole('dialog', { name: 'Help' })
    await act(async () => {
      await new Promise((resolve) => requestAnimationFrame(resolve))
    })
    expect(document.activeElement).toBe(within(dialog).getByRole('textbox'))
    await user.click(within(dialog).getByRole('button', { name: 'Where is my order?' }))
    expect(onSend).toHaveBeenCalledWith('Where is my order?', null)
    expect(await within(dialog).findByText('Try Settings.')).toBeTruthy()
    expect(within(dialog).queryByRole('list', { name: 'Suggested questions' })).toBeNull()

    fireEvent.keyDown(within(dialog).getByRole('textbox'), { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Open chat' }))
  })

  it('hands the conversation to a person who joins and replies', async () => {
    const user = userEvent.setup()
    const onHandoff = vi.fn(async () => ({ id: 'sam', name: 'Sam Lee', role: 'Billing' }))
    render(<AiChat05 respond={instant} onHandoff={onHandoff} />)
    await user.click(screen.getByRole('button', { name: /Open chat/ }))
    await user.click(screen.getByRole('button', { name: 'Talk to a person' }))
    expect(onHandoff).toHaveBeenCalled()
    const dialog = await screen.findByRole('dialog', { name: 'Sam Lee' })
    expect(within(dialog).getByText('Sam Lee joined the chat')).toBeTruthy()
    expect(await within(dialog).findByText('Hi from Sam Lee')).toBeTruthy()
    expect(within(dialog).queryByRole('button', { name: 'Talk to a person' })).toBeNull()
  })
})
