import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  filterSections,
  type ShortcutSection,
  ShortcutsDialog,
  useShortcutsDialog,
} from './shortcuts-dialog'

const sections: ShortcutSection[] = [
  {
    title: 'General',
    shortcuts: [
      { keys: 'mod+k', description: 'Open search' },
      { keys: '?', description: 'Show shortcuts' },
    ],
  },
  { title: 'Editing', shortcuts: [{ keys: 'mod+z', description: 'Undo' }] },
]

function App() {
  const dialog = useShortcutsDialog()
  return (
    <>
      <input aria-label="Name" />
      <ShortcutsDialog {...dialog} sections={sections} />
    </>
  )
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('filterSections', () => {
  it('keeps a whole section on a title match, and matching rows otherwise', () => {
    expect(filterSections(sections, 'edit')).toEqual([sections[1]])
    expect(filterSections(sections, 'SEARCH')).toEqual([
      { title: 'General', shortcuts: [{ keys: 'mod+k', description: 'Open search' }] },
    ])
    expect(filterSections(sections, 'mod+z')[0]?.title).toBe('Editing')
    expect(filterSections(sections, 'nothing')).toEqual([])
  })
})

describe('ShortcutsDialog', () => {
  it('opens on "?" outside fields, not while typing', async () => {
    render(<App />)
    await userEvent.click(screen.getByRole('textbox', { name: 'Name' }))
    await userEvent.keyboard('?')
    expect(screen.queryByRole('dialog')).toBeNull()
    fireEvent.keyDown(document.body, { key: '?' })
    expect(screen.getByRole('dialog', { name: 'Keyboard shortcuts' })).toBeTruthy()
  })

  it('lists shortcuts by section with platform keys, and filters them', async () => {
    render(<ShortcutsDialog open onOpenChange={() => {}} sections={sections} />)
    expect(screen.getByRole('region', { name: 'General' })).toBeTruthy()
    // Off a Mac, mod reads as Control.
    expect(screen.getByText('Open search').nextElementSibling?.textContent).toContain('Control')
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search shortcuts' }), 'undo')
    expect(screen.queryByText('Open search')).toBeNull()
    expect(screen.getByText('Undo')).toBeTruthy()
    await userEvent.type(screen.getByRole('searchbox'), 'xyz')
    expect(screen.getByText('No shortcuts match.')).toBeTruthy()
  })

  it('writes mod as ⌘ on a Mac', () => {
    vi.spyOn(navigator, 'platform', 'get').mockReturnValue('MacIntel')
    render(<ShortcutsDialog open onOpenChange={() => {}} sections={sections} />)
    expect(screen.getByText('Open search').nextElementSibling?.textContent).toContain('⌘')
  })
})
