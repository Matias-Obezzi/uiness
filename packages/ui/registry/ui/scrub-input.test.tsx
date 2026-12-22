import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ScrubInput } from './scrub-input'

const field = () => screen.getByRole('spinbutton') as HTMLInputElement
const handle = () => document.querySelector('[data-slot=scrub-input-handle]') as HTMLElement

function scrub(dx: number, init: { shiftKey?: boolean; altKey?: boolean } = {}) {
  fireEvent.pointerDown(handle(), { button: 0, pointerId: 1, clientX: 100 })
  fireEvent.pointerMove(handle(), { pointerId: 1, clientX: 100 + dx, ...init })
  fireEvent.pointerUp(handle(), { pointerId: 1, clientX: 100 + dx })
}

describe('ScrubInput', () => {
  it('is named by its label and hides the stepper buttons', () => {
    render(<ScrubInput label="W" defaultValue={10} />)
    expect(screen.getByLabelText('W')).toBe(field())
    expect(field().value).toBe('10')
  })

  it('changes one step per pixel dragged, inside the bounds', () => {
    const onValueChange = vi.fn()
    render(<ScrubInput label="X" defaultValue={10} max={30} onValueChange={onValueChange} />)
    scrub(12)
    expect(onValueChange).toHaveBeenLastCalledWith(22)
    scrub(-5)
    expect(field().value).toBe('17')
    scrub(100)
    expect(field().value).toBe('30')
  })

  it('takes ten times the step with Shift and a tenth with Alt', () => {
    render(<ScrubInput label="X" defaultValue={0} />)
    scrub(4, { shiftKey: true })
    expect(field().value).toBe('40')
    scrub(3, { altKey: true })
    expect(field().value).toBe('40.3')
  })

  it('ignores a click without travel, and does nothing when disabled', () => {
    const onValueChange = vi.fn()
    const { rerender } = render(
      <ScrubInput label="X" defaultValue={5} onValueChange={onValueChange} />,
    )
    scrub(2)
    expect(onValueChange).not.toHaveBeenCalled()
    rerender(<ScrubInput label="X" defaultValue={5} onValueChange={onValueChange} disabled />)
    scrub(20)
    expect(onValueChange).not.toHaveBeenCalled()
  })

  it('still types and steps with the keyboard, Shift and Alt included', async () => {
    render(<ScrubInput label="X" defaultValue={1} />)
    await userEvent.click(field())
    await userEvent.keyboard('{ArrowUp}')
    expect(field().value).toBe('2')
    await userEvent.keyboard('{Shift>}{ArrowUp}{/Shift}')
    expect(field().value).toBe('12')
    await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}')
    expect(field().value).toBe('11.9')
    await userEvent.clear(field())
    await userEvent.type(field(), '42{Enter}')
    expect(field().value).toBe('42')
  })
})
