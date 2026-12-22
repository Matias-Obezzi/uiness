import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { LabelsProvider } from '@/lib/labels'
import { DotMatrixLoader } from './dot-matrix-loader'

const dots = (el: HTMLElement) => el.querySelectorAll('[data-slot=dot-matrix-loader-dot]')
const delays = (el: HTMLElement) =>
  Array.from(dots(el)).map((d) => (d as HTMLElement).style.animation.match(/calc\((-?[\d.]+)/)?.[1])

describe('DotMatrixLoader', () => {
  it('is a status announced as loading, with a 4 by 4 grid of hidden dots', () => {
    render(<DotMatrixLoader />)
    const loader = screen.getByRole('status', { name: 'Loading' })
    expect(dots(loader)).toHaveLength(16)
    expect(dots(loader)[0]?.getAttribute('aria-hidden')).toBe('true')
  })

  it('takes a size, an aria-label and translated labels', () => {
    render(<DotMatrixLoader size={5} aria-label="Fetching rows" />)
    expect(dots(screen.getByRole('status', { name: 'Fetching rows' }))).toHaveLength(25)
    render(
      <LabelsProvider labels={{ 'dot-matrix-loader': { loading: 'Cargando' } }}>
        <DotMatrixLoader />
      </LabelsProvider>,
    )
    expect(screen.getByRole('status', { name: 'Cargando' })).toBeTruthy()
  })

  it('gives every pattern delays that render the same every time, for hydration', () => {
    for (const pattern of ['wave', 'spiral', 'rain', 'random'] as const) {
      const a = render(<DotMatrixLoader pattern={pattern} />).container.firstChild as HTMLElement
      const b = render(<DotMatrixLoader pattern={pattern} />).container.firstChild as HTMLElement
      expect(delays(a)).toEqual(delays(b))
      expect(delays(a).every((d) => d !== undefined && Number(d) <= 0 && Number(d) >= -1)).toBe(
        true,
      )
    }
  })

  it('walks the spiral around the edge first', () => {
    const el = render(<DotMatrixLoader pattern="spiral" size={3} />).container
      .firstChild as HTMLElement
    // Steps of 1/9: top row, right column, bottom row back, then the middle.
    expect(delays(el).map(Number)).toEqual(
      [0, 1, 2, 7, 8, 3, 6, 5, 4].map((step) => Number((step / 9 - 1).toFixed(3))),
    )
  })
})
