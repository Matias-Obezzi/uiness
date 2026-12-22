import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LabelsProvider } from '@/lib/labels'
import { getOffsets, getRange, getScrollTop, VirtualList } from './virtual-list'

describe('getOffsets', () => {
  it('stacks fixed rows and swaps in measured heights', () => {
    expect(getOffsets(3, 10)).toEqual([0, 10, 20, 30])
    expect(getOffsets(3, 10, new Map([[1, 25]]))).toEqual([0, 10, 35, 45])
    expect(getOffsets(0, 10)).toEqual([0])
  })
})

describe('getRange', () => {
  const offsets = getOffsets(10_000, 20)

  it('covers the viewport plus overscan on each side', () => {
    // 100px viewport at the top shows rows 0 to 4.
    expect(getRange(offsets, 0, 100, 0)).toEqual([0, 5])
    expect(getRange(offsets, 0, 100, 3)).toEqual([0, 8])
    // Scrolled to 1000: rows 50 to 54, overscan 2 each side.
    expect(getRange(offsets, 1000, 100, 2)).toEqual([48, 57])
  })

  it('counts a row cut off by either edge', () => {
    expect(getRange(offsets, 1010, 100, 0)).toEqual([50, 56])
  })

  it('stops at the ends', () => {
    expect(getRange(offsets, 199_950, 100, 5)).toEqual([9992, 10_000])
    expect(getRange(getOffsets(0, 20), 0, 100, 5)).toEqual([0, 0])
  })

  it('draws a row before the viewport has a height', () => {
    expect(getRange(offsets, 0, 0, 0)).toEqual([0, 1])
  })

  it('finds rows of mixed heights', () => {
    const mixed = getOffsets(5, 10, new Map([[2, 100]]))
    // [0, 10, 20, 120, 130, 140]: at 50 the tall row 2 is on top, 40px shows only it.
    expect(getRange(mixed, 50, 40, 0)).toEqual([2, 3])
    expect(getRange(mixed, 50, 80, 0)).toEqual([2, 4])
  })
})

describe('getScrollTop', () => {
  const offsets = getOffsets(100, 20)

  it('aligns a row to the start, center or end', () => {
    expect(getScrollTop(offsets, 10, 'start', 0, 100)).toBe(200)
    expect(getScrollTop(offsets, 10, 'end', 0, 100)).toBe(120)
    expect(getScrollTop(offsets, 10, 'center', 0, 100)).toBe(160)
  })

  it('scrolls the least it can with auto', () => {
    expect(getScrollTop(offsets, 2, 'auto', 0, 100)).toBe(0)
    expect(getScrollTop(offsets, 10, 'auto', 0, 100)).toBe(120)
    expect(getScrollTop(offsets, 1, 'auto', 200, 100)).toBe(20)
  })
})

describe('VirtualList', () => {
  const items = Array.from({ length: 10_000 }, (_, i) => `Item ${i}`)

  // jsdom has no layout: give every element a 100px viewport.
  beforeEach(() => {
    vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(100)
  })
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('draws only the rows on screen, with their place in the set', () => {
    render(
      <VirtualList
        items={items}
        itemSize={20}
        overscan={2}
        aria-label="Items"
        renderItem={(item) => item}
      />,
    )
    const rows = screen.getAllByRole('listitem')
    expect(rows).toHaveLength(7)
    expect(rows[0]?.getAttribute('aria-posinset')).toBe('1')
    expect(rows[0]?.getAttribute('aria-setsize')).toBe('10000')
    expect(screen.getByRole('list', { name: 'Items' }).style.height).toBe('200000px')
  })

  it('moves focus with the keyboard and keeps the focused row drawn', async () => {
    render(<VirtualList items={items} itemSize={20} renderItem={(item) => item} />)
    await userEvent.tab()
    expect(document.activeElement?.textContent).toBe('Item 0')
    await userEvent.keyboard('{ArrowDown}{ArrowDown}')
    expect(document.activeElement?.textContent).toBe('Item 2')
    // jsdom does not scroll, so End only works if the last row is drawn for focus anyway.
    await userEvent.keyboard('{End}')
    expect(document.activeElement?.textContent).toBe('Item 9999')
    expect(document.activeElement?.getAttribute('aria-posinset')).toBe('10000')
  })

  it('is a listbox with onSelect', async () => {
    const onSelect = vi.fn()
    render(
      <VirtualList
        items={items}
        itemSize={20}
        aria-label="Pick"
        onSelect={onSelect}
        isSelected={(_, i) => i === 1}
        renderItem={(item) => item}
      />,
    )
    expect(screen.getByRole('listbox', { name: 'Pick' })).toBeTruthy()
    expect(screen.getByRole('option', { name: 'Item 1' }).getAttribute('aria-selected')).toBe(
      'true',
    )
    await userEvent.tab()
    await userEvent.keyboard('{ArrowDown}{Enter}')
    expect(onSelect).toHaveBeenLastCalledWith('Item 1', 1)
    await userEvent.click(screen.getByRole('option', { name: 'Item 3' }))
    expect(onSelect).toHaveBeenLastCalledWith('Item 3', 3)
  })

  it('calls onEndReached once per length, and shows a loading row', () => {
    const onEndReached = vi.fn()
    const short = items.slice(0, 3)
    const { rerender } = render(
      <VirtualList items={short} itemSize={20} onEndReached={onEndReached} renderItem={(i) => i} />,
    )
    expect(onEndReached).toHaveBeenCalledTimes(1)
    rerender(
      <VirtualList
        items={short}
        itemSize={20}
        loading
        onEndReached={onEndReached}
        renderItem={(i) => i}
      />,
    )
    expect(screen.getByRole('status').textContent).toBe('Loading more…')
    rerender(
      <VirtualList items={short} itemSize={20} onEndReached={onEndReached} renderItem={(i) => i} />,
    )
    expect(onEndReached).toHaveBeenCalledTimes(1)
    rerender(
      <VirtualList
        items={items.slice(0, 4)}
        itemSize={20}
        onEndReached={onEndReached}
        renderItem={(i) => i}
      />,
    )
    expect(onEndReached).toHaveBeenCalledTimes(2)
  })

  it('does not call onEndReached while the end is out of view', () => {
    const onEndReached = vi.fn()
    render(
      <VirtualList items={items} itemSize={20} onEndReached={onEndReached} renderItem={(i) => i} />,
    )
    expect(onEndReached).not.toHaveBeenCalled()
  })

  it('translates the loading row', () => {
    render(
      <LabelsProvider labels={{ 'virtual-list': { loading: 'Cargando más…' } }}>
        <VirtualList items={[]} loading renderItem={(i) => i} />
      </LabelsProvider>,
    )
    expect(screen.getByRole('status').textContent).toBe('Cargando más…')
  })
})
