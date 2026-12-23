import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { GradientPicker, type GradientValue, gradientToCss } from './gradient-picker'

const base: GradientValue = {
  type: 'linear',
  angle: 90,
  center: { x: 50, y: 50 },
  space: 'oklch',
  stops: [
    { color: '#ff0000', position: 0 },
    { color: '#0000ff', position: 100 },
  ],
}

describe('gradientToCss', () => {
  it('writes a linear gradient with its angle and color space', () => {
    expect(gradientToCss(base)).toBe('linear-gradient(90deg in oklch, #ff0000 0%, #0000ff 100%)')
  })

  it('writes a radial gradient at its center', () => {
    expect(
      gradientToCss({ ...base, type: 'radial', center: { x: 30, y: 70 }, space: 'srgb' }),
    ).toBe('radial-gradient(at 30% 70% in srgb, #ff0000 0%, #0000ff 100%)')
  })

  it('writes a conic gradient from its angle at its center', () => {
    expect(gradientToCss({ ...base, type: 'conic', angle: 45, space: 'oklab' })).toBe(
      'conic-gradient(from 45deg at 50% 50% in oklab, #ff0000 0%, #0000ff 100%)',
    )
  })

  it('sorts the stops, wraps the angle and rounds positions', () => {
    expect(
      gradientToCss({
        ...base,
        angle: -90,
        stops: [
          { color: '#0000ff', position: 100 },
          { color: '#00ff00', position: 33.333 },
          { color: '#ff0000', position: 0 },
        ],
      }),
    ).toBe('linear-gradient(270deg in oklch, #ff0000 0%, #00ff00 33.3%, #0000ff 100%)')
  })
})

describe('GradientPicker', () => {
  it('moves the focused stop with the arrow keys, Shift for bigger steps', () => {
    const onValueChange = vi.fn()
    render(<GradientPicker defaultValue={base} onValueChange={onValueChange} />)
    const first = screen.getByRole('slider', { name: 'Stop 1' })
    expect(first.getAttribute('aria-valuetext')).toBe('#ff0000, 0%')
    fireEvent.keyDown(first, { key: 'ArrowRight' })
    fireEvent.keyDown(first, { key: 'ArrowRight', shiftKey: true })
    expect(onValueChange).toHaveBeenLastCalledWith({
      ...base,
      stops: [
        { color: '#ff0000', position: 11 },
        { color: '#0000ff', position: 100 },
      ],
    })
    expect(
      screen.getByText('linear-gradient(90deg in oklch, #ff0000 11%, #0000ff 100%)'),
    ).toBeTruthy()
    // Already at the end: nothing to report.
    onValueChange.mockClear()
    fireEvent.keyDown(screen.getByRole('slider', { name: 'Stop 2' }), { key: 'End' })
    expect(onValueChange).not.toHaveBeenCalled()
  })

  it('adds a stop where the bar is clicked, in the color already there', async () => {
    const onValueChange = vi.fn()
    render(<GradientPicker defaultValue={base} onValueChange={onValueChange} />)
    const bar = screen.getByRole('group', { name: 'Color stops' })
    bar.getBoundingClientRect = () => ({ left: 0, width: 200, top: 0, height: 32 }) as DOMRect
    bar.setPointerCapture = () => {}
    fireEvent.pointerDown(bar, { button: 0, clientX: 100, pointerId: 1 })
    const next = onValueChange.mock.lastCall?.[0] as GradientValue
    expect(next.stops).toHaveLength(3)
    expect(next.stops[2]).toEqual({ color: '#800080', position: 50 })
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole('slider', { name: 'Stop 3' })),
    )
  })

  it('removes the focused stop with Delete, but keeps two', async () => {
    const three: GradientValue = {
      ...base,
      stops: [...base.stops, { color: '#00ff00', position: 50 }],
    }
    const onValueChange = vi.fn()
    render(<GradientPicker defaultValue={three} onValueChange={onValueChange} />)
    const second = screen.getByRole('slider', { name: 'Stop 2' })
    act(() => second.focus())
    fireEvent.keyDown(second, { key: 'Delete' })
    expect((onValueChange.mock.lastCall?.[0] as GradientValue | undefined)?.stops).toEqual([
      { color: '#ff0000', position: 0 },
      { color: '#00ff00', position: 50 },
    ])
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole('slider', { name: 'Stop 2' })),
    )
    onValueChange.mockClear()
    fireEvent.keyDown(screen.getByRole('slider', { name: 'Stop 1' }), { key: 'Delete' })
    expect(onValueChange).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Remove stop' })).toHaveProperty('disabled', true)
  })

  it('edits the selected stop position as a number', async () => {
    const onValueChange = vi.fn()
    render(<GradientPicker defaultValue={base} onValueChange={onValueChange} />)
    act(() => screen.getByRole('slider', { name: 'Stop 2' }).focus())
    const position = screen.getByRole('spinbutton', { name: 'Position' })
    expect((position as HTMLInputElement).value).toBe('100')
    await userEvent.click(position)
    await userEvent.keyboard('{ArrowDown}')
    expect(
      (onValueChange.mock.lastCall?.[0] as GradientValue | undefined)?.stops[1]?.position,
    ).toBe(99)
  })

  it('switches type: the angle dial for linear, the center pad for radial, both for conic', async () => {
    render(<GradientPicker defaultValue={base} />)
    expect(screen.getByRole('slider', { name: 'Angle' })).toBeTruthy()
    expect(screen.queryByRole('slider', { name: 'Center' })).toBeNull()

    await userEvent.click(screen.getByRole('radio', { name: 'Radial' }))
    expect(screen.queryByRole('slider', { name: 'Angle' })).toBeNull()
    const center = screen.getByRole('slider', { name: 'Center' })
    fireEvent.keyDown(center, { key: 'ArrowRight', shiftKey: true })
    fireEvent.keyDown(center, { key: 'ArrowUp' })
    expect(center.getAttribute('aria-valuetext')).toBe('x 60%, y 49%')
    expect(screen.getByText(/^radial-gradient\(at 60% 49% in oklch,/)).toBeTruthy()

    await userEvent.click(screen.getByRole('radio', { name: 'Conic' }))
    const angle = screen.getByRole('slider', { name: 'Angle' })
    fireEvent.keyDown(angle, { key: 'ArrowLeft' })
    expect(screen.getByText(/^conic-gradient\(from 89deg at 60% 49% in oklch,/)).toBeTruthy()
    fireEvent.keyDown(angle, { key: 'Home' })
    fireEvent.keyDown(angle, { key: 'ArrowLeft' })
    expect(angle.getAttribute('aria-valuenow')).toBe('359')
  })

  it('changes the color space and applies a preset', async () => {
    render(<GradientPicker defaultValue={base} />)
    await userEvent.click(screen.getByRole('radio', { name: 'srgb' }))
    expect(screen.getByText(/^linear-gradient\(90deg in srgb,/)).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Candy' }))
    expect(
      screen.getByText('linear-gradient(90deg in oklch, #f472b6 0%, #fde68a 100%)'),
    ).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Candy' }).getAttribute('aria-pressed')).toBe('true')
  })

  it('has a labelled preview and a copy button for the CSS', () => {
    render(<GradientPicker />)
    expect(screen.getByRole('img', { name: 'Gradient preview' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Copy' })).toBeTruthy()
  })
})
