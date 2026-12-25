import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ApertureReveal } from './aperture-reveal'

const root = (container: HTMLElement) =>
  container.querySelector<HTMLElement>('[data-slot=aperture-reveal]')
const clipStyle = (container: HTMLElement) =>
  container.querySelector('[data-slot=aperture-reveal-content]')?.getAttribute('style') ?? ''

describe('ApertureReveal', () => {
  it('opens on its own when it is in view, keeping the alt text', () => {
    // jsdom has no IntersectionObserver, so useInView reports it on screen.
    const { container } = render(
      <ApertureReveal>
        <img src="/a.png" alt="A harbour at dusk" />
      </ApertureReveal>,
    )
    expect(root(container)?.dataset.state).toBe('open')
    expect(screen.getByRole('img', { name: 'A harbour at dusk' })).toBeTruthy()
  })

  it('follows the open prop and clips to the chosen shape', () => {
    const { container, rerender } = render(
      <ApertureReveal open={false} shape="iris" origin="20% 80%">
        <p>Hidden</p>
      </ApertureReveal>,
    )
    const el = root(container)
    expect(el?.dataset.state).toBe('closed')
    expect(clipStyle(container)).toContain('circle(0% at 20% 80%)')
    // Closed, it is still in the accessibility tree.
    expect(screen.getByText('Hidden')).toBeTruthy()

    rerender(
      <ApertureReveal open shape="iris" origin="20% 80%">
        <p>Hidden</p>
      </ApertureReveal>,
    )
    expect(el?.dataset.state).toBe('open')
    expect(clipStyle(container)).toContain('circle(150% at 20% 80%)')
    expect(clipStyle(container)).toContain('transition: clip-path 1000ms')
  })

  it('traces six slats for blinds, collapsed when closed', () => {
    const { container } = render(
      <ApertureReveal open={false} shape="blinds">
        <p>Slats</p>
      </ApertureReveal>,
    )
    const style = clipStyle(container)
    const points = style.match(/polygon\(([^)]*)\)/)?.[1]?.split(',') ?? []
    expect(points).toHaveLength(24)
    // A closed slat's top and bottom sit on its middle line.
    expect(points[0]?.trim()).toBe('0% 8.333333333333334%')
    expect(points[3]?.trim()).toBe('0% 8.333333333333334%')
  })

  it('clips the window shape to a rounded rectangle', () => {
    const { container } = render(
      <ApertureReveal open={false} shape="window">
        <p>Window</p>
      </ApertureReveal>,
    )
    expect(clipStyle(container)).toContain('inset(50% round 24px)')
  })
})
