import { render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Masonry } from './masonry'

let animate: ReturnType<typeof vi.fn>
const proto = HTMLElement.prototype
const saved = {
  clientWidth: Object.getOwnPropertyDescriptor(proto, 'clientWidth'),
  offsetHeight: Object.getOwnPropertyDescriptor(proto, 'offsetHeight'),
  rect: proto.getBoundingClientRect,
}

beforeEach(() => {
  // A 500px wide grid, each card as tall as its data-h, placed where its inline style says.
  Object.defineProperty(proto, 'clientWidth', { configurable: true, value: 500 })
  Object.defineProperty(proto, 'offsetHeight', {
    configurable: true,
    get(this: HTMLElement) {
      return Number(this.querySelector('[data-h]')?.getAttribute('data-h') ?? 0)
    },
  })
  proto.getBoundingClientRect = function (this: HTMLElement) {
    const left = Number.parseFloat(this.style.left) || 0
    const top = Number.parseFloat(this.style.top) || 0
    return { left, top, right: left, bottom: top, width: 0, height: 0, x: left, y: top } as DOMRect
  }
  animate = vi.fn()
  Element.prototype.animate = animate as unknown as Element['animate']
  Element.prototype.getAnimations = () => []
})

afterEach(() => {
  if (saved.clientWidth) Object.defineProperty(proto, 'clientWidth', saved.clientWidth)
  if (saved.offsetHeight) Object.defineProperty(proto, 'offsetHeight', saved.offsetHeight)
  proto.getBoundingClientRect = saved.rect
  // @ts-expect-error jsdom has none; put it back the way it was
  delete Element.prototype.animate
  // @ts-expect-error same
  delete Element.prototype.getAnimations
  // @ts-expect-error set by the reduced motion test
  delete window.matchMedia
})

const cards = (list: [string, number][]) =>
  list.map(([id, h]) => (
    <div key={id} data-h={h}>
      {id}
    </div>
  ))

const cell = (text: string) => screen.getByText(text).parentElement as HTMLElement

describe('Masonry', () => {
  it('drops each card into the shortest column', () => {
    const { container } = render(
      <Masonry columnWidth={200} gap={20}>
        {cards([
          ['A', 100],
          ['B', 50],
          ['C', 30],
          ['D', 10],
        ])}
      </Masonry>,
    )
    // (500 + 20) / (200 + 20) fits 2 columns of 240px.
    expect(cell('A').style.width).toBe('240px')
    expect([cell('B').style.left, cell('B').style.top]).toEqual(['260px', '0px'])
    // B's column (70) is shorter than A's (120), so C goes under B. Then both reach 120 and
    // the tie goes to the first column.
    expect([cell('C').style.left, cell('C').style.top]).toEqual(['260px', '70px'])
    expect([cell('D').style.left, cell('D').style.top]).toEqual(['0px', '120px'])
    expect((container.firstChild as HTMLElement).style.height).toBe('130px')
    // Nothing glides on the first layout.
    expect(animate).not.toHaveBeenCalled()
  })

  it('glides the others to their new places when a card is filtered out', () => {
    const all: [string, number][] = [
      ['A', 100],
      ['B', 50],
      ['C', 30],
    ]
    const { rerender } = render(<Masonry columnWidth={200}>{cards(all)}</Masonry>)
    rerender(<Masonry columnWidth={200}>{cards(all.filter(([id]) => id !== 'B'))}</Masonry>)
    expect(cell('C').style.left).toBe('258px')
    expect(cell('C').style.top).toBe('0px')
    const glide = animate.mock.calls.find(([frames]) => frames[0].translate)
    expect(glide?.[0][0].translate).toBe('0px 66px')
  })

  it('grows new cards in and holds still with reduced motion', () => {
    const { rerender } = render(<Masonry>{cards([['A', 10]])}</Masonry>)
    rerender(
      <Masonry>
        {cards([
          ['A', 10],
          ['B', 10],
        ])}
      </Masonry>,
    )
    expect(animate.mock.calls.some(([frames]) => frames[0].opacity === 0)).toBe(true)

    animate.mockClear()
    window.matchMedia = ((query: string) => ({
      matches: true,
      media: query,
      addEventListener() {},
      removeEventListener() {},
    })) as unknown as typeof window.matchMedia
    const reduced = render(<Masonry>{cards([['X', 10]])}</Masonry>)
    reduced.rerender(
      <Masonry>
        {cards([
          ['Y', 10],
          ['X', 10],
        ])}
      </Masonry>,
    )
    expect(animate).not.toHaveBeenCalled()
  })
})
