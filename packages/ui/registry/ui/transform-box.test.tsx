import { fireEvent, render, screen } from '@testing-library/react'
import type * as React from 'react'
import { describe, expect, it, vi } from 'vitest'
import {
  clampMove,
  fitsIn,
  resizeTransform,
  TransformBox,
  type TransformValue,
} from './transform-box'

const close = (value: object, expected: Record<string, number>) => {
  for (const [key, n] of Object.entries(expected)) {
    expect((value as Record<string, number>)[key]).toBeCloseTo(n, 6)
  }
}

const box: TransformValue = { x: 100, y: 100, width: 100, height: 50, rotation: 0 }

describe('geometry', () => {
  it('resizes from any handle with the opposite side held still', () => {
    close(resizeTransform(box, 'se', 20, 10), { x: 100, y: 100, width: 120, height: 60 })
    close(resizeTransform(box, 'nw', 20, 10), { x: 120, y: 110, width: 80, height: 40 })
    close(resizeTransform(box, 'e', 20, 99), { x: 100, y: 100, width: 120, height: 50 })
    close(resizeTransform(box, 'w', 500, 0, { minSize: 10 }), { x: 190, width: 10 })
  })

  it('resizes from the center, and keeps the shape', () => {
    close(resizeTransform(box, 'e', 10, 0, { fromCenter: true }), { x: 90, width: 120 })
    // A corner follows the side that grew more: width by 50%, so height too.
    close(resizeTransform(box, 'se', 50, 5, { keepAspect: true }), {
      x: 100,
      y: 100,
      width: 150,
      height: 75,
    })
    // An edge brings the other side along, centered.
    close(resizeTransform(box, 'e', 100, 0, { keepAspect: true }), {
      x: 100,
      y: 75,
      width: 200,
      height: 100,
    })
  })

  it('resizes a turned box along its own sides', () => {
    // Turned a quarter clockwise, the east handle points down the screen.
    const turned = { ...box, rotation: 90 }
    const r = resizeTransform(turned, 'e', 0, 20)
    close(r, { width: 120, height: 50 })
    // The west side, now at the top, stays where it was: the center moves 10px down.
    close({ cx: r.x + r.width / 2, cy: r.y + r.height / 2 }, { cx: 150, cy: 135 })
    // Moving across the screen does nothing to its width.
    close(resizeTransform(turned, 'e', 30, 0), { width: 100 })
  })

  it('keeps a turned box inside its parent', () => {
    expect(fitsIn(box, 300, 300)).toBe(true)
    expect(fitsIn({ ...box, x: 250 }, 300, 300)).toBe(false)
    close(clampMove({ ...box, x: -40, y: 400 }, 300, 300), { x: 0, y: 250 })
    // Upright it is 100 wide; turned 90 degrees it takes 50 across, so its left can be 25 to the left.
    close(clampMove({ ...box, x: -100, rotation: 90 }, 300, 300), { x: -25 })
  })
})

describe('TransformBox', () => {
  function setup(props: Partial<React.ComponentProps<typeof TransformBox>> = {}) {
    const onValueChange = vi.fn()
    const onChangeEnd = vi.fn()
    const onSelectedChange = vi.fn()
    render(
      <div>
        <TransformBox
          defaultValue={box}
          onValueChange={onValueChange}
          onChangeEnd={onChangeEnd}
          onSelectedChange={onSelectedChange}
          {...props}
        >
          <span>Card</span>
        </TransformBox>
        <button type="button">Outside</button>
      </div>,
    )
    return {
      onValueChange,
      onChangeEnd,
      onSelectedChange,
      el: screen.getByRole('group', { name: 'Transformable element' }),
    }
  }

  it('moves with the arrows, further with Shift, and says where it went', () => {
    const { el, onChangeEnd } = setup()
    fireEvent.keyDown(el, { key: 'ArrowRight' })
    expect(onChangeEnd).toHaveBeenLastCalledWith({ ...box, x: 101 })
    fireEvent.keyDown(el, { key: 'ArrowDown', shiftKey: true })
    expect(onChangeEnd).toHaveBeenLastCalledWith({ ...box, x: 101, y: 110 })
    expect(el.style.left).toBe('101px')
    expect(screen.getByText('Moved to 101, 110')).toBeTruthy()
  })

  it('resizes with Alt and the arrows, and rotates with the brackets', () => {
    const { el, onChangeEnd } = setup()
    fireEvent.keyDown(el, { key: 'ArrowRight', altKey: true })
    expect(onChangeEnd).toHaveBeenLastCalledWith({ ...box, width: 101 })
    fireEvent.keyDown(el, { key: ']' })
    expect(onChangeEnd).toHaveBeenLastCalledWith({ ...box, width: 101, rotation: 1 })
    fireEvent.keyDown(el, { key: '{', shiftKey: true })
    expect(onChangeEnd).toHaveBeenLastCalledWith({ ...box, width: 101, rotation: 346 })
    expect(el.style.transform).toBe('rotate(346deg)')
    expect(screen.getByText('Rotated to 346 degrees')).toBeTruthy()
  })

  it('selects on press and deselects on a press outside', () => {
    const { el, onSelectedChange } = setup()
    expect(el.querySelector('[data-handle]')).toBeNull()
    fireEvent.pointerDown(el, { button: 0 })
    expect(onSelectedChange).toHaveBeenLastCalledWith(true)
    expect(el.querySelectorAll('[data-handle]')).toHaveLength(9)
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Outside' }))
    expect(onSelectedChange).toHaveBeenLastCalledWith(false)
    expect(el.querySelector('[data-handle]')).toBeNull()
  })

  it('stays inside its parent when bounded', () => {
    const { el, onChangeEnd } = setup({ bounds: 'parent' })
    // jsdom lays nothing out, so give it a 300 by 300 offset parent.
    Object.defineProperty(el, 'offsetParent', { value: el.parentElement })
    for (const [key, value] of Object.entries({ clientWidth: 300, clientHeight: 300 }))
      Object.defineProperty(el.parentElement, key, { value })
    fireEvent.keyDown(el, { key: 'ArrowRight', shiftKey: true })
    fireEvent.keyDown(el, { key: 'ArrowRight', shiftKey: true })
    expect(onChangeEnd).toHaveBeenLastCalledWith({ ...box, x: 120 })
    for (let i = 0; i < 20; i++) fireEvent.keyDown(el, { key: 'ArrowRight', shiftKey: true })
    expect(onChangeEnd).toHaveBeenLastCalledWith({ ...box, x: 200 })
  })
})
