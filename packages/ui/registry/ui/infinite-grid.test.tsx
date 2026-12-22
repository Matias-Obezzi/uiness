import { act, fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { InfiniteGrid, itemAt, tileRange } from './infinite-grid'

const items = [
  { src: '/a.png', alt: 'A' },
  { src: '/b.png', alt: 'B' },
  { src: '/c.png', alt: 'C' },
]

describe('InfiniteGrid', () => {
  it('repeats the items in every direction', () => {
    expect(itemAt(0, 0, 3)).toBe(0)
    expect(itemAt(-1, 0, 3)).toBe(2)
    expect(itemAt(4, -2, 3)).toBe(itemAt(1, -2, 3))
  })

  it('works out only the tiles on screen, with one spare on each side', () => {
    expect(tileRange(0, 0, 400, 200, 100)).toEqual({ c0: -1, c1: 4, r0: -1, r1: 2 })
    expect(tileRange(-250, 120, 400, 200, 100)).toEqual({ c0: 1, c1: 7, r0: -3, r1: 1 })
  })

  it('opens a tile on click but not at the end of a drag', () => {
    const onOpen = vi.fn()
    render(<InfiniteGrid items={items} onOpen={onOpen} />)
    const grid = screen.getByRole('group', { name: 'Image grid' })
    const tile = grid.querySelector('[data-tile="0:0"]') as HTMLElement
    fireEvent.click(tile)
    expect(onOpen).toHaveBeenCalledWith(items[0], 0)

    fireEvent.pointerDown(tile, { pointerId: 1, button: 0, clientX: 0, clientY: 0 })
    fireEvent.pointerMove(tile, { pointerId: 1, clientX: 40, clientY: 0 })
    expect(grid.hasAttribute('data-dragging')).toBe(true)
    fireEvent.pointerUp(tile, { pointerId: 1, clientX: 40, clientY: 0 })
    fireEvent.click(tile)
    expect(onOpen).toHaveBeenCalledTimes(1)
  })

  it('glides one tile with each arrow key', () => {
    vi.useFakeTimers()
    render(<InfiniteGrid items={items} tileSize={100} gap={0} />)
    const grid = screen.getByRole('group', { name: 'Image grid' })
    const layer = grid.querySelector('[data-slot=infinite-grid-content]') as HTMLElement
    fireEvent.keyDown(grid, { key: 'ArrowRight' })
    act(() => vi.advanceTimersByTime(3000))
    const x = Number(/translate\((-?[\d.]+)px/.exec(layer.style.transform)?.[1])
    expect(x).toBeGreaterThan(-106)
    expect(x).toBeLessThan(-94)
    vi.useRealTimers()
  })
})
