import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ElasticSlider, rubber } from './elastic-slider'

afterEach(() => {
  // @ts-expect-error jsdom has none; put it back the way it was
  delete Element.prototype.animate
})

describe('ElasticSlider', () => {
  it('is a slider on the keyboard', () => {
    const onValueChange = vi.fn()
    render(<ElasticSlider label="Volume" defaultValue={50} onValueChange={onValueChange} />)
    const slider = screen.getByRole('slider', { name: 'Volume' })
    expect(slider.getAttribute('aria-valuenow')).toBe('50')
    fireEvent.keyDown(slider, { key: 'ArrowRight' })
    expect(onValueChange).toHaveBeenLastCalledWith(51)
    fireEvent.keyDown(slider, { key: 'PageDown' })
    expect(slider.getAttribute('aria-valuenow')).toBe('41')
    fireEvent.keyDown(slider, { key: 'End' })
    expect(slider.getAttribute('aria-valuenow')).toBe('100')
    fireEvent.keyDown(slider, { key: 'Home' })
    expect(slider.getAttribute('aria-valuenow')).toBe('0')
  })

  it('snaps to the step without float noise', () => {
    render(<ElasticSlider label="Gain" min={0} max={1} step={0.1} defaultValue={0.2} />)
    const slider = screen.getByRole('slider')
    fireEvent.keyDown(slider, { key: 'ArrowUp' })
    expect(slider.getAttribute('aria-valuenow')).toBe('0.3')
  })

  it('stretches past the end while dragging and springs back on release', () => {
    const animate = vi.fn()
    Element.prototype.animate = animate as unknown as Element['animate']
    render(<ElasticSlider label="Volume" startIcon={<svg />} endIcon={<svg />} />)
    const slider = screen.getByRole('slider')
    const area = slider.parentElement as HTMLElement
    area.getBoundingClientRect = () =>
      ({ left: 0, right: 200, width: 200, top: 0, bottom: 40, height: 40 }) as DOMRect

    fireEvent.pointerDown(area, { clientX: 100, pointerId: 1, pointerType: 'touch' })
    expect(slider.getAttribute('aria-valuenow')).toBe('50')
    expect(slider.hasAttribute('data-dragging')).toBe(true)
    fireEvent.pointerMove(area, { clientX: 300, pointerId: 1, pointerType: 'touch' })
    expect(slider.getAttribute('aria-valuenow')).toBe('100')
    const pull = Number.parseFloat(slider.style.translate)
    expect(pull).toBeCloseTo(rubber(100))
    expect(pull).toBeLessThan(48)

    fireEvent.pointerUp(area, { pointerId: 1 })
    expect(slider.hasAttribute('data-dragging')).toBe(false)
    expect(slider.style.translate).toBe('0px 0')
    // Track, thumb and both icons spring back.
    expect(animate).toHaveBeenCalledTimes(4)
  })

  it('rubber gives less for each extra pixel and keeps the sign', () => {
    expect(rubber(0)).toBe(0)
    expect(rubber(-40)).toBeCloseTo(-rubber(40))
    expect(rubber(200) - rubber(100)).toBeLessThan(rubber(100))
  })
})
