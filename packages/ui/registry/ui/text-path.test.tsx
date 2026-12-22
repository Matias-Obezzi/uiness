import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { TextPath } from './text-path'

describe('TextPath', () => {
  it('names the svg with the text and hides the drawn copies', () => {
    const { container } = render(<TextPath mode="loop">Around we go</TextPath>)
    const svg = screen.getByRole('img', { name: 'Around we go' })
    expect(svg.getAttribute('viewBox')).toBe('0 0 200 200')
    expect(container.querySelector('text')?.getAttribute('aria-hidden')).toBe('true')
    // The loop draws the text twice, a lap apart, so it wraps round without a gap.
    const copies = container.querySelectorAll('textPath')
    expect(copies).toHaveLength(2)
    expect(container.querySelectorAll('animate')).toHaveLength(2)
    const id = container.querySelector('path')?.id
    expect(copies[0]?.getAttribute('href')).toBe(`#${id}`)
  })

  it('takes a preset or path data, and sits still by default', () => {
    const { container, rerender } = render(<TextPath path="wave">Hi</TextPath>)
    expect(container.querySelector('svg')?.getAttribute('viewBox')).toBe('0 0 400 100')
    expect(container.querySelectorAll('textPath')).toHaveLength(1)
    expect(container.querySelector('animate')).toBeNull()
    rerender(
      <TextPath path="M0 0L100 0" viewBox="0 0 100 20">
        Hi
      </TextPath>,
    )
    expect(container.querySelector('path')?.getAttribute('d')).toBe('M0 0L100 0')
    expect(container.querySelector('svg')?.getAttribute('viewBox')).toBe('0 0 100 20')
  })
})
