import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ShareDialog, type ShareMember } from './share-dialog'

const members: ShareMember[] = [
  { id: 'o', name: 'Olga Owner', email: 'olga@example.com', role: 'owner' },
  { id: 'b', name: 'Ben Cho', email: 'ben@example.com', role: 'editor' },
]

const setup = (props: Partial<React.ComponentProps<typeof ShareDialog>> = {}) =>
  render(<ShareDialog open link="https://example.com/doc" members={members} {...props} />)

describe('ShareDialog', () => {
  it('is a named dialog listing the people with access', () => {
    setup({ title: 'Share "Roadmap"' })
    const dialog = screen.getByRole('dialog', { name: 'Share "Roadmap"' })
    expect(within(dialog).getByText('Olga Owner')).toBeTruthy()
    expect(within(dialog).getByText('Owner')).toBeTruthy()
    expect(within(dialog).getByRole('combobox', { name: 'Role of Ben Cho' }).textContent).toContain(
      'Editor',
    )
    expect(within(dialog).queryByRole('combobox', { name: 'Role of Olga Owner' })).toBeNull()
  })

  it('invites the addresses typed with the role picked', async () => {
    const onInvite = vi.fn()
    setup({ onInvite })
    const field = screen.getByRole('textbox', { name: 'Add people by email' })
    await userEvent.type(field, 'ana@example.com, cleo@example.com{Enter}')
    expect(onInvite).toHaveBeenCalledWith(['ana@example.com', 'cleo@example.com'], 'viewer')
    expect((field as HTMLInputElement).value).toBe('')
  })

  it('refuses an address that is not one, and says why', async () => {
    const onInvite = vi.fn()
    setup({ onInvite })
    const field = screen.getByRole('textbox', { name: 'Add people by email' })
    await userEvent.type(field, 'ana@example{Enter}')
    expect(onInvite).not.toHaveBeenCalled()
    expect(field.getAttribute('aria-invalid')).toBe('true')
    expect(screen.getByRole('alert').textContent).toMatch(/valid email/)
  })

  it('changes a role and removes access from the role menu', async () => {
    const onRoleChange = vi.fn()
    const onRemove = vi.fn()
    setup({ onRoleChange, onRemove })
    await userEvent.click(screen.getByRole('combobox', { name: 'Role of Ben Cho' }))
    await userEvent.click(await screen.findByRole('option', { name: 'Commenter' }))
    expect(onRoleChange).toHaveBeenCalledWith('b', 'commenter')
    await userEvent.click(screen.getByRole('combobox', { name: 'Role of Ben Cho' }))
    await userEvent.click(await screen.findByRole('option', { name: 'Remove access' }))
    expect(onRemove).toHaveBeenCalledWith('b')
  })

  it('opens the link to anyone and sets their role', async () => {
    const onAccessChange = vi.fn()
    const { rerender } = setup({ onAccessChange })
    expect(screen.queryByRole('combobox', { name: 'Role for anyone with the link' })).toBeNull()
    await userEvent.click(screen.getByRole('combobox', { name: 'Who can open the link' }))
    await userEvent.click(await screen.findByRole('option', { name: 'Anyone with the link' }))
    expect(onAccessChange).toHaveBeenCalledWith('link', 'viewer')
    rerender(
      <ShareDialog
        open
        link="https://example.com/doc"
        members={members}
        access="link"
        onAccessChange={onAccessChange}
      />,
    )
    expect(screen.getByText(/Anyone on the internet/)).toBeTruthy()
    await userEvent.click(screen.getByRole('combobox', { name: 'Role for anyone with the link' }))
    await userEvent.click(await screen.findByRole('option', { name: 'Editor' }))
    expect(onAccessChange).toHaveBeenLastCalledWith('link', 'editor')
  })

  it('shows the embed code in its own tab', async () => {
    setup({ embedCode: '<iframe src="https://example.com/embed"></iframe>' })
    await userEvent.click(screen.getByRole('tab', { name: 'Embed' }))
    expect(
      (screen.getByRole('textbox', { name: 'Embed code' }) as HTMLTextAreaElement).value,
    ).toContain('iframe')
    expect(screen.getByRole('button', { name: 'Copy code' })).toBeTruthy()
  })

  it('has a copy link button and no embed tab by default', () => {
    setup()
    expect(screen.getByRole('button', { name: 'Copy link' })).toBeTruthy()
    expect(screen.queryByRole('tab')).toBeNull()
  })
})
