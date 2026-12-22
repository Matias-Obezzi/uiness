import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { type FileEntry, Files01 } from './files-01'
import { Onboarding01, slugify } from './onboarding-01'

beforeAll(() => {
  window.matchMedia ??= ((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent: () => false,
  })) as typeof window.matchMedia
})

describe('Onboarding01', () => {
  it('turns a workspace name into a slug', () => {
    expect(slugify('  Acme Studio!  ')).toBe('acme-studio')
    expect(slugify('Café Ünïcode')).toBe('cafe-unicode')
  })

  it('checks each step before moving on, keeps values on Back and reports them at the end', async () => {
    const user = userEvent.setup()
    const onComplete = vi.fn()
    render(<Onboarding01 urlPrefix="acme.app/" onComplete={onComplete} />)

    expect(screen.getByRole('heading', { name: 'Tell us about you' })).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Next' }))
    expect(screen.getByText('Enter your name.')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Tell us about you' })).toBeTruthy()

    await user.type(screen.getByLabelText('Name'), 'Ana Ruiz')
    await user.click(screen.getByRole('button', { name: 'Next' }))
    const heading = screen.getByRole('heading', { name: 'Name your workspace' })
    expect(document.activeElement).toBe(heading)

    // The slug follows the name until it is edited by hand.
    await user.type(screen.getByLabelText('Workspace name'), 'Acme Studio')
    const slug = screen.getByLabelText('Workspace URL') as HTMLInputElement
    expect(slug.value).toBe('acme-studio')
    await user.clear(slug)
    await user.type(slug, 'ab')
    await user.click(screen.getByRole('button', { name: 'Next' }))
    expect(screen.getByText(/at least 3 lowercase/)).toBeTruthy()
    expect(slug.getAttribute('aria-invalid')).toBe('true')
    await user.type(slug, 'c')
    await user.type(screen.getByLabelText('Workspace name'), ' HQ')
    expect(slug.value).toBe('abc')

    // Back keeps what was typed.
    await user.click(screen.getByRole('button', { name: 'Back' }))
    expect((screen.getByLabelText('Name') as HTMLInputElement).value).toBe('Ana Ruiz')
    await user.click(screen.getByRole('button', { name: 'Next' }))
    expect((screen.getByLabelText('Workspace name') as HTMLInputElement).value).toBe(
      'Acme Studio HQ',
    )
    await user.click(screen.getByRole('button', { name: 'Next' }))

    await user.click(screen.getByRole('button', { name: 'Next' }))
    expect(screen.getByText('Pick a role.')).toBeTruthy()
    await user.click(screen.getByRole('radio', { name: 'Design' }))
    await user.click(screen.getByRole('checkbox', { name: /Track metrics/ }))
    await user.click(screen.getByRole('button', { name: 'Next' }))

    await user.type(screen.getByLabelText('Emails'), 'li@example.com,nope,')
    expect(screen.getByText('li@example.com')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Finish' }))

    expect(onComplete).toHaveBeenCalledWith({
      name: 'Ana Ruiz',
      avatarSeed: 0,
      workspace: 'Acme Studio HQ',
      slug: 'abc',
      role: 'design',
      goals: ['track'],
      invites: ['li@example.com'],
    })
    expect(screen.getByRole('heading', { name: 'You are all set' })).toBeTruthy()
    expect(screen.getByText('acme.app/abc')).toBeTruthy()
    expect(screen.getByText('Invites sent').nextElementSibling?.textContent).toBe('1')
  })

  it('shows only the steps it is given', async () => {
    const user = userEvent.setup()
    const onComplete = vi.fn()
    render(
      <Onboarding01
        steps={['workspace']}
        defaultValues={{ workspace: 'Globex' }}
        onComplete={onComplete}
      />,
    )
    expect((screen.getByLabelText('Workspace URL') as HTMLInputElement).value).toBe('globex')
    await user.click(screen.getByRole('button', { name: 'Finish' }))
    expect(onComplete).toHaveBeenCalledWith(expect.objectContaining({ slug: 'globex' }))
  })
})

const items: FileEntry[] = [
  { id: 'a', name: 'Alpha', parentId: null, kind: 'folder' },
  { id: 'b', name: 'Beta', parentId: null, kind: 'folder' },
  { id: 'a1', name: 'inside.txt', parentId: 'a', kind: 'file', size: 10, type: 'text/plain' },
  { id: 'f1', name: 'one.pdf', parentId: null, kind: 'file', size: 2048, type: 'application/pdf' },
  { id: 'f2', name: 'two.pdf', parentId: null, kind: 'file', size: 4096, type: 'application/pdf' },
]

const options = () => screen.getAllByRole('option')
const names = () => options().map((o) => o.getAttribute('aria-label'))
const selectedNames = () =>
  options()
    .filter((o) => o.getAttribute('aria-selected') === 'true')
    .map((o) => o.getAttribute('aria-label'))

describe('Files01', () => {
  it('lists folders first, opens them and walks back up', async () => {
    const user = userEvent.setup()
    render(<Files01 items={items} />)
    expect(names()).toEqual(['Alpha, Folder', 'Beta, Folder', 'one.pdf', 'two.pdf'])
    expect(screen.getByRole('tree', { name: 'Folders' })).toBeTruthy()

    await user.dblClick(screen.getByRole('option', { name: 'Alpha, Folder' }))
    expect(names()).toEqual(['inside.txt'])
    const crumbs = screen.getByRole('navigation', { name: 'Breadcrumb' })
    expect(within(crumbs).getByText('Alpha').getAttribute('aria-current')).toBe('page')
    expect(document.activeElement).toBe(screen.getByRole('option', { name: 'inside.txt' }))

    await user.keyboard('{Backspace}')
    expect(names()).toContain('one.pdf')

    await user.click(within(screen.getByRole('tree')).getByText('Beta'))
    expect(screen.getByRole('listbox', { name: 'Beta' })).toBeTruthy()
    await user.click(within(crumbs).getByRole('button', { name: 'My files' }))
    expect(screen.getByRole('listbox', { name: 'My files' })).toBeTruthy()
  })

  it('selects with click, Ctrl and Shift, and sums the selection', async () => {
    const user = userEvent.setup()
    render(<Files01 items={items} />)
    await user.click(screen.getByRole('option', { name: 'one.pdf' }))
    expect(selectedNames()).toEqual(['one.pdf'])
    expect(screen.getByRole('complementary', { name: 'Details' }).textContent).toContain('PDF')

    await user.keyboard('{Control>}')
    await user.click(screen.getByRole('option', { name: 'Alpha, Folder' }))
    await user.keyboard('{/Control}')
    expect(selectedNames()).toEqual(['Alpha, Folder', 'one.pdf'])

    await user.click(screen.getByRole('option', { name: 'Beta, Folder' }))
    await user.keyboard('{Shift>}')
    await user.click(screen.getByRole('option', { name: 'two.pdf' }))
    await user.keyboard('{/Shift}')
    expect(selectedNames()).toEqual(['Beta, Folder', 'one.pdf', 'two.pdf'])
    expect(screen.getByText('3 selected')).toBeTruthy()
  })

  it('moves focus and selection with the keyboard, renames with F2 and deletes', async () => {
    const user = userEvent.setup()
    const onRename = vi.fn()
    const onDelete = vi.fn()
    render(<Files01 items={items} defaultView="list" onRename={onRename} onDelete={onDelete} />)
    act(() => options()[0]?.focus())
    await user.keyboard('{ArrowDown}{ArrowDown}')
    expect(document.activeElement?.getAttribute('aria-label')).toBe('one.pdf')
    expect(selectedNames()).toEqual(['one.pdf'])
    await user.keyboard('{Shift>}{ArrowDown}{/Shift}')
    expect(selectedNames()).toEqual(['one.pdf', 'two.pdf'])

    await user.keyboard('{F2}')
    const field = screen.getByRole('textbox', { name: 'Rename' })
    await user.clear(field)
    await user.type(field, 'second.pdf{Enter}')
    expect(onRename).toHaveBeenCalledTimes(1)
    expect(onRename).toHaveBeenCalledWith('f2', 'second.pdf')
    expect(names()).toContain('second.pdf')

    await user.keyboard('{Control>}a{/Control}')
    expect(selectedNames()).toHaveLength(4)
    await user.keyboard('{Escape}')
    expect(selectedNames()).toHaveLength(0)

    await user.click(screen.getByRole('option', { name: 'Alpha, Folder' }))
    await user.keyboard('{Delete}')
    expect(onDelete).toHaveBeenCalledWith(['a'])
    expect(names()).not.toContain('Alpha, Folder')
    expect(screen.getByRole('status').textContent).toBe('Deleted 1')
  })

  it('moves files into a folder from the context menu', async () => {
    const user = userEvent.setup()
    const onMove = vi.fn()
    render(<Files01 items={items} onMove={onMove} />)
    fireEvent.contextMenu(screen.getByRole('option', { name: 'one.pdf' }), {
      clientX: 10,
      clientY: 10,
    })
    expect(selectedNames()).toEqual(['one.pdf'])
    const menu = await screen.findByRole('menu')
    const sub = within(menu).getByRole('menuitem', { name: 'Move to' })
    act(() => sub.focus())
    await user.keyboard('{ArrowRight}')
    const target = await screen.findByRole('menuitem', { name: 'Beta' })
    // Its own folder is not a destination.
    expect(screen.queryByRole('menuitem', { name: 'My files' })).toBeNull()
    await user.click(target)
    expect(onMove).toHaveBeenCalledWith(['f1'], 'b')
    expect(names()).not.toContain('one.pdf')
    expect(screen.getByRole('status').textContent).toBe('Moved 1 to Beta')
  })

  it('uploads dropped files into the open folder', async () => {
    const onUploaded = vi.fn()
    let finish: () => void = () => {}
    const upload = vi.fn(
      (_file: File, { onProgress }: { onProgress: (p: number) => void }) =>
        new Promise((resolve) => {
          onProgress(0.5)
          finish = () => resolve({ id: 'server-id' })
        }),
    )
    render(<Files01 items={items} upload={upload} onUploaded={onUploaded} />)
    const file = new File(['hello'], 'new.txt', { type: 'text/plain' })
    const zone = screen.getByRole('listbox').parentElement as HTMLElement
    const dataTransfer = { types: ['Files'], files: [file] }
    fireEvent.dragEnter(zone, { dataTransfer })
    expect(screen.getByText('Drop to upload to My files')).toBeTruthy()
    fireEvent.drop(zone, { dataTransfer })
    expect(upload).toHaveBeenCalledWith(file, expect.objectContaining({ folderId: null }))
    const list = screen.getByRole('list', { name: 'Uploading' })
    expect(within(list).getByRole('progressbar', { name: 'new.txt' })).toBeTruthy()
    await act(async () => finish())
    await waitFor(() => expect(names()).toContain('new.txt'))
    expect(onUploaded).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'server-id', name: 'new.txt', parentId: null }),
    )
    expect(screen.queryByRole('list', { name: 'Uploading' })).toBeNull()
  })
})
