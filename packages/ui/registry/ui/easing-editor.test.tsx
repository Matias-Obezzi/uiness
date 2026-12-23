import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { EasingEditor, type EasingValue, easingToCss, springToLinear } from './easing-editor'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

const points = (easing: string) => easing.slice('linear('.length, -1).split(', ').map(Number)

describe('springToLinear', () => {
  it('starts at 0 and settles to 1', () => {
    const { easing, duration } = springToLinear({ stiffness: 170, damping: 26, mass: 1 })
    const p = points(easing)
    expect(p[0]).toBe(0)
    expect(p.at(-1)).toBe(1)
    expect(Math.abs((p.at(-2) as number) - 1)).toBeLessThan(0.01)
    expect(duration).toBeGreaterThan(100)
    expect(duration).toBeLessThan(2000)
    expect(p.length).toBeGreaterThanOrEqual(11)
    expect(p.length).toBeLessThanOrEqual(121)
  })

  it('overshoots when underdamped', () => {
    const p = points(springToLinear({ stiffness: 400, damping: 10, mass: 1 }).easing)
    expect(Math.max(...p)).toBeGreaterThan(1.2)
  })

  it('never overshoots when overdamped or critically damped', () => {
    for (const damping of [40, 60, 200]) {
      const p = points(springToLinear({ stiffness: 400, damping, mass: 1 }).easing)
      expect(Math.max(...p)).toBeLessThanOrEqual(1)
      // And only ever moves forward.
      expect(p.every((v, i) => i === 0 || v >= (p[i - 1] as number))).toBe(true)
    }
  })

  it('takes longer with more mass', () => {
    const light = springToLinear({ stiffness: 200, damping: 20, mass: 1 }).duration
    const heavy = springToLinear({ stiffness: 200, damping: 20, mass: 4 }).duration
    expect(heavy).toBeGreaterThan(light)
  })

  it('rejects a spring with no stiffness', () => {
    expect(() => springToLinear({ stiffness: 0, damping: 10, mass: 1 })).toThrow(RangeError)
  })
})

describe('easingToCss', () => {
  it('writes a cubic bezier', () => {
    expect(easingToCss({ type: 'bezier', points: [0.42, 0, 0.58, 1] })).toEqual({
      easing: 'cubic-bezier(0.42, 0, 0.58, 1)',
    })
  })
})

describe('EasingEditor', () => {
  it('moves the focused handle with the arrow keys, Shift for bigger steps', () => {
    const onValueChange = vi.fn()
    render(<EasingEditor onValueChange={onValueChange} />)
    const start = screen.getByRole('slider', { name: 'Start handle' })
    expect(start.getAttribute('aria-valuetext')).toBe('x 0.25, y 0.1')
    fireEvent.keyDown(start, { key: 'ArrowRight' })
    expect(onValueChange).toHaveBeenLastCalledWith({
      type: 'bezier',
      points: [0.26, 0.1, 0.25, 1],
    })
    fireEvent.keyDown(start, { key: 'ArrowUp', shiftKey: true })
    expect(onValueChange).toHaveBeenLastCalledWith({
      type: 'bezier',
      points: [0.26, 0.2, 0.25, 1],
    })
    expect(screen.getByText('cubic-bezier(0.26, 0.2, 0.25, 1)')).toBeTruthy()
  })

  it('lets y overshoot but keeps x within 0 to 1', () => {
    const onValueChange = vi.fn()
    render(
      <EasingEditor
        value={{ type: 'bezier', points: [1, 1.6, 0, 0] }}
        onValueChange={onValueChange}
      />,
    )
    const start = screen.getByRole('slider', { name: 'Start handle' })
    fireEvent.keyDown(start, { key: 'ArrowRight' })
    fireEvent.keyDown(start, { key: 'ArrowUp' })
    expect(onValueChange).not.toHaveBeenCalled()
    fireEvent.keyDown(screen.getByRole('slider', { name: 'End handle' }), { key: 'ArrowDown' })
    expect(onValueChange).toHaveBeenLastCalledWith({ type: 'bezier', points: [1, 1.6, 0, -0.01] })
  })

  it('applies a preset', async () => {
    render(<EasingEditor />)
    await userEvent.click(screen.getByRole('button', { name: 'back-out' }))
    expect(screen.getByText('cubic-bezier(0.34, 1.56, 0.64, 1)')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'back-out' }).getAttribute('aria-pressed')).toBe(
      'true',
    )
  })

  it('switches to a spring and back, keeping each mode’s settings', async () => {
    const onValueChange = vi.fn()
    render(<EasingEditor onValueChange={onValueChange} />)
    await userEvent.click(screen.getByRole('button', { name: 'ease-in' }))
    await userEvent.click(screen.getByRole('radio', { name: 'Spring' }))
    const spring = onValueChange.mock.lastCall?.[0] as EasingValue
    expect(spring.type).toBe('spring')
    expect(screen.getByRole('slider', { name: 'Stiffness' })).toBeTruthy()
    expect(screen.getByRole('slider', { name: 'Damping' })).toBeTruthy()
    expect(screen.getByRole('slider', { name: 'Mass' })).toBeTruthy()
    expect(screen.getByText(/^linear\(0, /)).toBeTruthy()
    expect(screen.getByText(/^Duration: \d+ ms$/)).toBeTruthy()

    await userEvent.click(screen.getByRole('button', { name: 'Bouncy' }))
    expect(onValueChange).toHaveBeenLastCalledWith({
      type: 'spring',
      stiffness: 400,
      damping: 12,
      mass: 1,
    })
    await userEvent.click(screen.getByRole('radio', { name: 'Curve' }))
    expect(onValueChange).toHaveBeenLastCalledWith({ type: 'bezier', points: [0.42, 0, 1, 1] })
  })

  it('previews with the Web Animations API, and waits for play under reduced motion', () => {
    vi.useFakeTimers()
    const animate = vi.fn(() => ({ cancel() {} }))
    HTMLElement.prototype.animate = animate as unknown as HTMLElement['animate']
    HTMLElement.prototype.getAnimations = () => []

    const { unmount } = render(<EasingEditor />)
    act(() => vi.advanceTimersByTime(300))
    expect(animate).toHaveBeenCalledTimes(2)
    expect(animate.mock.calls[0]).toEqual([
      expect.any(Array),
      expect.objectContaining({ easing: 'cubic-bezier(0.25, 0.1, 0.25, 1)', duration: 1000 }),
    ])
    expect(animate.mock.calls[1]).toEqual([
      expect.any(Array),
      expect.objectContaining({ easing: 'linear' }),
    ])
    unmount()

    animate.mockClear()
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query.includes('reduce'),
      addEventListener() {},
      removeEventListener() {},
    }))
    render(<EasingEditor />)
    act(() => vi.advanceTimersByTime(300))
    expect(animate).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Replay' }))
    expect(animate).toHaveBeenCalledTimes(2)
  })

  it('has a copy button for the CSS value', () => {
    render(<EasingEditor />)
    expect(screen.getByRole('button', { name: 'Copy' })).toBeTruthy()
  })
})
