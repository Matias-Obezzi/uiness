import { act, fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { HistogramSlider } from './histogram-slider'

// Ten prices from 0 to 90, one per ten.
const prices = Array.from({ length: 10 }, (_, i) => i * 10)

const bars = (container: HTMLElement) => [
  ...container.querySelectorAll<HTMLElement>('[data-slot=histogram-slider-bar]'),
]

describe('HistogramSlider', () => {
  it('bins the data into bars, lighting up the ones inside the range', () => {
    const { container } = render(
      <HistogramSlider data={prices} bins={10} defaultValue={[20, 50]} />,
    )
    expect(bars(container)).toHaveLength(10)
    const lit = bars(container).map((b) => b.dataset.inside === 'true')
    // Bins are 9 wide from 0 to 90: bins 2 to 5 have their middle in 20 to 50.
    expect(lit).toEqual([false, false, true, true, true, true, false, false, false, false])
  })

  it('keeps the histogram away from screen readers and names each thumb', () => {
    const { container } = render(<HistogramSlider data={prices} />)
    expect(container.querySelector('[aria-hidden]')?.contains(bars(container)[0] ?? null)).toBe(
      true,
    )
    const [low, high] = screen.getAllByRole('slider')
    expect(low?.getAttribute('aria-label')).toBe('Minimum')
    expect(high?.getAttribute('aria-label')).toBe('Maximum')
    expect(high?.getAttribute('aria-valuenow')).toBe('90')
  })

  it('formats values, for thumbs and the readout', () => {
    render(
      <HistogramSlider
        data={prices}
        defaultValue={[10, 40]}
        locale="en-US"
        formatOptions={{ style: 'currency', currency: 'USD', maximumFractionDigits: 0 }}
      />,
    )
    expect(screen.getAllByRole('slider')[0]?.getAttribute('aria-valuetext')).toBe('$10')
    expect(screen.getByText('$10 – $40')).toBeTruthy()
  })

  it('counts the values in range in a polite live region as the thumbs move', () => {
    const onValueChange = vi.fn()
    render(
      <HistogramSlider
        data={prices}
        defaultValue={[0, 30]}
        step={10}
        showCount
        onValueChange={onValueChange}
      />,
    )
    expect(screen.getByRole('status').textContent).toBe('4 results')
    // Radix moves the thumb that last took focus.
    const high = screen.getAllByRole('slider')[1] as HTMLElement
    act(() => high.focus())
    fireEvent.keyDown(high, { key: 'ArrowRight' })
    expect(onValueChange).toHaveBeenLastCalledWith([0, 40])
    expect(screen.getByRole('status').textContent).toBe('5 results')
  })

  it('takes counts already binned, and sums the bars inside for the count', () => {
    const { container } = render(
      <HistogramSlider bins={[5, 10, 20, 10]} min={0} max={100} defaultValue={[0, 50]} showCount />,
    )
    expect(bars(container)).toHaveLength(4)
    expect(bars(container)[2]?.style.height).toBe('100%')
    expect(screen.getByRole('status').textContent).toBe('15 results')
  })

  it('follows a controlled value', () => {
    const { rerender } = render(<HistogramSlider data={prices} value={[10, 20]} />)
    expect(screen.getAllByRole('slider')[1]?.getAttribute('aria-valuenow')).toBe('20')
    rerender(<HistogramSlider data={prices} value={[10, 60]} />)
    expect(screen.getAllByRole('slider')[1]?.getAttribute('aria-valuenow')).toBe('60')
  })
})
