import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { CopyIcon, MailIcon, PrinterIcon } from 'lucide-react'
import { describe, expect, it, vi } from 'vitest'
import { SpeedDial, speedDialOffsets } from './speed-dial'

const items = [
  { id: 'mail', label: 'Email', icon: <MailIcon /> },
  { id: 'copy', label: 'Copy link', icon: <CopyIcon /> },
  { id: 'print', label: 'Print', icon: <PrinterIcon /> },
]

function setup(layout?: 'vertical' | 'radial') {
  const onSelect = vi.fn()
  render(
    <>
      <p>Outside</p>
      <SpeedDial items={items} onSelect={onSelect} layout={layout} />
    </>,
  )
  return { onSelect, trigger: screen.getByRole('button', { name: 'Actions' }) }
}

describe('SpeedDial', () => {
  it('keeps the actions out of reach until it opens', async () => {
    const user = userEvent.setup()
    const { trigger } = setup()
    const menu = document.querySelector('[role=menu]') as HTMLElement
    expect(menu.hasAttribute('inert')).toBe(true)
    expect(trigger.getAttribute('aria-expanded')).toBe('false')
    await user.click(trigger)
    expect(trigger.getAttribute('aria-expanded')).toBe('true')
    expect(menu.hasAttribute('inert')).toBe(false)
    // The visible label is the action's name.
    expect(screen.getAllByRole('menuitem').map((m) => m.textContent)).toEqual([
      'Email',
      'Copy link',
      'Print',
    ])
  })

  it('moves between actions with the arrows and closes on Escape back to the button', async () => {
    const user = userEvent.setup()
    const { trigger } = setup()
    trigger.focus()
    await user.keyboard('{ArrowUp}')
    const [email, copy, print] = screen.getAllByRole('menuitem')
    await waitFor(() => expect(document.activeElement).toBe(email))
    await user.keyboard('{ArrowUp}')
    expect(document.activeElement).toBe(copy)
    await user.keyboard('{End}')
    expect(document.activeElement).toBe(print)
    await user.keyboard('{ArrowUp}')
    expect(document.activeElement).toBe(email)
    await user.keyboard('{ArrowDown}')
    expect(document.activeElement).toBe(print)
    await user.keyboard('{Escape}')
    expect(trigger.getAttribute('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(trigger)
  })

  it('closes on a pick and on a press outside', async () => {
    const user = userEvent.setup()
    const { trigger, onSelect } = setup('radial')
    await user.click(trigger)
    await user.click(screen.getByRole('menuitem', { name: 'Copy link' }))
    expect(onSelect).toHaveBeenCalledWith('copy')
    expect(trigger.getAttribute('aria-expanded')).toBe('false')
    await user.click(trigger)
    fireEvent.pointerDown(screen.getByText('Outside'))
    expect(trigger.getAttribute('aria-expanded')).toBe('false')
  })

  it('fans the actions from straight up to the start side', () => {
    expect(speedDialOffsets(3)).toEqual([
      { x: 0, y: -96 },
      { x: -68, y: -68 },
      { x: -96, y: -0 },
    ])
  })
})
