import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import * as React from 'react'
import { describe, expect, it, vi } from 'vitest'
import {
  Menubar,
  MenubarCheckboxItem,
  MenubarContent,
  MenubarItem,
  MenubarMenu,
  MenubarRadioGroup,
  MenubarRadioItem,
  MenubarSeparator,
  MenubarShortcut,
  MenubarTrigger,
} from './menubar'

function Editor({ onNew = () => {} }: { onNew?: () => void }) {
  const [wrap, setWrap] = React.useState(false)
  const [zoom, setZoom] = React.useState('100')
  return (
    <Menubar>
      <MenubarMenu>
        <MenubarTrigger>File</MenubarTrigger>
        <MenubarContent>
          <MenubarItem onSelect={onNew}>
            New <MenubarShortcut>⌘N</MenubarShortcut>
          </MenubarItem>
          <MenubarSeparator />
          <MenubarItem variant="destructive">Delete</MenubarItem>
        </MenubarContent>
      </MenubarMenu>
      <MenubarMenu>
        <MenubarTrigger>View</MenubarTrigger>
        <MenubarContent>
          <MenubarCheckboxItem checked={wrap} onCheckedChange={setWrap}>
            Word wrap
          </MenubarCheckboxItem>
          <MenubarRadioGroup value={zoom} onValueChange={setZoom}>
            <MenubarRadioItem value="100">100%</MenubarRadioItem>
            <MenubarRadioItem value="150">150%</MenubarRadioItem>
          </MenubarRadioGroup>
        </MenubarContent>
      </MenubarMenu>
    </Menubar>
  )
}

const trigger = (name: string) => screen.getByRole('menuitem', { name })

describe('Menubar', () => {
  it('renders a menubar of triggers, with no menu open', () => {
    render(<Editor />)
    const bar = screen.getByRole('menubar')
    expect(bar.dataset.slot).toBe('menubar')
    expect(trigger('File').dataset.slot).toBe('menubar-trigger')
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('opens on click, runs the item and closes', async () => {
    const onNew = vi.fn()
    render(<Editor onNew={onNew} />)
    await userEvent.click(trigger('File'))
    expect(screen.getByRole('menu').dataset.slot).toBe('menubar-content')
    expect(trigger('Delete').dataset.variant).toBe('destructive')
    await userEvent.click(screen.getByRole('menuitem', { name: /New/ }))
    expect(onNew).toHaveBeenCalledOnce()
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('opens from the keyboard, moves between menus with the arrows and closes on Escape', async () => {
    render(<Editor />)
    trigger('File').focus()
    await userEvent.keyboard('{ArrowDown}')
    expect(screen.getByRole('menu').textContent).toContain('New')
    await userEvent.keyboard('{ArrowRight}')
    expect(screen.getByRole('menu').textContent).toContain('Word wrap')
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('menu')).toBeNull()
    expect(document.activeElement).toBe(trigger('View'))
  })

  it('toggles checkbox items and picks one radio item', async () => {
    render(<Editor />)
    await userEvent.click(trigger('View'))
    await userEvent.click(screen.getByRole('menuitemcheckbox', { name: 'Word wrap' }))
    await userEvent.click(trigger('View'))
    expect(screen.getByRole('menuitemcheckbox', { name: 'Word wrap' }).dataset.state).toBe(
      'checked',
    )
    expect(screen.getByRole('menuitemradio', { name: '100%' }).dataset.state).toBe('checked')
    await userEvent.click(screen.getByRole('menuitemradio', { name: '150%' }))
    await userEvent.click(trigger('View'))
    expect(screen.getByRole('menuitemradio', { name: '150%' }).dataset.state).toBe('checked')
    expect(screen.getByRole('menuitemradio', { name: '100%' }).dataset.state).toBe('unchecked')
  })
})
