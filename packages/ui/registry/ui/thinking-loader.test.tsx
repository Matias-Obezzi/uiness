import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LabelsProvider } from '@/lib/labels'
import { ThinkingLoader } from './thinking-loader'

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('ThinkingLoader', () => {
  it('is a status that reads "Working…", with eight hidden rays', () => {
    render(<ThinkingLoader />)
    const status = screen.getByRole('status')
    expect(status.querySelector('.sr-only')?.textContent).toBe('Working…')
    expect(status.querySelectorAll('[data-slot=thinking-loader-ray]')).toHaveLength(8)
  })

  it('takes turns through the phrases, reading out only the phrase, not the seconds', () => {
    render(<ThinkingLoader phrases={['Reading files…', 'Searching…']} interval={2000} elapsed />)
    const status = screen.getByRole('status')
    const spoken = () => status.querySelector('.sr-only')?.textContent
    const current = () => status.querySelector('[data-current]')?.textContent
    expect(spoken()).toBe('Reading files…')
    expect(current()).toBe('Reading files…')
    act(() => {
      vi.advanceTimersByTime(2000)
    })
    expect(spoken()).toBe('Searching…')
    expect(current()).toBe('Searching…')
    expect(status.textContent).toContain('2s')
    // The seconds are visible but hidden from the reading of the status.
    expect(screen.getByText('2s').getAttribute('aria-hidden')).toBe('true')
    act(() => {
      vi.advanceTimersByTime(2000)
    })
    expect(spoken()).toBe('Reading files…')
  })

  it('takes translated labels', () => {
    render(
      <LabelsProvider labels={{ 'thinking-loader': { working: 'Trabajando…' } }}>
        <ThinkingLoader />
      </LabelsProvider>,
    )
    expect(screen.getByRole('status').querySelector('.sr-only')?.textContent).toBe('Trabajando…')
  })
})
