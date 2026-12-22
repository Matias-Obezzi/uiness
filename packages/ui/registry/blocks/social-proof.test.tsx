import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { Footer02 } from './footer-02'
import { Testimonials03 } from './testimonials-03'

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

describe('Testimonials03', () => {
  const testimonials = [
    { quote: 'One', name: 'Ana Ruiz', rating: 5, source: { kind: 'social' as const, label: 'X' } },
    { quote: 'Two', name: 'Ben Ode', video: { poster: '/p.png', alt: 'Ben talking' } },
    { quote: 'Three', name: 'Cy Lam', source: { kind: 'email' as const, label: 'Email' } },
  ]

  it('shows the score and reads every quote once per layout, copies hidden', () => {
    render(<Testimonials03 testimonials={testimonials} />)
    expect(screen.getByRole('region', { name: /never looked back/ })).toBeTruthy()
    expect(screen.getByRole('img', { name: '4.9 out of 5 stars' })).toBeTruthy()
    expect(screen.getByText('from 2,000+ reviews')).toBeTruthy()
    // jsdom applies no container queries, so all three layouts (1, 3 and 4 columns) show.
    const lists = screen.getAllByRole('list', { name: 'Reviews' })
    expect(lists).toHaveLength(3)
    for (const list of lists) {
      const items = within(list).getAllByRole('listitem')
      expect(items.map((item) => item.querySelector('blockquote')?.textContent)).toEqual(
        expect.arrayContaining(['“One”', '“Two”', '“Three”']),
      )
      expect(items).toHaveLength(3)
      expect(within(list).getByRole('img', { name: 'Ben talking' })).toBeTruthy()
    }
    // The marquee copies exist for the loop but stay out of the accessibility tree.
    // One readable group per column: 1 + 3 + 4.
    expect(document.querySelectorAll('[data-slot=marquee-group]:not([aria-hidden])').length).toBe(8)
  })

  it('pauses and plays with its button', async () => {
    const user = userEvent.setup()
    render(<Testimonials03 testimonials={testimonials} score={null} />)
    expect(screen.queryByText('from 2,000+ reviews')).toBeNull()
    const wall = screen.getAllByRole('list')[0]?.parentElement?.parentElement as HTMLElement
    expect(wall.hasAttribute('data-paused')).toBe(false)
    await user.click(screen.getByRole('button', { name: 'Pause the reviews' }))
    expect(wall.hasAttribute('data-paused')).toBe(true)
    await user.click(screen.getByRole('button', { name: 'Play the reviews' }))
    expect(wall.hasAttribute('data-paused')).toBe(false)
  })
})

describe('Footer02', () => {
  it('renders the links, socials and a wordmark split into letters for the eye only', () => {
    render(<Footer02 brand={{ name: 'Harbor', legalName: 'Harbor Labs' }} copyright="© Harbor" />)
    const footer = screen.getByRole('contentinfo')
    expect(footer.className).toContain('sticky')
    const nav = within(footer).getByRole('navigation', { name: 'Footer' })
    expect(within(nav).getByRole('link', { name: 'Pricing' })).toBeTruthy()
    expect(within(footer).getByRole('link', { name: 'GitHub' })).toBeTruthy()
    const word = footer.querySelector('[data-slot=footer-02-wordmark]') as HTMLElement
    expect(word.closest('[aria-hidden=true]')).toBeTruthy()
    expect(Array.from(word.children).map((c) => c.textContent)).toEqual([
      'H',
      'a',
      'r',
      'b',
      'o',
      'r',
    ])
    // Without IntersectionObserver the letters are already in place.
    expect((word.children[0] as HTMLElement).style.translate).toBe('')
  })

  it('subscribes and thanks in place, or shows the error', async () => {
    const user = userEvent.setup()
    const onSubscribe = vi.fn()
    const { unmount } = render(<Footer02 onSubscribe={onSubscribe} />)
    await user.type(screen.getByLabelText('Email address'), ' ada@example.com {Enter}')
    expect(onSubscribe).toHaveBeenCalledWith('ada@example.com')
    expect(await screen.findByText(/You are on the list/)).toBeTruthy()
    unmount()

    render(<Footer02 onSubscribe={() => Promise.reject(new Error('no'))} />)
    await user.type(screen.getByLabelText('Email address'), 'ada@example.com{Enter}')
    expect((await screen.findByRole('alert')).textContent).toContain('did not go through')
  })

  it('scrolls back to the top and moves focus up', async () => {
    const user = userEvent.setup()
    const scrollTo = vi.fn()
    window.scrollTo = scrollTo as typeof window.scrollTo
    render(<Footer02 newsletter={null} />)
    await user.click(screen.getByRole('button', { name: /Back to top/ }))
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' })
    expect(document.activeElement).toBe(document.body)
    expect(document.body.getAttribute('tabindex')).toBe('-1')
  })
})
