import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { layoutWordCloud, WordCloud } from './word-cloud'

// jsdom has no layout and no canvas: give the cloud a width and text a width.
const realWidth = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientWidth')
const realContext = HTMLCanvasElement.prototype.getContext
beforeAll(() => {
  Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
    configurable: true,
    get: () => 400,
  })
  HTMLCanvasElement.prototype.getContext = (() => ({
    font: '',
    measureText(this: { font: string }, text: string) {
      return { width: text.length * Number.parseFloat(this.font.split(' ')[1] ?? '10') * 0.6 }
    },
  })) as unknown as typeof realContext
})
afterAll(() => {
  if (realWidth) Object.defineProperty(HTMLElement.prototype, 'clientWidth', realWidth)
  HTMLCanvasElement.prototype.getContext = realContext
})

const words = [
  { text: 'react', value: 90, group: 'lib' },
  { text: 'svg', value: 40, group: 'web' },
  { text: 'canvas', value: 25, group: 'web' },
  { text: 'motion', value: 10, group: 'lib' },
]

const overlap = (
  a: { x0: number; y0: number; x1: number; y1: number },
  b: { x0: number; y0: number; x1: number; y1: number },
) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1

describe('layoutWordCloud', () => {
  it('places heavy words first and bigger, inside the box, without overlaps, the same every run', () => {
    const many = Array.from({ length: 40 }, (_, i) => ({ text: `word${i}`, value: 40 - i }))
    const a = layoutWordCloud(many, 400, 300, { rotations: [0, 90], seed: 7 })
    expect(layoutWordCloud(many, 400, 300, { rotations: [0, 90], seed: 7 })).toEqual(a)
    expect(a.placed[0]?.word.text).toBe('word0')
    expect(a.placed[0]?.size).toBeGreaterThan(a.placed.at(-1)?.size ?? 0)
    expect(a.placed.length + a.overflow.length).toBe(40)
    const boxes = a.placed.map((p) => {
      const w = p.word.text.length * p.size * 0.6
      const h = p.size
      const [bw, bh] = p.rotate ? [h, w] : [w, h]
      return { x0: p.x - bw / 2, y0: p.y - bh / 2, x1: p.x + bw / 2, y1: p.y + bh / 2 }
    })
    for (const b of boxes) {
      expect(b.x0).toBeGreaterThanOrEqual(0)
      expect(b.y1).toBeLessThanOrEqual(300)
    }
    for (let i = 0; i < boxes.length; i++)
      for (let j = i + 1; j < boxes.length; j++)
        expect(overlap(boxes[i] as never, boxes[j] as never)).toBe(false)
    expect(a.placed.some((p) => p.rotate === 90)).toBe(true)
  })

  it('reports the words that do not fit', () => {
    const { placed, overflow } = layoutWordCloud(
      [
        { text: 'big', value: 10 },
        { text: 'averyveryverylongword', value: 1 },
      ],
      100,
      60,
    )
    expect(placed.map((p) => p.word.text)).toEqual(['big'])
    expect(overflow.map((w) => w.text)).toEqual(['averyveryverylongword'])
  })
})

describe('WordCloud', () => {
  it('draws every word as named SVG text, with a list for screen readers', async () => {
    render(<WordCloud words={words} locale="en-US" />)
    expect(screen.getByRole('group', { name: 'Word cloud of 4 words' })).toBeTruthy()
    await waitFor(() => expect(screen.getByRole('button', { name: 'react: 90' })).toBeTruthy())
    expect(document.querySelectorAll('[data-slot=word-cloud-word] text')).toHaveLength(4)
    expect([...document.querySelectorAll('li')].map((li) => li.textContent)).toEqual([
      'react: 90',
      'svg: 40',
      'canvas: 25',
      'motion: 10',
    ])
    // Groups pick their colors in order of appearance.
    expect(screen.getByText('svg', { selector: 'text' }).getAttribute('fill')).toBe(
      'var(--chart-2)',
    )
  })

  it('shows the value of the hovered word and selects on click and Enter', async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    render(<WordCloud words={words} locale="en-US" onSelect={onSelect} />)
    const svg = await screen.findByRole('button', { name: 'svg: 40' })
    await user.hover(svg)
    expect(document.querySelector('[data-slot=word-cloud-readout]')?.textContent).toBe('svg40')
    await user.click(svg)
    expect(onSelect).toHaveBeenLastCalledWith(words[1])
    expect(svg.getAttribute('aria-pressed')).toBe('true')
    screen.getByRole('button', { name: 'react: 90' }).focus()
    await user.keyboard('{Enter}')
    expect(onSelect).toHaveBeenLastCalledWith(words[0])
  })

  it('reports words that do not fit and says how many', async () => {
    const onOverflow = vi.fn()
    render(
      <WordCloud
        words={[...words, { text: 'x'.repeat(120), value: 1 }]}
        height={120}
        onOverflow={onOverflow}
      />,
    )
    await waitFor(() => expect(onOverflow).toHaveBeenCalled())
    expect(onOverflow.mock.lastCall?.[0]).toEqual([{ text: 'x'.repeat(120), value: 1 }])
    expect(screen.getByText('+1 more')).toBeTruthy()
  })

  it('shows the empty state without words', () => {
    render(<WordCloud words={[]} />)
    expect(screen.getByText('No data')).toBeTruthy()
  })
})
