import { act, fireEvent, render, screen } from '@testing-library/react'
import * as React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { type CursorPoint, type LiveCursor, LiveCursors, useLocalCursor } from './live-cursors'

let frames: FrameRequestCallback[] = []
const runFrames = (time: number) => {
  const now = frames
  frames = []
  for (const frame of now) frame(time)
}

beforeEach(() => {
  frames = []
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => frames.push(cb))
  vi.stubGlobal('cancelAnimationFrame', () => {})
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const ana: LiveCursor = { id: 'ana', name: 'Ana', color: 'rebeccapurple', x: 0.25, y: 0.5 }

const cursorEl = () => document.querySelector<HTMLElement>('[data-slot=live-cursor]')

function Board(props: Partial<React.ComponentProps<typeof LiveCursors>>) {
  return (
    <div data-testid="board" className="relative">
      <button type="button">Inside</button>
      <LiveCursors cursors={[ana]} {...props} />
    </div>
  )
}

describe('LiveCursors', () => {
  it('draws each person with their name, placed as a fraction of the container', () => {
    render(<Board />)
    expect(screen.getByText('Ana')).toBeTruthy()
    expect(cursorEl()?.style.transform).toBe('translate(calc(0.25 * 100cqw), calc(0.5 * 100cqh))')
    expect(cursorEl()?.style.getPropertyValue('--live-cursor-color')).toBe('rebeccapurple')
    expect(cursorEl()?.closest('[aria-hidden=true]')).toBeTruthy()
  })

  it('glides to a new position instead of jumping', () => {
    const { rerender } = render(<Board />)
    rerender(<Board cursors={[{ ...ana, x: 0.75 }]} />)
    expect(cursorEl()?.style.transform).toContain('calc(0.25 * 100cqw)')
    runFrames(performance.now() + 1000)
    expect(cursorEl()?.style.transform).toBe('translate(calc(0.75 * 100cqw), calc(0.5 * 100cqh))')
  })

  it('fades out when idle and wakes on the next move', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    const { rerender } = render(<Board idleTimeout={1000} />)
    expect(cursorEl()?.hasAttribute('data-idle')).toBe(false)
    act(() => {
      vi.advanceTimersByTime(1000)
    })
    expect(cursorEl()?.hasAttribute('data-idle')).toBe(true)
    rerender(<Board idleTimeout={1000} cursors={[{ ...ana, y: 0.6 }]} />)
    expect(cursorEl()?.hasAttribute('data-idle')).toBe(false)
  })

  it('shows what someone types in a bubble', () => {
    render(<Board cursors={[{ ...ana, message: 'Look here' }]} />)
    expect(screen.getByText('Look here')).toBeTruthy()
  })

  it('opens cursor chat with "/" and reports the text live', () => {
    const onChat = vi.fn()
    render(<Board onChat={onChat} />)
    fireEvent.pointerMove(screen.getByTestId('board'), { clientX: 10, clientY: 10 })
    fireEvent.keyDown(document.body, { key: '/' })
    const field = screen.getByRole('textbox', { name: 'Cursor chat' })
    expect(document.activeElement).toBe(field)
    fireEvent.change(field, { target: { value: 'hi' } })
    expect(onChat).toHaveBeenLastCalledWith('hi')
    fireEvent.keyDown(field, { key: 'Escape' })
    expect(onChat).toHaveBeenLastCalledWith('')
    expect(screen.queryByRole('textbox')).toBeNull()
  })

  it('keeps a message sent with Enter up for a moment', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    const onChat = vi.fn()
    render(<Board onChat={onChat} />)
    screen.getByRole('button', { name: 'Inside' }).focus()
    fireEvent.keyDown(document.activeElement as Element, { key: '/' })
    const field = screen.getByRole('textbox')
    fireEvent.change(field, { target: { value: 'done' } })
    fireEvent.keyDown(field, { key: 'Enter' })
    expect(onChat).toHaveBeenLastCalledWith('done')
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Inside' }))
    act(() => {
      vi.advanceTimersByTime(3000)
    })
    expect(onChat).toHaveBeenLastCalledWith('')
  })

  it('ignores "/" when the pointer is elsewhere or chat is off', () => {
    const onChat = vi.fn()
    const { rerender } = render(<Board onChat={onChat} />)
    fireEvent.keyDown(document.body, { key: '/' })
    expect(screen.queryByRole('textbox')).toBeNull()
    rerender(<Board />)
    fireEvent.pointerMove(screen.getByTestId('board'), { clientX: 10, clientY: 10 })
    fireEvent.keyDown(document.body, { key: '/' })
    expect(screen.queryByRole('textbox')).toBeNull()
  })
})

function Tracker({
  onMove,
  onClick,
}: {
  onMove: (p: CursorPoint | null) => void
  onClick?: (p: CursorPoint) => void
}) {
  const ref = React.useRef<HTMLDivElement>(null)
  useLocalCursor(ref, { onMove, onClick, interval: 100 })
  return <div ref={ref} data-testid="area" />
}

describe('useLocalCursor', () => {
  it('reports 0–1 points, throttled, keeping the last one, and null on leave', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
    const onMove = vi.fn()
    const onClick = vi.fn()
    render(<Tracker onMove={onMove} onClick={onClick} />)
    const area = screen.getByTestId('area')
    area.getBoundingClientRect = () => ({ left: 0, top: 0, width: 200, height: 100 }) as DOMRect
    vi.advanceTimersByTime(1000)

    fireEvent.pointerMove(area, { clientX: 50, clientY: 50 })
    expect(onMove).toHaveBeenLastCalledWith({ x: 0.25, y: 0.5 })
    fireEvent.pointerMove(area, { clientX: 100, clientY: 50 })
    fireEvent.pointerMove(area, { clientX: 150, clientY: 25 })
    expect(onMove).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(100)
    expect(onMove).toHaveBeenCalledTimes(2)
    expect(onMove).toHaveBeenLastCalledWith({ x: 0.75, y: 0.25 })

    fireEvent.pointerDown(area, { clientX: 200, clientY: 100 })
    expect(onClick).toHaveBeenCalledWith({ x: 1, y: 1 })
    fireEvent.pointerLeave(area)
    expect(onMove).toHaveBeenLastCalledWith(null)
  })
})
