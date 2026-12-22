import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { MeshGradient } from './mesh-gradient'

const root = (container: HTMLElement) =>
  container.querySelector('[data-slot="mesh-gradient"]') as HTMLElement

describe('MeshGradient', () => {
  it('is decoration that never intercepts the page', () => {
    const { container } = render(<MeshGradient />)
    expect(root(container).getAttribute('aria-hidden')).toBe('true')
    expect(root(container).className).toContain('pointer-events-none')
  })

  // jsdom has neither WebGL nor a 2D context, like a browser with both blocked. The CSS gradient
  // underneath is what such a visitor sees, so it must carry the same colors.
  it('survives without any canvas context and shows a CSS gradient of its colors', () => {
    const { container } = render(<MeshGradient colors={['red', 'blue', 'lime']} />)
    expect(container.querySelector('canvas')).toBeTruthy()
    expect(root(container).style.background).toContain('red')
    expect(root(container).style.background).toContain('lime')
  })

  it('defaults to the theme chart colors and blends at most six', () => {
    const { container, rerender } = render(<MeshGradient />)
    expect(root(container).style.background).toContain('var(--chart-5)')
    rerender(<MeshGradient colors={['#000', '#111', '#222', '#333', '#444', '#555', '#666']} />)
    expect(root(container).style.background).not.toContain('#666')
  })
})
