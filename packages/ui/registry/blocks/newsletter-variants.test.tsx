import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { Newsletter02 } from './newsletter-02'
import { Newsletter03 } from './newsletter-03'
import { Newsletter04 } from './newsletter-04'
import { Newsletter05 } from './newsletter-05'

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
})

afterEach(() => {
  reduce = false
  localStorage.clear()
})

describe('Newsletter02', () => {
  it('checks the address, then morphs the pill into the thank you', async () => {
    const user = userEvent.setup()
    const onSubscribe = vi.fn()
    render(<Newsletter02 onSubscribe={onSubscribe} />)
    const heading = screen.getByRole('heading', { level: 2 })
    expect(screen.getByRole('region', { name: heading.textContent ?? '' })).toBeTruthy()
    const field = screen.getByLabelText('Email address')
    await user.type(field, 'nope{Enter}')
    expect(screen.getByRole('alert').textContent).toMatch(/Enter an email address/)
    expect(field.getAttribute('aria-invalid')).toBe('true')
    expect(onSubscribe).not.toHaveBeenCalled()

    await user.clear(field)
    await user.type(field, ' ada@example.com {Enter}')
    expect(onSubscribe).toHaveBeenCalledWith('ada@example.com')
    const pill = document.querySelector('[data-slot=newsletter-pill]') as HTMLElement
    expect(pill.dataset.state).toBe('done')
    expect(within(pill).getByText('You’re in. See you Sunday.')).toBeTruthy()
    expect(screen.getByText(/confirmation link to ada@example.com/)).toBeTruthy()
    const again = screen.getByRole('button', { name: 'Use another address' })
    expect(document.activeElement).toBe(again)
    await user.click(again)
    expect((screen.getByLabelText('Email address') as HTMLInputElement).value).toBe('')
  })

  it('shows the error from a failed subscribe and still works with reduced motion', async () => {
    reduce = true
    const user = userEvent.setup()
    render(<Newsletter02 onSubscribe={() => Promise.reject(new Error('List is closed.'))} />)
    await user.type(screen.getByLabelText('Email address'), 'ada@example.com{Enter}')
    expect((await screen.findByRole('alert')).textContent).toBe('List is closed.')
  })
})

describe('Newsletter03', () => {
  it('previews the digest from the picked topics and frequency', async () => {
    const user = userEvent.setup()
    render(<Newsletter03 />)
    const preview = screen.getByRole('figure', { name: 'Your digest' })
    expect(within(preview).getByText('Your weekly digest')).toBeTruthy()
    expect(
      within(preview)
        .getAllByRole('listitem')
        .map((li) => li.firstChild?.textContent),
    ).toEqual(['Design', 'Engineering'])
    await user.click(screen.getByRole('button', { name: 'AI' }))
    await user.click(screen.getByRole('radio', { name: 'Daily' }))
    expect(within(preview).getByText('Your daily digest')).toBeTruthy()
    expect(within(preview).getAllByRole('listitem')).toHaveLength(3)
    expect(within(preview).getByText(/About 22 emails a month, 8 min each/)).toBeTruthy()
  })

  it('asks for a topic and an address before subscribing, then sends the choices', async () => {
    const user = userEvent.setup()
    const onSubscribe = vi.fn()
    render(<Newsletter03 defaultTopics={[]} onSubscribe={onSubscribe} />)
    expect(screen.getByText(/Pick a topic to see your digest/)).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Subscribe' }))
    const alerts = screen.getAllByRole('alert').map((a) => a.textContent)
    expect(alerts).toEqual(['Pick at least one topic.', expect.stringMatching(/Enter an email/)])
    expect(onSubscribe).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'Tools' }))
    await user.type(screen.getByLabelText('Email address'), 'ada@example.com{Enter}')
    expect(onSubscribe).toHaveBeenCalledWith({
      email: 'ada@example.com',
      topics: ['tools'],
      frequency: 'weekly',
    })
    expect(screen.getByText('You’re subscribed')).toBeTruthy()
    expect(document.querySelector('[data-slot=newsletter-stamp]')).toBeTruthy()
    const edit = screen.getByRole('button', { name: 'Change preferences' })
    expect(document.activeElement).toBe(edit)
    await user.click(edit)
    // The choices are kept for editing.
    expect(screen.getByRole('button', { name: 'Tools' }).getAttribute('aria-pressed')).toBe('true')
    expect(document.activeElement).toBe(screen.getByLabelText('Email address'))
  })
})

describe('Newsletter04', () => {
  it('brings up the cover of an archived issue and subscribes', async () => {
    const user = userEvent.setup()
    const onSelectIssue = vi.fn()
    render(<Newsletter04 onSelectIssue={onSelectIssue} />)
    const cover = () => document.querySelector('[data-slot=newsletter-cover]') as HTMLElement
    expect(within(cover()).getByText('The city after dark')).toBeTruthy()
    const archive = screen.getByRole('heading', { name: 'Archive' })
      .nextElementSibling as HTMLElement
    const slow = within(archive).getByRole('button', { name: /Slow software/ })
    await user.click(slow)
    expect(slow.getAttribute('aria-pressed')).toBe('true')
    expect(within(cover()).getByText('Slow software')).toBeTruthy()
    expect(onSelectIssue).toHaveBeenCalledWith(expect.objectContaining({ number: 41 }))

    await user.click(screen.getByRole('button', { name: 'Get the next issue' }))
    expect(screen.getByRole('alert')).toBeTruthy()
    await user.type(screen.getByLabelText('Email address'), 'ada@example.com{Enter}')
    expect(await screen.findByText(/The next issue goes to ada@example.com/)).toBeTruthy()
  })
})

describe('Newsletter05', () => {
  const card = () => document.querySelector('[data-slot=newsletter-floating-card]') as HTMLElement

  it('shows the card, opens the sample and comes back to the form to subscribe', async () => {
    const user = userEvent.setup()
    const onSubscribe = vi.fn()
    render(<Newsletter05 onSubscribe={onSubscribe} />)
    // Without IntersectionObserver the reader counts as having scrolled there.
    expect(card().dataset.state).toBe('open')
    expect(screen.getByRole('complementary', { name: /Get the next one by email/ })).toBeTruthy()

    await user.click(screen.getByRole('button', { name: 'Read a sample issue' }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText('The two-minute rule', { exact: false })).toBeTruthy()
    await user.click(within(dialog).getByRole('button', { name: 'Subscribe' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.activeElement).toBe(screen.getByLabelText('Email address'))

    await user.keyboard('bad{Enter}')
    expect(screen.getByRole('alert')).toBeTruthy()
    await user.clear(screen.getByLabelText('Email address'))
    await user.type(screen.getByLabelText('Email address'), 'ada@example.com{Enter}')
    expect(onSubscribe).toHaveBeenCalledWith('ada@example.com')
    expect(screen.getByText('Thanks for subscribing')).toBeTruthy()
    expect(localStorage.getItem('newsletter-05')).toBe('1')
  })

  it('remembers a dismissal, and Escape closes it too', async () => {
    const user = userEvent.setup()
    const onDismiss = vi.fn()
    const { unmount } = render(<Newsletter05 onDismiss={onDismiss}>Page</Newsletter05>)
    await user.click(screen.getByLabelText('Email address'))
    await user.keyboard('{Escape}')
    expect(card().dataset.state).toBe('closed')
    expect(onDismiss).toHaveBeenCalled()
    expect(document.activeElement).toBe(document.querySelector('[data-slot=block-newsletter-05]'))
    unmount()

    render(<Newsletter05>Page</Newsletter05>)
    expect(card().dataset.state).toBe('closed')
  })

  it('forgets with storageKey null', async () => {
    const user = userEvent.setup()
    const { unmount } = render(<Newsletter05 storageKey={null}>Page</Newsletter05>)
    await user.click(screen.getByRole('button', { name: 'Close' }))
    expect(card().dataset.state).toBe('closed')
    unmount()
    render(<Newsletter05 storageKey={null}>Page</Newsletter05>)
    expect(card().dataset.state).toBe('open')
  })
})
