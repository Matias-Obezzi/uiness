import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Reasoning } from './reasoning'

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

const trigger = () => screen.getByRole('button')

describe('Reasoning', () => {
  it('opens and counts the seconds while it streams, then folds with the time it took', () => {
    const { rerender } = render(<Reasoning streaming>Weighing the options</Reasoning>)
    expect(trigger().getAttribute('aria-expanded')).toBe('true')
    expect(trigger().textContent).toBe('Thinking…0s')
    act(() => {
      vi.advanceTimersByTime(3000)
    })
    expect(trigger().textContent).toBe('Thinking…3s')
    act(() => {
      vi.advanceTimersByTime(9000)
    })
    rerender(<Reasoning>Weighing the options</Reasoning>)
    expect(trigger().getAttribute('aria-expanded')).toBe('false')
    expect(trigger().textContent).toBe('Thought for 12s')
    expect(screen.getByText('Thought for 12s', { selector: '[aria-live]' })).toBeTruthy()
    // Folded, the text stays in the page, findable.
    expect(screen.getByText('Weighing the options')).toBeTruthy()
  })

  it('can be opened by hand once done, and opens again when a new thought starts', () => {
    const { rerender } = render(<Reasoning streaming>x</Reasoning>)
    rerender(<Reasoning>x</Reasoning>)
    fireEvent.click(trigger())
    expect(trigger().getAttribute('aria-expanded')).toBe('true')
    fireEvent.click(trigger())
    rerender(<Reasoning streaming>x</Reasoning>)
    expect(trigger().getAttribute('aria-expanded')).toBe('true')
    expect(trigger().textContent).toBe('Thinking…0s')
  })

  it('shows a known duration, closed, and a plain heading when the time is unknown', () => {
    const { rerender } = render(<Reasoning duration={75}>x</Reasoning>)
    expect(trigger().textContent).toBe('Thought for 75s')
    expect(trigger().getAttribute('aria-expanded')).toBe('false')
    rerender(<Reasoning labels={{ thought: 'Reasoned' }}>x</Reasoning>)
    expect(trigger().textContent).toBe('Reasoned')
  })
})
