import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createRef } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { hitShape, Whiteboard, type WhiteboardHandle, type WhiteboardShape } from './whiteboard'

const board = () => screen.getByRole('group', { name: /^Whiteboard/ })

// jsdom lays nothing out, so client pixels are canvas pixels at the starting viewport.
function drag(points: [number, number][], pointerType = 'mouse', pressure = 0.5) {
  const [first, ...rest] = points
  if (!first) return
  const target = board()
  fireEvent.pointerDown(target, {
    clientX: first[0],
    clientY: first[1],
    pointerId: 1,
    button: 0,
    pointerType,
    pressure,
  })
  for (const [x, y] of rest)
    fireEvent.pointerMove(target, { clientX: x, clientY: y, pointerId: 1, pointerType, pressure })
  const last = points[points.length - 1] as [number, number]
  fireEvent.pointerUp(target, { clientX: last[0], clientY: last[1], pointerId: 1, pointerType })
}

const lastShapes = (fn: ReturnType<typeof vi.fn>) => fn.mock.lastCall?.[0] as WhiteboardShape[]

describe('Whiteboard', () => {
  it('draws a smoothed pen stroke and names the count', () => {
    const onChange = vi.fn()
    render(<Whiteboard onChange={onChange} />)
    expect(board().getAttribute('aria-label')).toBe('Whiteboard, empty')
    drag([
      [10, 10],
      [30, 10],
      [60, 20],
      [90, 40],
    ])
    const [stroke] = lastShapes(onChange)
    expect(stroke?.type).toBe('pen')
    if (stroke?.type !== 'pen') return
    expect(stroke.points[0]).toEqual([10, 10, 0.5])
    // Each point eases toward the pointer, so the second lands short of 30.
    expect(stroke.points[1]?.[0]).toBeLessThan(30)
    expect(document.querySelector('[data-slot=whiteboard-shapes] path')?.getAttribute('d')).toMatch(
      /^M.*Q.*A.*Z$/,
    )
    expect(board().getAttribute('aria-label')).toBe('Whiteboard, 1 shape')
  })

  it('records pen pressure', () => {
    const onChange = vi.fn()
    render(<Whiteboard onChange={onChange} />)
    drag(
      [
        [0, 0],
        [40, 0],
      ],
      'pen',
      0.9,
    )
    const [stroke] = lastShapes(onChange)
    expect(stroke?.type === 'pen' && stroke.points[1]?.[2]).toBe(0.9)
  })

  it('picks tools by shortcut and draws shapes with the chosen color and size', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Whiteboard onChange={onChange} />)
    expect(screen.getByRole('toolbar', { name: 'Tools' })).toBeTruthy()
    await user.click(screen.getByRole('radio', { name: 'Blue' }))
    await user.click(screen.getByRole('radio', { name: 'Large' }))
    fireEvent.keyDown(document.body, { key: 'r' })
    expect(screen.getByRole('button', { name: 'Rectangle' }).getAttribute('aria-pressed')).toBe(
      'true',
    )
    drag([
      [10, 10],
      [110, 60],
    ])
    expect(lastShapes(onChange)[0]).toMatchObject({
      type: 'rectangle',
      from: [10, 10],
      to: [110, 60],
      color: '#3b82f6',
      size: 8,
    })
    fireEvent.keyDown(document.body, { key: 'a' })
    drag([
      [0, 100],
      [100, 100],
    ])
    expect(lastShapes(onChange)[1]?.type).toBe('arrow')
    // A click without a drag leaves no shape behind.
    fireEvent.keyDown(document.body, { key: 'o' })
    drag([[5, 5]])
    expect(lastShapes(onChange)).toHaveLength(2)
  })

  it('undoes and redoes from the keyboard and the buttons', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Whiteboard onChange={onChange} />)
    drag([
      [0, 0],
      [50, 50],
    ])
    drag([
      [0, 80],
      [50, 120],
    ])
    board().focus()
    await user.keyboard('{Control>}z{/Control}')
    expect(lastShapes(onChange)).toHaveLength(1)
    await user.keyboard('{Control>}{Shift>}z{/Shift}{/Control}')
    expect(lastShapes(onChange)).toHaveLength(2)
    await user.click(screen.getByRole('button', { name: 'Clear' }))
    expect(lastShapes(onChange)).toHaveLength(0)
    await user.click(screen.getByRole('button', { name: 'Undo' }))
    expect(lastShapes(onChange)).toHaveLength(2)
  })

  it('erases what the eraser passes over', () => {
    const onChange = vi.fn()
    const shapes: WhiteboardShape[] = [
      { id: 'a', type: 'arrow', color: 'red', size: 2, from: [0, 0], to: [100, 0] },
      { id: 'b', type: 'rectangle', color: 'red', size: 2, from: [0, 200], to: [50, 250] },
    ]
    render(<Whiteboard defaultValue={shapes} onChange={onChange} />)
    fireEvent.keyDown(document.body, { key: 'e' })
    drag([
      [50, 40],
      [50, 2],
    ])
    expect(lastShapes(onChange).map((s) => s.id)).toEqual(['b'])
  })

  it('selects, moves and deletes a shape', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(
      <Whiteboard
        defaultValue={[{ id: 't', type: 'text', color: 'red', size: 4, x: 0, y: 0, text: 'Hi' }]}
        onChange={onChange}
      />,
    )
    fireEvent.keyDown(document.body, { key: 'v' })
    drag([
      [5, 5],
      [25, 35],
    ])
    expect(lastShapes(onChange)[0]).toMatchObject({ x: 20, y: 30 })
    expect(document.querySelector('[data-slot=whiteboard-selection]')).toBeTruthy()
    await user.keyboard('{Delete}')
    expect(lastShapes(onChange)).toHaveLength(0)
  })

  it('places text where the board is clicked', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Whiteboard onChange={onChange} />)
    fireEvent.keyDown(document.body, { key: 't' })
    drag([[40, 60]])
    const input = screen.getByRole('textbox', { name: 'Text' })
    expect(document.activeElement).toBe(input)
    await user.keyboard('Hello{Enter}')
    expect(lastShapes(onChange)[0]).toMatchObject({ type: 'text', x: 40, y: 60, text: 'Hello' })
    expect(screen.queryByRole('textbox')).toBeNull()
  })

  it('restores shapes from value and exports them as SVG', () => {
    const ref = createRef<WhiteboardHandle>()
    const shapes: WhiteboardShape[] = [
      { id: 'e', type: 'ellipse', color: '#f00', size: 2, from: [0, 0], to: [100, 50] },
    ]
    render(<Whiteboard ref={ref} value={JSON.parse(JSON.stringify(shapes))} />)
    expect(document.querySelector('[data-slot=whiteboard-shapes] ellipse')).toBeTruthy()
    const svg = ref.current?.toSVG({ background: '#fff', padding: 10 }) ?? ''
    expect(svg).toMatch(/^<svg xmlns="http:\/\/www.w3.org\/2000\/svg" width="124" height="74"/)
    expect(svg).toContain('<ellipse')
    expect(svg).toContain('fill="#fff"')
  })

  it('hits strokes along their line and boxes inside', () => {
    const pen: WhiteboardShape = {
      id: 'p',
      type: 'pen',
      color: 'red',
      size: 2,
      points: [
        [0, 0, 0.5],
        [100, 0, 0.5],
      ],
    }
    expect(hitShape(pen, [50, 3], 2)).toBe(true)
    expect(hitShape(pen, [50, 30], 2)).toBe(false)
  })
})
