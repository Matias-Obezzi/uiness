import { fireEvent, render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { LightRays } from './light-rays'

const source = (container: HTMLElement) =>
  container.querySelector('[data-slot="light-rays-source"]') as HTMLElement

describe('LightRays', () => {
  it('is decoration that never intercepts the page', () => {
    const { container } = render(<LightRays />)
    const root = container.querySelector('[data-slot="light-rays"]') as HTMLElement
    expect(root.getAttribute('aria-hidden')).toBe('true')
    expect(root.className).toContain('pointer-events-none')
  })

  it('points the fan away from each origin', () => {
    const { container, rerender } = render(<LightRays />)
    expect(source(container).style.rotate).toBe('180deg')
    rerender(<LightRays origin="top-left" />)
    expect(source(container).style.left).toBe('-4%')
    expect(source(container).style.rotate).toBe('135deg')
    rerender(<LightRays origin="top-right" />)
    expect(source(container).style.rotate).toBe('225deg')
  })

  it('floats as many motes as asked, the same on every render', () => {
    const { container, rerender } = render(<LightRays dust={5} />)
    const first = [...container.querySelectorAll('[data-mote]')].map((m) => m.getAttribute('style'))
    expect(first).toHaveLength(5)
    rerender(<LightRays dust={5} color="red" />)
    rerender(<LightRays dust={5} />)
    const again = [...container.querySelectorAll('[data-mote]')].map((m) => m.getAttribute('style'))
    expect(again).toEqual(first)
    rerender(<LightRays dust={0} />)
    expect(container.querySelectorAll('[data-mote]')).toHaveLength(0)
  })

  it('slides the source toward the pointer only with the pointer origin', () => {
    const { container, rerender } = render(
      <div>
        <LightRays />
      </div>,
    )
    const area = container.firstElementChild as HTMLElement
    fireEvent.pointerMove(area, { clientX: 40 })
    expect(source(container).style.translate).toBe('')
    rerender(
      <div>
        <LightRays origin="pointer" />
      </div>,
    )
    fireEvent.pointerMove(area, { clientX: 40 })
    expect(source(container).style.translate).toBe('40px 0')
    fireEvent.pointerLeave(area)
    expect(source(container).style.translate).toBe('')
  })
})
