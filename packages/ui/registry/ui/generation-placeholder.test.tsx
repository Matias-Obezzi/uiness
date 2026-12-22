import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { GenerationPlaceholder } from './generation-placeholder'

const slot = () => document.querySelector('[data-slot=generation-placeholder]') as HTMLElement

describe('GenerationPlaceholder', () => {
  it('is busy with a progress bar while it generates', () => {
    render(<GenerationPlaceholder alt="A lighthouse at dusk" loading progress={0.42} />)
    expect(slot().getAttribute('aria-busy')).toBe('true')
    expect(screen.getByText('Generating… 42%')).toBeTruthy()
    const bar = screen.getByRole('progressbar', { name: 'Generating…' })
    expect(bar.getAttribute('aria-valuenow')).toBe('42')
  })

  it('leaves the noise once the image has loaded, with its alt', () => {
    const { rerender } = render(<GenerationPlaceholder alt="A lighthouse at dusk" loading />)
    expect(screen.queryByRole('progressbar')).toBeNull()
    rerender(<GenerationPlaceholder alt="A lighthouse at dusk" loading src="/lighthouse.png" />)
    const image = screen.getByRole('img', { name: 'A lighthouse at dusk' })
    expect(slot().getAttribute('aria-busy')).toBe('true')
    fireEvent.load(image)
    expect(slot().getAttribute('aria-busy')).toBeNull()
    expect(slot().dataset.state).toBe('done')
    expect(screen.queryByText(/Generating/)).toBeNull()
  })
})
