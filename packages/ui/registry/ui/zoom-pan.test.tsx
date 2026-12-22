import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { fitView, useZoomPan, type Viewport, ZoomPan, zoomAt } from './zoom-pan'

const layer = () => document.querySelector('[data-slot=zoom-pan-content]') as HTMLElement
const canvas = () => screen.getByRole('group', { name: 'Canvas' })

/** Where a canvas point lands on screen. */
const toScreen = (view: Viewport, x: number, y: number) => ({
  x: x * view.zoom + view.x,
  y: y * view.zoom + view.y,
})

describe('zoomAt', () => {
  it('keeps the canvas point under the pointer where it was', () => {
    const view = { x: 30, y: -20, zoom: 1.5 }
    const point = { x: 120, y: 80 }
    const world = { x: (point.x - view.x) / view.zoom, y: (point.y - view.y) / view.zoom }
    const next = zoomAt(view, 3, point, 0.25, 4)
    expect(next.zoom).toBe(3)
    const landed = toScreen(next, world.x, world.y)
    expect(landed.x).toBeCloseTo(point.x)
    expect(landed.y).toBeCloseTo(point.y)
  })

  it('stops at the limits and still keeps the point fixed', () => {
    const view = { x: 0, y: 0, zoom: 1 }
    const point = { x: 50, y: 50 }
    expect(zoomAt(view, 10, point, 0.25, 4)).toEqual({ x: -150, y: -150, zoom: 4 })
    expect(zoomAt(view, 0.01, point, 0.25, 4).zoom).toBe(0.25)
  })
})

describe('fitView', () => {
  it('centers the box and scales it to fit inside the padding', () => {
    const view = fitView(
      { x: 100, y: 100, width: 200, height: 100 },
      { width: 440, height: 440 },
      20,
      0.25,
      4,
    )
    expect(view.zoom).toBe(2)
    expect(toScreen(view, 200, 150)).toEqual({ x: 220, y: 220 })
  })

  it('clamps the scale', () => {
    expect(
      fitView({ x: 0, y: 0, width: 1, height: 1 }, { width: 400, height: 400 }, 0, 0.25, 4).zoom,
    ).toBe(4)
  })
})

describe('ZoomPan', () => {
  it('draws its children in a transformed layer', () => {
    render(
      <ZoomPan defaultViewport={{ x: 10, y: 20, zoom: 2 }}>
        <p>Card</p>
      </ZoomPan>,
    )
    expect(screen.getByText('Card')).toBeTruthy()
    expect(layer().style.transform).toBe('translate(10px, 20px) scale(2)')
  })

  it('zooms with + and −, resets with 0 and pans with the arrows', async () => {
    const user = userEvent.setup()
    const onViewportChange = vi.fn()
    render(<ZoomPan onViewportChange={onViewportChange} />)
    canvas().focus()

    await user.keyboard('+')
    expect(onViewportChange).toHaveBeenLastCalledWith({ x: 0, y: 0, zoom: 1.2 })
    await user.keyboard('0')
    expect(onViewportChange).toHaveBeenLastCalledWith({ x: 0, y: 0, zoom: 1 })
    await user.keyboard('-')
    expect(onViewportChange.mock.lastCall?.[0].zoom).toBeCloseTo(1 / 1.2)
    await user.keyboard('0{ArrowRight}{ArrowDown}')
    expect(layer().style.transform).toBe('translate(-50px, -50px) scale(1)')
  })

  it('zooms from its buttons and shows the zoom on the reset button', async () => {
    const user = userEvent.setup()
    render(<ZoomPan maxZoom={1.2} />)

    await user.click(screen.getByRole('button', { name: 'Zoom in' }))
    expect(layer().style.transform).toContain('scale(1.2)')
    expect(screen.getByRole('button', { name: 'Zoom in' })).toHaveProperty('disabled', true)

    await user.click(screen.getByRole('button', { name: 'Reset zoom (120%)' }))
    expect(layer().style.transform).toContain('scale(1)')
  })

  it('zooms toward the pointer on ctrl + wheel and pans on a plain wheel', () => {
    render(<ZoomPan />)
    fireEvent.wheel(canvas(), { deltaX: 10, deltaY: 20 })
    expect(layer().style.transform).toBe('translate(-10px, -20px) scale(1)')

    fireEvent.wheel(canvas(), { deltaY: -30, ctrlKey: true, clientX: 0, clientY: 0 })
    // The canvas origin was at (-10, -20) on screen; the pointer at (0, 0) stays put.
    const zoom = Math.exp(0.3)
    expect(layer().style.transform).toBe(
      `translate(${-10 * zoom}px, ${-20 * zoom}px) scale(${zoom})`,
    )
  })

  it('follows a controlled viewport', () => {
    const { rerender } = render(<ZoomPan viewport={{ x: 0, y: 0, zoom: 1 }} />)
    rerender(<ZoomPan viewport={{ x: 5, y: 5, zoom: 0.5 }} />)
    expect(layer().style.transform).toBe('translate(5px, 5px) scale(0.5)')
  })

  it('hands its moves to children through useZoomPan', async () => {
    const user = userEvent.setup()
    function Jump() {
      const { fitBounds, viewport } = useZoomPan()
      return (
        <button type="button" onClick={() => fitBounds({ x: 0, y: 0, width: 10, height: 10 })}>
          at {viewport.zoom}
        </button>
      )
    }
    // jsdom has no layout, so the canvas is given a size.
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(400)
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(300)
    render(
      <ZoomPan maxZoom={3} controls={false}>
        <Jump />
      </ZoomPan>,
    )
    await user.click(screen.getByRole('button', { name: 'at 1' }))
    // A 10px box in a 400 by 300 canvas would be 23x; the limit stops it at 3.
    expect(screen.getByRole('button', { name: 'at 3' })).toBeTruthy()
    expect(layer().style.transform).toBe('translate(185px, 135px) scale(3)')
    vi.restoreAllMocks()
  })
})
