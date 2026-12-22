import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { Search01 } from './search-01'
import { Search02 } from './search-02'
import { Search03 } from './search-03'
import { Search04 } from './search-04'
import { Search05 } from './search-05'

beforeAll(() => {
  window.matchMedia = ((query: string) => ({
    matches: query.includes('reduce'),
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
})

describe('Search01', () => {
  it('offers a correction, marks matches and shows sitelinks on the first result', async () => {
    const onSearch = vi.fn()
    render(<Search01 onSearch={onSearch} />)
    expect(screen.getByText('About 8 results')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Best for mud' })).toBeTruthy()
    expect(document.querySelectorAll('mark').length).toBeGreaterThan(0)
    await userEvent.click(screen.getByRole('button', { name: 'trail running shoes' }))
    expect(onSearch).toHaveBeenCalledWith('trail running shoes')
    expect(screen.queryByText('Did you mean:')).toBeNull()
  })

  it('suggests as you type and picks a suggestion with the keyboard', async () => {
    const onSearch = vi.fn()
    render(<Search01 defaultQuery="" onSearch={onSearch} />)
    const field = screen.getByRole('combobox')
    await userEvent.type(field, 'vest')
    expect(field.getAttribute('aria-expanded')).toBe('true')
    expect(screen.getByRole('option', { name: 'trail running vest' })).toBeTruthy()
    await userEvent.keyboard('{ArrowDown}{Enter}')
    expect(onSearch).toHaveBeenCalledWith('trail running vest')
    expect(field.getAttribute('aria-expanded')).toBe('false')
  })

  it('pages through results and filters the news tab', async () => {
    render(<Search01 defaultQuery="trail" />)
    expect(screen.getAllByRole('article')).toHaveLength(4)
    await userEvent.click(
      screen.getAllByRole('button', { name: 'Go to next page' })[0] as HTMLElement,
    )
    expect(screen.queryByRole('link', { name: 'Best for mud' })).toBeNull()
    await userEvent.click(screen.getByRole('tab', { name: 'News' }))
    expect(screen.getByText('About 3 results')).toBeTruthy()
  })
})

describe('Search02', () => {
  it('counts each facet against the other filters and removes filters by chip', async () => {
    render(<Search02 delay={0} />)
    expect(screen.getByText('16 results')).toBeTruthy()
    const filters = screen.getByRole('complementary', { name: 'Filters' })
    await userEvent.click(within(filters).getByRole('checkbox', { name: /Shoes/ }))
    expect(screen.getByText('4 results')).toBeTruthy()
    // Only two Shoes are Stride, so the brand count follows the category.
    expect(within(filters).getByText('Stride').parentElement?.textContent).toMatch(/Stride2$/)
    await userEvent.click(screen.getByRole('button', { name: 'Remove Shoes' }))
    expect(screen.getByText('16 results')).toBeTruthy()
  })

  it('offers the filters worth dropping when nothing matches', async () => {
    render(<Search02 delay={0} />)
    const filters = screen.getByRole('complementary', { name: 'Filters' })
    await userEvent.click(within(filters).getByRole('checkbox', { name: /Bags/ }))
    await userEvent.type(screen.getByRole('searchbox'), 'merino')
    expect(screen.getByText('No products match')).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Without Bags (1)' }))
    expect(screen.getByText('1 result')).toBeTruthy()
  })

  it('shows skeletons while results load and sorts by price', async () => {
    render(<Search02 delay={50} />)
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'tee' } })
    expect(screen.getByRole('list', { name: 'Loading results' })).toBeTruthy()
    await waitFor(() => expect(screen.queryByRole('list', { name: 'Loading results' })).toBeNull())
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: '' } })
    await waitFor(() => expect(screen.getByText('16 results')).toBeTruthy())
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Sort by' }), 'price-asc')
    await waitFor(() => expect(screen.getAllByRole('link')[0]?.textContent).toMatch(/Tech Tank/))
  })
})

describe('Search03', () => {
  it('groups instant results and drives the preview with the arrow keys', async () => {
    const onOpen = vi.fn()
    render(<Search03 onOpen={onOpen} />)
    const field = screen.getByRole('combobox')
    expect(screen.getByRole('group', { name: 'Guides' })).toBeTruthy()
    const preview = screen.getByRole('complementary', { name: 'Preview' })
    expect(within(preview).getByRole('heading').textContent).toBe('Installation')
    field.focus()
    await userEvent.keyboard('{ArrowDown}')
    expect(within(preview).getByRole('heading').textContent).toBe('CSS variables')
    expect(field.getAttribute('aria-activedescendant')).toBe(
      screen.getByRole('option', { selected: true }).id,
    )
    await userEvent.keyboard('{Enter}')
    expect(onOpen).toHaveBeenCalledWith(expect.objectContaining({ id: 'theming' }))
  })

  it('filters by section and offers popular searches when nothing matches', async () => {
    render(<Search03 />)
    await userEvent.click(screen.getByRole('radio', { name: 'API' }))
    expect(screen.getByRole('option').textContent).toMatch(/useTheme/)
    await userEvent.clear(screen.getByRole('combobox'))
    await userEvent.type(screen.getByRole('combobox'), 'zzz')
    expect(screen.getByText('Nothing found for “zzz”')).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'dialog' }))
    expect(screen.getAllByRole('option').length).toBe(2)
  })
})

describe('Search04', () => {
  beforeAll(() => {
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, value: 400 })
    Object.defineProperty(HTMLElement.prototype, 'clientHeight', { configurable: true, value: 300 })
  })

  it('syncs pins with the list and narrows to the area after the map moves', async () => {
    const onAreaSearch = vi.fn()
    render(<Search04 onAreaSearch={onAreaSearch} />)
    expect(screen.getByText('8 stays')).toBeTruthy()
    const card = document.querySelector('li[id$="-1"]') as HTMLElement
    fireEvent.mouseEnter(card)
    expect(card.hasAttribute('data-active')).toBe(true)
    const pin = screen.getByRole('button', { name: /Rooftop studio/ })
    expect(pin.querySelector('[data-active]')).toBeTruthy()
    fireEvent.mouseLeave(card)

    await userEvent.click(screen.getByRole('button', { name: /Old town duplex/ }))
    expect(screen.getByText('Baixa · $189 / night')).toBeTruthy()

    expect(screen.queryByRole('button', { name: 'Search this area' })).toBeNull()
    fireEvent.keyDown(screen.getByRole('region', { name: 'Map' }), { key: '+' })
    fireEvent.keyDown(screen.getByRole('region', { name: 'Map' }), { key: '+' })
    // The map's overlay layer lets drags through with pointer-events, which user-event refuses.
    fireEvent.click(screen.getByRole('button', { name: 'Search this area' }))
    expect(onAreaSearch).toHaveBeenCalledWith(
      expect.objectContaining({ west: expect.any(Number), north: expect.any(Number) }),
    )
    expect(screen.queryByText('8 stays')).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Show all' }))
    expect(screen.getByText('8 stays')).toBeTruthy()
  })
})

describe('Search05', () => {
  it('answers with citations that light up their source, then follows up', async () => {
    const ask = vi.fn((q: string) => ({
      text: `About ${q}: it works [1] and lasts [2].`,
      sources: [
        { title: 'First', url: 'https://a.example/1' },
        { title: 'Second', url: 'https://b.example/2' },
      ],
      followUps: ['Next question?'],
    }))
    render(<Search05 defaultQuery="Why?" ask={ask} />)
    const cite = await screen.findByRole('link', { name: 'Source 1: First' })
    expect(screen.getByRole('heading', { name: 'Why?' })).toBeTruthy()
    fireEvent.mouseEnter(cite)
    expect(screen.getByRole('link', { name: /^First/ }).hasAttribute('data-lit')).toBe(true)
    await userEvent.click(screen.getByRole('button', { name: 'Next question?' }))
    expect(ask).toHaveBeenLastCalledWith('Next question?', ['Why?'])
    expect(await screen.findByRole('heading', { name: 'Next question?' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Why?' })).toBeTruthy()
  })

  it('offers a retry when answering fails', async () => {
    const ask = vi
      .fn()
      .mockRejectedValueOnce(new Error('down'))
      .mockResolvedValue({ text: 'Fine now.', sources: [] })
    render(<Search05 defaultQuery="Hello" ask={ask} />)
    await userEvent.click(await screen.findByRole('button', { name: 'Try again' }))
    expect(await screen.findByText('Fine now.')).toBeTruthy()
  })
})
