import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { type Review, ReviewSummary } from './review-summary'

const reviews: Review[] = [
  {
    id: 'a',
    author: 'Ana',
    rating: 5,
    date: '2026-12-01',
    title: 'Great',
    body: 'Fits well.',
    verified: true,
    helpful: 4,
    photos: [{ src: '/a.png', alt: 'Front' }],
  },
  {
    id: 'b',
    author: 'Ben',
    rating: 2,
    date: '2026-12-10',
    body: 'x'.repeat(400),
    helpful: 9,
    reply: { author: 'The shop', body: 'Sorry to hear that.' },
  },
  { id: 'c', author: 'Cy', rating: 4, date: '2026-11-01', body: 'Good value.', verified: true },
]

const authors = () =>
  within(document.querySelector('[data-slot=review-summary-list]') as HTMLElement)
    .getAllByRole('listitem')
    .filter((li) => li.dataset.slot === 'review')
    .map((li) => li.querySelector('.font-medium')?.textContent)

describe('ReviewSummary', () => {
  it('summarizes the average, the count and a bar per star level', () => {
    render(<ReviewSummary reviews={reviews} />)
    screen.getByRole('heading', { name: 'Customer reviews' })
    expect(screen.getByText('3.7')).toBeTruthy()
    screen.getByRole('img', { name: '3.7 of 5 stars' })
    expect(screen.getByText('3 reviews')).toBeTruthy()
    screen.getByRole('button', { name: '5 stars: 1 review' })
    expect(screen.getByRole('button', { name: '1 star: 0 reviews' }).hasAttribute('disabled')).toBe(
      true,
    )
  })

  it('filters by a histogram bar and clears it again', async () => {
    const onFiltersChange = vi.fn()
    render(<ReviewSummary reviews={reviews} onFiltersChange={onFiltersChange} />)
    const bar = screen.getByRole('button', { name: '4 stars: 1 review' })
    await userEvent.click(bar)
    expect(bar.getAttribute('aria-pressed')).toBe('true')
    expect(onFiltersChange).toHaveBeenLastCalledWith({ stars: 4 })
    expect(authors()).toEqual(['Cy'])
    await userEvent.click(screen.getByRole('button', { name: '4 stars' }))
    expect(authors()).toHaveLength(3)
  })

  it('filters by photos and verified, and sorts', async () => {
    render(<ReviewSummary reviews={reviews} />)
    expect(authors()).toEqual(['Ben', 'Ana', 'Cy'])
    fireEvent.change(screen.getByLabelText('Sort by'), { target: { value: 'lowest' } })
    expect(authors()).toEqual(['Ben', 'Cy', 'Ana'])
    await userEvent.click(screen.getByRole('button', { name: 'Verified purchase' }))
    expect(authors()).toEqual(['Cy', 'Ana'])
    await userEvent.click(screen.getByRole('button', { name: 'With photos' }))
    expect(authors()).toEqual(['Ana'])
    expect(screen.getByRole('status').textContent).toBe('Showing 1 of 1')
  })

  it('follows controlled filters and sort', () => {
    render(<ReviewSummary reviews={reviews} filters={{ verified: true }} sort="helpful" />)
    expect(authors()).toEqual(['Ana', 'Cy'])
  })

  it('counts a helpful vote and takes it back', async () => {
    const onVote = vi.fn()
    render(<ReviewSummary reviews={reviews} onVote={onVote} />)
    const yes = screen.getAllByRole('button', { name: /Yes/ })[0] as HTMLElement
    expect(yes.textContent).toContain('(9)')
    await userEvent.click(yes)
    expect(yes.textContent).toContain('(10)')
    expect(yes.getAttribute('aria-pressed')).toBe('true')
    expect(onVote).toHaveBeenLastCalledWith('b', 'yes')
    await userEvent.click(yes)
    expect(yes.textContent).toContain('(9)')
    expect(onVote).toHaveBeenLastCalledWith('b', null)
  })

  it('offers "Read more" only where four lines cut the text, and shows the merchant reply', async () => {
    // jsdom does no layout: the long body measures taller than its clamp, the others do not.
    vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockImplementation(function (
      this: HTMLElement,
    ) {
      return (this.textContent?.length ?? 0) > 280 ? 200 : 40
    })
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(96)
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(private callback: () => void) {}
        observe() {
          this.callback()
        }
        disconnect() {}
      },
    )
    render(<ReviewSummary reviews={reviews} />)
    expect(screen.getAllByRole('button', { name: 'Read more' })).toHaveLength(1)
    const more = screen.getByRole('button', { name: 'Read more' })
    await userEvent.click(more)
    expect(more.getAttribute('aria-expanded')).toBe('true')
    expect(more.textContent).toBe('Show less')
    expect(screen.getByText('Response from The shop')).toBeTruthy()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('opens a photo in the lightbox', async () => {
    render(<ReviewSummary reviews={reviews} />)
    await userEvent.click(screen.getByRole('button', { name: 'Open photo 1: Front' }))
    screen.getByRole('dialog')
  })

  it('pages with load more, locally or from a server', async () => {
    const { rerender } = render(<ReviewSummary reviews={reviews} pageSize={2} />)
    expect(authors()).toHaveLength(2)
    await userEvent.click(screen.getByRole('button', { name: 'Load more reviews' }))
    expect(authors()).toHaveLength(3)
    expect(screen.queryByRole('button', { name: 'Load more reviews' })).toBeNull()

    const onLoadMore = vi.fn()
    rerender(<ReviewSummary reviews={reviews} onLoadMore={onLoadMore} hasMore total={40} />)
    await userEvent.click(screen.getByRole('button', { name: 'Load more reviews' }))
    expect(onLoadMore).toHaveBeenCalled()
    expect(screen.getByRole('status').textContent).toBe('Showing 3 of 40')
  })
})
