import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { WaffleChart, waffleCounts } from './waffle-chart'

const data = [
  { key: 'rent', label: 'Rent', value: 1 },
  { key: 'food', label: 'Food', value: 1 },
  { key: 'fun', label: 'Fun', value: 1 },
]

describe('waffleCounts', () => {
  it('always adds up to the number of cells', () => {
    expect(waffleCounts([1, 1, 1])).toEqual([34, 33, 33])
    expect(waffleCounts([50, 25, 25])).toEqual([50, 25, 25])
    expect(waffleCounts([0.2, 99.8])).toEqual([0, 100])
  })

  it('gives nothing when there is nothing', () => {
    expect(waffleCounts([0, Number.NaN, -3])).toEqual([0, 0, 0])
  })
})

describe('WaffleChart', () => {
  it('fills 100 squares in order, a part at a time, and names the grid with the shares', () => {
    const { container } = render(<WaffleChart data={data} locale="en-US" />)
    const cells = [...container.querySelectorAll('[data-slot=waffle-chart-cell]')]
    expect(cells).toHaveLength(100)
    expect(cells[0]?.getAttribute('data-key')).toBe('rent')
    expect(cells[33]?.getAttribute('data-key')).toBe('rent')
    expect(cells[34]?.getAttribute('data-key')).toBe('food')
    expect(cells[99]?.getAttribute('data-key')).toBe('fun')
    expect(screen.getByRole('img').getAttribute('aria-label')).toBe(
      'Waffle chart of 100 squares, Rent: 33.3%, Food: 33.3%, Fun: 33.3%',
    )
  })

  it('highlights the hovered part and keeps a clicked one lit', () => {
    const { container } = render(<WaffleChart data={data} locale="en-US" />)
    const cell = (i: number) =>
      container.querySelectorAll<HTMLElement>('[data-slot=waffle-chart-cell]')[i]
    const food = screen.getByRole('button', { name: /Food/ })
    fireEvent.pointerEnter(food)
    expect(cell(0)?.style.opacity).toBe('0.2')
    expect(cell(40)?.style.opacity).toBe('1')
    fireEvent.click(food)
    fireEvent.pointerLeave(food)
    expect(food.getAttribute('aria-pressed')).toBe('true')
    expect(cell(0)?.style.opacity).toBe('0.2')
    fireEvent.click(food)
    expect(cell(0)?.style.opacity).toBe('1')
  })

  it('shows the empty state when every value is zero', () => {
    render(<WaffleChart data={[{ key: 'a', value: 0 }]} empty="Nothing yet" />)
    expect(screen.getByText('Nothing yet')).toBeTruthy()
  })
})
