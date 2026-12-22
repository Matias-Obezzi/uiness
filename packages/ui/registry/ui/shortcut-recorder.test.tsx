import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ShortcutRecorder } from './shortcut-recorder'

const field = () => screen.getByRole('textbox')

afterEach(() => {
  vi.restoreAllMocks()
})

describe('ShortcutRecorder', () => {
  it('records a combination as the string kbd reads, mod for Ctrl off a Mac', async () => {
    const onValueChange = vi.fn()
    render(<ShortcutRecorder aria-label="Search" onValueChange={onValueChange} />)
    expect(field().textContent).toBe('Record a shortcut')
    await userEvent.click(field())
    expect(field().textContent).toBe('Press a key combination')
    await userEvent.keyboard('{Control>}{Shift>}k{/Shift}{/Control}')
    expect(onValueChange).toHaveBeenLastCalledWith('mod+shift+k')
    expect(field().querySelector('[data-slot=kbd-group]')).not.toBeNull()
    expect(field().textContent).toContain('Control')
  })

  it('maps mod to Command on a Mac and keeps Control as ctrl', async () => {
    vi.spyOn(navigator, 'platform', 'get').mockReturnValue('MacIntel')
    const onValueChange = vi.fn()
    render(<ShortcutRecorder aria-label="Search" onValueChange={onValueChange} />)
    field().focus()
    await userEvent.keyboard('{Meta>}k{/Meta}')
    expect(onValueChange).toHaveBeenLastCalledWith('mod+k')
    await userEvent.keyboard('{Control>}{Alt>}j{/Alt}{/Control}')
    expect(onValueChange).toHaveBeenLastCalledWith('ctrl+alt+j')
  })

  it('does not take modifiers alone, but shows them while held', async () => {
    const onValueChange = vi.fn()
    render(<ShortcutRecorder aria-label="Search" onValueChange={onValueChange} />)
    field().focus()
    await userEvent.keyboard('{Control>}{Shift>}')
    expect(field().textContent).toContain('Shift')
    // Browsers report a modifier as up on its own keyup.
    fireEvent.keyUp(field(), { key: 'Shift', ctrlKey: true })
    expect(field().textContent).not.toContain('Shift')
    fireEvent.keyUp(field(), { key: 'Control' })
    expect(onValueChange).not.toHaveBeenCalled()
    expect(field().textContent).toBe('Press a key combination')
  })

  it('reads the physical key when Shift or Option change what it types', () => {
    const onValueChange = vi.fn()
    render(<ShortcutRecorder aria-label="Search" onValueChange={onValueChange} />)
    fireEvent.keyDown(field(), { key: '!', code: 'Digit1', shiftKey: true })
    expect(onValueChange).toHaveBeenLastCalledWith('shift+1')
    fireEvent.keyDown(field(), { key: 'ArrowUp', code: 'ArrowUp', altKey: true })
    expect(onValueChange).toHaveBeenLastCalledWith('alt+up')
  })

  it('clears with Backspace and leaves unchanged with Escape', async () => {
    const onValueChange = vi.fn()
    render(
      <ShortcutRecorder aria-label="Search" defaultValue="mod+k" onValueChange={onValueChange} />,
    )
    field().focus()
    await userEvent.keyboard('{Escape}')
    expect(document.activeElement).not.toBe(field())
    expect(onValueChange).not.toHaveBeenCalled()
    field().focus()
    await userEvent.keyboard('{Backspace}')
    expect(onValueChange).toHaveBeenLastCalledWith('')
  })

  it('refuses a reserved shortcut with a message, in any order', async () => {
    const onValueChange = vi.fn()
    render(
      <ShortcutRecorder
        aria-label="Search"
        reserved={['shift+mod+p']}
        onValueChange={onValueChange}
      />,
    )
    field().focus()
    await userEvent.keyboard('{Control>}{Shift>}p{/Shift}{/Control}')
    expect(onValueChange).not.toHaveBeenCalled()
    expect(field().getAttribute('aria-invalid')).toBe('true')
    expect(screen.getByText('That shortcut is already taken').id).toBe(
      field().getAttribute('aria-describedby'),
    )
  })

  it('lets Tab move focus on', async () => {
    render(
      <>
        <ShortcutRecorder aria-label="Search" />
        <button type="button">Next</button>
      </>,
    )
    field().focus()
    await userEvent.tab()
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Next' }))
  })
})
