import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ContextMap, type ContextSegment, squarify } from './context-map'

const segments: ContextSegment[] = [
  { label: 'System prompt', tokens: 4_000 },
  { label: 'Tools', tokens: 12_000 },
  { label: 'Conversation', tokens: 60_000 },
  {
    label: 'Files',
    children: [
      { label: 'auth.ts', tokens: 5_000 },
      { label: 'db.ts', tokens: 3_000 },
    ],
  },
]

describe('squarify', () => {
  it('fills the rectangle with areas in proportion to the values, in input order', () => {
    const rect = { x: 0, y: 0, w: 600, h: 400 }
    const values = [6, 6, 4, 3, 2, 2, 1]
    const rects = squarify(values, rect)
    const total = values.reduce((a, b) => a + b, 0)
    rects.forEach((r, i) => {
      expect(r.w * r.h).toBeCloseTo((600 * 400 * (values[i] ?? 0)) / total, 6)
      expect(r.x).toBeGreaterThanOrEqual(0)
      expect(r.y).toBeGreaterThanOrEqual(0)
      expect(r.x + r.w).toBeLessThanOrEqual(600 + 1e-6)
      expect(r.y + r.h).toBeLessThanOrEqual(400 + 1e-6)
    })
    // Kept close to square: no sliver.
    for (const r of rects) expect(Math.max(r.w / r.h, r.h / r.w)).toBeLessThan(3)
  })

  it('gives zero and negative values no room', () => {
    const [a, b] = squarify([0, 5], { x: 0, y: 0, w: 10, h: 10 })
    expect(a?.w).toBe(0)
    expect((b?.w ?? 0) * (b?.h ?? 0)).toBeCloseTo(100)
  })
})

describe('ContextMap', () => {
  it('shows what is used of the limit and names every cell, free room included', () => {
    render(<ContextMap segments={segments} limit={200_000} locale="en-US" />)
    expect(screen.getByText('84K of 200K tokens')).toBeTruthy()
    expect(screen.getByRole('figure', { name: 'Context window' })).toBeTruthy()
    expect(
      screen.getByRole('img', { name: 'Conversation: 60K tokens, 30%, Large share' }),
    ).toBeTruthy()
    expect(screen.getByRole('img', { name: 'Files, auth.ts: 5K tokens, 2.5%' })).toBeTruthy()
    expect(screen.getByRole('img', { name: 'Free: 116K tokens, 58%' })).toBeTruthy()
    // Parents are not cells of their own; their parts are.
    expect(screen.queryByRole('img', { name: /^Files:/ })).toBeNull()
  })

  it('flags segments past warnAt, and their parts with them', () => {
    const { container } = render(
      <ContextMap segments={segments} limit={20_000} warnAt={0.4} locale="en-US" />,
    )
    const warned = [...container.querySelectorAll('[data-warn]')].map((c) =>
      c.getAttribute('aria-label'),
    )
    expect(warned).toHaveLength(4)
    expect(warned.some((l) => l?.startsWith('System prompt'))).toBe(false)
    // Over the limit there is no free room on the map.
    expect(container.querySelector('[data-free]')).toBeNull()
  })

  it('reads out the focused cell and lists everything in a table', () => {
    render(<ContextMap segments={segments} limit={200_000} locale="en-US" />)
    fireEvent.focus(screen.getByRole('img', { name: /^Tools/ }))
    expect(screen.getByText('Tools: 12K tokens, 6%')).toBeTruthy()
    const rows = screen.getAllByRole('row').slice(1)
    expect(rows.map((r) => r.querySelector('th')?.textContent)).toEqual([
      'System prompt',
      'Tools',
      'Conversation, Large share',
      'Files',
      'auth.ts',
      'db.ts',
      'Free',
    ])
  })
})
