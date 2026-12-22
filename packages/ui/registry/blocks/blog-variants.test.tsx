import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, describe, expect, it } from 'vitest'
import { Blog02, rankMostRead } from './blog-02'
import { Blog03, Blog03Note, readingMinutes, textOf } from './blog-03'
import { Blog04, groupByYear } from './blog-04'
import { Blog05 } from './blog-05'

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
  Element.prototype.scrollIntoView ??= () => {}
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver
  globalThis.IntersectionObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return []
    }
  } as unknown as typeof IntersectionObserver
})

describe('Blog02', () => {
  const story = (slug: string, reads?: number, lead?: boolean) => ({
    slug,
    title: `Story ${slug}`,
    dek: 'dek',
    category: 'News',
    href: `#${slug}`,
    author: 'A',
    date: '2026-10-01',
    reads,
    lead,
  })

  it('ranks the most read stories and skips those without a count', () => {
    const ranked = rankMostRead([story('a', 5), story('b'), story('c', 50), story('d', 20)], 2)
    expect(ranked.map((s) => s.slug)).toEqual(['c', 'd'])
  })

  it('leads with the lead story, lists four more and numbers the most read', () => {
    render(
      <Blog02
        ticker={false}
        mostRead={3}
        stories={[
          story('a', 10),
          story('b', 30, true),
          story('c', 20),
          story('d'),
          story('e', 5),
          story('f'),
          story('g'),
        ]}
      />,
    )
    const region = screen.getByRole('region', { name: 'The Weekly Ledger' })
    const lead = within(region).getAllByRole('article')[0] as HTMLElement
    expect(within(lead).getByRole('link').textContent).toBe('Story b')
    const popular = screen.getByRole('complementary', { name: 'Most read' })
    expect(
      within(popular)
        .getAllByRole('link')
        .map((a) => a.textContent),
    ).toEqual(['Story b', 'Story c', 'Story a'])
    // Lead plus four in the row; the seventh story is left out.
    expect(within(region).getAllByRole('article')).toHaveLength(5)
    expect(screen.queryByText('Story g')).toBeNull()
  })

  it('hides the ticker from screen readers, since its headlines are already links', () => {
    const { container } = render(<Blog02 />)
    expect(container.querySelector('[data-slot=marquee]')?.getAttribute('aria-hidden')).toBe('true')
  })
})

describe('Blog03', () => {
  it('counts the words of a React tree for the reading time', () => {
    const text = textOf(
      <>
        <p>
          one two <b>three</b>
          <Blog03Note id="x" />
        </p>
        {['four', 5]}
      </>,
    )
    expect(text.split(/\s+/).filter(Boolean)).toEqual(['one', 'two', 'three', 'four', '5'])
    expect(readingMinutes('word '.repeat(690))).toBe(3)
    expect(readingMinutes('')).toBe(1)
  })

  it('shows an estimated reading time unless one is given', () => {
    const { rerender } = render(<Blog03 />)
    expect(screen.getByText('1 min read')).toBeTruthy()
    rerender(<Blog03 readingTime={12} />)
    expect(screen.getByText('12 min read')).toBeTruthy()
  })

  it('marks the section being read and moves focus to a heading from the contents', async () => {
    render(<Blog03 />)
    const nav = screen.getAllByRole('navigation', { name: 'On this page' })[1] as HTMLElement
    const links = within(nav).getAllByRole('link')
    expect(links).toHaveLength(4)
    // Nothing is laid out in jsdom, so every heading is above the reading line: the last wins.
    expect(links[3]?.getAttribute('aria-current')).toBe('location')
    await userEvent.click(links[1] as HTMLElement)
    expect(document.activeElement?.textContent).toBe('Design for the skim first')
    expect(links[1]?.getAttribute('aria-current')).toBe('location')
  })

  it('opens a footnote in a popover and lists every note at the end', async () => {
    render(<Blog03 />)
    await userEvent.click(screen.getByRole('button', { name: 'Note 2' }))
    expect(screen.getByRole('dialog').textContent).toContain('F-shaped')
    const notes = screen.getByRole('region', { name: 'Notes' })
    expect(within(notes).getAllByRole('listitem')).toHaveLength(3)
    expect(
      within(notes).getAllByRole('link', { name: 'Back to text' })[1]?.getAttribute('href'),
    ).toMatch(/-ref-skim$/)
  })

  it('builds share links from the given address', () => {
    render(<Blog03 shareUrl="https://example.com/post" />)
    const x = screen.getAllByRole('link', { name: 'X' })[0] as HTMLAnchorElement
    expect(x.href).toContain(encodeURIComponent('https://example.com/post'))
    expect(screen.getAllByRole('link', { name: 'Email' })[0]?.getAttribute('href')).toMatch(
      /^mailto:/,
    )
  })
})

describe('Blog04', () => {
  const posts = [
    { slug: 'a', title: 'Café notes', href: '#a', date: '2025-03-01', category: 'note' },
    { slug: 'b', title: 'Big essay', href: '#b', date: '2026-01-10', category: 'essay' },
    { slug: 'c', title: 'Small essay', href: '#c', date: '2025-11-02', category: 'essay' },
  ]

  it('groups by year, newest first, and matches words without accents', () => {
    expect(groupByYear(posts).map((g) => [g.year, g.items.map((p) => p.slug)])).toEqual([
      ['2026', ['b']],
      ['2025', ['c', 'a']],
    ])
    expect(groupByYear(posts, 'cafe')[0]?.items[0]?.slug).toBe('a')
    expect(groupByYear(posts, 'essay small').flatMap((g) => g.items.map((p) => p.slug))).toEqual([
      'c',
    ])
  })

  it('filters as you type and says how many posts are left', async () => {
    render(<Blog04 posts={posts} />)
    expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual([
      '2026',
      '2025',
    ])
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search posts' }), 'essay')
    expect(screen.getAllByRole('link', { name: /essay/i })).toHaveLength(2)
    expect(screen.getByText('2 posts', { selector: '[aria-live]' })).toBeTruthy()
    await userEvent.clear(screen.getByRole('searchbox'))
    await userEvent.type(screen.getByRole('searchbox'), 'nothing here')
    expect(screen.getByText('Nothing matches that search.')).toBeTruthy()
  })

  it('jumps to a year and focuses its heading', async () => {
    render(<Blog04 posts={posts} />)
    const years = screen.getByRole('navigation', { name: 'Years' })
    await userEvent.click(within(years).getByRole('link', { name: '2025' }))
    expect(document.activeElement?.textContent).toBe('2025')
  })
})

describe('Blog05', () => {
  it('follows and unfollows, counting the reader in', async () => {
    const changes: boolean[] = []
    reduced = true
    render(<Blog05 onFollowChange={(f) => changes.push(f)} />)
    const button = screen.getByRole('button', { name: /Follow/ })
    expect(button.getAttribute('aria-pressed')).toBe('false')
    await userEvent.click(button)
    expect(button.getAttribute('aria-pressed')).toBe('true')
    expect(button.textContent).toContain('Following')
    await userEvent.click(button)
    expect(changes).toEqual([true, false])
    reduced = false
  })

  it('sorts the wall by likes', async () => {
    render(<Blog05 />)
    const titles = () => screen.getAllByRole('heading', { level: 4 }).map((h) => h.textContent)
    expect(titles()[0]).toBe('A day on tram 28')
    await userEvent.click(screen.getByRole('radio', { name: 'Most liked' }))
    expect(titles()[0]).toBe('Morning markets, photographed')
  })

  it('keeps every excerpt readable to screen readers once', () => {
    render(<Blog05 />)
    expect(
      screen
        .getAllByText('Twelve markets, twelve mornings, before the crowds.')
        .filter((el) => !el.closest('[aria-hidden]')),
    ).toHaveLength(1)
  })
})
