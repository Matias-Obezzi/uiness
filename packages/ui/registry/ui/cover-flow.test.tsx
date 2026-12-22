import { createEvent, fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { CoverFlow } from './cover-flow'

const flow = (onIndexChange?: (index: number) => void) => (
  <CoverFlow onIndexChange={onIndexChange}>
    <div>One</div>
    <div>Two</div>
    <div>Three</div>
    <div>Four</div>
  </CoverFlow>
)

describe('CoverFlow', () => {
  it('moves with the arrow keys, Home and End, and reads out the new item', () => {
    const onIndexChange = vi.fn()
    const { container } = render(flow(onIndexChange))
    const region = screen.getByRole('region', { name: 'Cover flow' })
    const status = container.querySelector('[data-slot="cover-flow-status"]')
    expect(status?.textContent).toBe('')
    fireEvent.keyDown(region, { key: 'ArrowRight' })
    expect(onIndexChange).toHaveBeenLastCalledWith(1)
    expect(status?.textContent).toBe('2 of 4')
    fireEvent.keyDown(region, { key: 'End' })
    expect(onIndexChange).toHaveBeenLastCalledWith(3)
    fireEvent.keyDown(region, { key: 'ArrowRight' })
    expect(onIndexChange).toHaveBeenCalledTimes(2)
    fireEvent.keyDown(region, { key: 'Home' })
    expect(onIndexChange).toHaveBeenLastCalledWith(0)
  })

  it('exposes only the centered item and centers an item that is clicked', () => {
    const onIndexChange = vi.fn()
    const { container } = render(flow(onIndexChange))
    expect(screen.getByRole('group', { name: '1 of 4' })).toBeTruthy()
    expect(screen.queryByRole('group', { name: '3 of 4' })).toBeNull()
    const third = container.querySelectorAll('[data-slot="cover-flow-item"]')[2] as HTMLElement
    expect(third.firstElementChild?.hasAttribute('inert')).toBe(true)
    fireEvent.click(third)
    expect(onIndexChange).toHaveBeenCalledWith(2)
    expect(screen.getByRole('group', { name: '3 of 4' })).toBeTruthy()
  })

  it('snaps to the item a drag ends near, and the drag does not also click', () => {
    const onIndexChange = vi.fn()
    render(flow(onIndexChange))
    const region = screen.getByRole('region')
    const at = (
      type: 'pointerDown' | 'pointerMove' | 'pointerUp',
      clientX: number,
      time: number,
    ) => {
      const event = createEvent[type](region, { button: 0, clientX, pointerId: 1 })
      Object.defineProperty(event, 'timeStamp', { value: time })
      fireEvent(region, event)
    }
    // Without layout an item measures 0 wide, so a step is 100px. Held still before letting go,
    // the row stops where it is.
    at('pointerDown', 400, 0)
    at('pointerMove', 200, 500)
    at('pointerUp', 200, 1000)
    fireEvent.click(region)
    expect(onIndexChange).toHaveBeenCalledTimes(1)
    expect(onIndexChange).toHaveBeenCalledWith(2)

    // A quick flick carries on past where it was let go, up to the last item.
    at('pointerDown', 400, 2000)
    at('pointerMove', 350, 2010)
    at('pointerUp', 350, 2020)
    expect(onIndexChange).toHaveBeenLastCalledWith(3)
  })
})
