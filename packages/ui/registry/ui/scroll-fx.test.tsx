import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, onTestFinished, vi } from 'vitest'
import { HorizontalScroll, HorizontalScrollPanel } from './horizontal-scroll'
import { ImageTrail } from './image-trail'
import { ZoomParallax } from './zoom-parallax'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

const reduce = () =>
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('reduce'),
    addEventListener() {},
    removeEventListener() {},
  }))

describe('ZoomParallax', () => {
  it('stacks up to seven decorative layers, each growing faster further out', () => {
    const images = Array.from({ length: 9 }, (_, i) => `/img/${i}.png`)
    const { container } = render(<ZoomParallax images={images} driver="js" />)
    const layers = container.querySelectorAll<HTMLElement>('[data-slot=zoom-parallax-layer]')
    expect(layers).toHaveLength(7)
    expect(container.querySelectorAll('img[alt=""]')).toHaveLength(7)
    // The center one grows four times to fill the view; none has moved before any scroll.
    expect(layers[0]?.style.getPropertyValue('--zoom-parallax-scale')).toBe('4')
    expect(layers[6]?.style.getPropertyValue('--zoom-parallax-scale')).toBe('9')
    expect(layers[0]?.style.scale).toContain('var(--zoom-parallax-progress, 0)')
  })
})

describe('HorizontalScroll', () => {
  it('is a named, focusable region that snaps until it is driven', () => {
    reduce()
    render(
      <HorizontalScroll labels={{ region: 'Features' }}>
        <HorizontalScrollPanel>One</HorizontalScrollPanel>
        <HorizontalScrollPanel>Two</HorizontalScrollPanel>
      </HorizontalScroll>,
    )
    const region = screen.getByRole('region', { name: 'Features' })
    expect(region.tabIndex).toBe(0)
    expect(region.className).toContain('snap-mandatory')
    expect(region.closest('[data-slot=horizontal-scroll]')?.hasAttribute('data-driven')).toBe(false)
  })

  it('sticks and stops snapping once mounted with motion allowed', () => {
    render(
      <HorizontalScroll>
        <HorizontalScrollPanel>One</HorizontalScrollPanel>
      </HorizontalScroll>,
    )
    const region = screen.getByRole('region', { name: 'Panels' })
    expect(region.className).not.toContain('snap-mandatory')
    expect(region.parentElement?.className).toContain('sticky')
    expect(region.closest('[data-slot=horizontal-scroll]')?.hasAttribute('data-driven')).toBe(true)
  })

  it('moves the bar with the row', () => {
    reduce()
    const { container } = render(
      <HorizontalScroll>
        <HorizontalScrollPanel>One</HorizontalScrollPanel>
      </HorizontalScroll>,
    )
    const root = container.firstElementChild as HTMLElement
    const region = screen.getByRole('region', { name: 'Panels' })
    Object.defineProperty(region, 'scrollWidth', { value: 1000 })
    Object.defineProperty(region, 'clientWidth', { value: 600 })
    region.scrollLeft = 100
    fireEvent.scroll(region)
    expect(root.style.getPropertyValue('--horizontal-scroll-progress')).toBe('0.25')
  })
})

describe('ImageTrail', () => {
  it('spawns images by distance travelled, cycling through the list', () => {
    const animate = vi.fn(() => ({ finished: new Promise(() => {}) }))
    const original = Element.prototype.animate
    Element.prototype.animate = animate as unknown as Element['animate']
    onTestFinished(() => {
      Element.prototype.animate = original
    })
    const { container } = render(
      <ImageTrail images={['/a.png', '/b.png']} distance={50} className="h-64" />,
    )
    const root = container.firstElementChild as HTMLElement
    const layer = root.querySelector('[data-slot=image-trail-layer]') as HTMLElement
    fireEvent.pointerMove(root, { clientX: 0, clientY: 0 })
    fireEvent.pointerMove(root, { clientX: 30, clientY: 0 })
    expect(layer.children).toHaveLength(0)
    fireEvent.pointerMove(root, { clientX: 60, clientY: 0 })
    fireEvent.pointerMove(root, { clientX: 120, clientY: 0 })
    fireEvent.pointerMove(root, { clientX: 180, clientY: 0 })
    const srcs = Array.from(layer.querySelectorAll('img'), (img) => img.getAttribute('src'))
    expect(srcs).toEqual(['/a.png', '/b.png', '/a.png'])
    expect(animate).toHaveBeenCalledTimes(3)
  })

  it('shows the first image still with reduced motion', () => {
    reduce()
    const { container } = render(<ImageTrail images={['/a.png', '/b.png']} />)
    const root = container.firstElementChild as HTMLElement
    fireEvent.pointerMove(root, { clientX: 0, clientY: 0 })
    fireEvent.pointerMove(root, { clientX: 500, clientY: 0 })
    const imgs = root.querySelectorAll('img')
    expect(imgs).toHaveLength(1)
    expect(imgs[0]?.getAttribute('src')).toBe('/a.png')
  })
})
