import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { Files02 } from './files-02'
import { Files03 } from './files-03'
import { Files04 } from './files-04'
import { Files05 } from './files-05'

let reduce = false

beforeAll(() => {
  window.matchMedia = ((query: string) => ({
    matches: reduce && query.includes('reduce'),
    media: query,
    onchange: null,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent: () => false,
  })) as typeof window.matchMedia
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver
  Element.prototype.hasPointerCapture ??= () => false
})

describe('Files02', () => {
  it('opens a column per folder on the path and previews the file at the end', () => {
    render(<Files02 />)
    // My files > Projects > Website > Assets, then gallery-1.png's preview.
    expect(screen.getAllByRole('listbox').map((l) => l.getAttribute('aria-label'))).toEqual([
      'My files',
      'Projects',
      'Website',
      'Assets',
    ])
    expect(screen.getByRole('complementary', { name: 'Preview' })).toBeTruthy()
    expect(screen.getByRole('option', { name: 'Projects, Folder' }).ariaSelected).toBe('true')
  })

  it('walks the columns with the arrows and type-ahead, and opens with Enter', async () => {
    const user = userEvent.setup()
    const onOpen = vi.fn()
    render(<Files02 onOpen={onOpen} />)
    screen.getByRole('option', { name: 'gallery-1.png' }).focus()
    await user.keyboard('{ArrowDown}')
    expect(document.activeElement).toBe(screen.getByRole('option', { name: 'gallery-2.png' }))
    await user.keyboard('{Enter}')
    expect(onOpen).toHaveBeenCalledWith(expect.objectContaining({ id: 'photo-2' }))
    // Left goes back to the folder; the preview closes and the folder's column stays.
    await user.keyboard('{ArrowLeft}')
    expect(document.activeElement).toBe(screen.getByRole('option', { name: 'Assets, Folder' }))
    expect(screen.queryByRole('complementary', { name: 'Preview' })).toBeNull()
    await user.keyboard('{ArrowLeft}{ArrowLeft}')
    expect(screen.getAllByRole('listbox')).toHaveLength(2)
    await user.keyboard('d')
    expect(document.activeElement).toBe(screen.getByRole('option', { name: 'Documents, Folder' }))
    await user.keyboard('{ArrowRight}')
    expect(document.activeElement).toBe(screen.getByRole('option', { name: 'Budget 2027.xlsx' }))
  })

  it('scrolls to the newest column without smooth motion when motion is reduced', async () => {
    const user = userEvent.setup()
    const scrollTo = vi.fn()
    Element.prototype.scrollTo = scrollTo
    reduce = true
    render(<Files02 />)
    await user.click(screen.getByRole('option', { name: 'Brand, Folder' }))
    expect(scrollTo).toHaveBeenLastCalledWith(expect.objectContaining({ behavior: 'auto' }))
    reduce = false
  })

  it('goes back to a folder from the path bar', async () => {
    const user = userEvent.setup()
    render(<Files02 />)
    await user.click(screen.getByRole('button', { name: 'My files' }))
    expect(screen.getAllByRole('listbox')).toHaveLength(1)
    expect(screen.getByText('3 items')).toBeTruthy()
  })
})

describe('Files03', () => {
  it('moves through files with the buttons, the arrows and the filmstrip', async () => {
    const user = userEvent.setup()
    render(<Files03 />)
    const stage = () => document.querySelector<HTMLElement>('[data-kind]')
    expect(screen.getByRole('img', { name: 'gallery-1.png' })).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Next file' }))
    // A PDF without a URL shows blank pages.
    expect(screen.getByRole('img', { name: 'Q4 report.pdf, 4 pages' })).toBeTruthy()
    expect(stage()?.className).toContain('slide-in-from-right')
    await user.click(screen.getByRole('button', { name: 'Previous file' }))
    expect(stage()?.className).toContain('slide-in-from-left')
    // Before the first wraps to the last.
    await user.click(screen.getByRole('button', { name: 'Previous file' }))
    expect(screen.getByText('No preview for this file.')).toBeTruthy()

    const strip = screen.getByRole('listbox', { name: 'Files' })
    await user.click(within(strip).getByRole('option', { name: 'use-debounce.ts' }))
    expect(stage()?.dataset.kind).toBe('code')
    expect(screen.getByText(/export function useDebounce/)).toBeTruthy()
    await user.keyboard('{ArrowRight}')
    expect(stage()?.dataset.kind).toBe('audio')
    expect(document.activeElement).toBe(
      within(strip).getByRole('option', { name: 'Voice memo.m4a' }),
    )
    expect(screen.getByRole('slider')).toBeTruthy()
  })

  it('opens full screen in a dialog and downloads', async () => {
    const user = userEvent.setup()
    const onDownload = vi.fn()
    render(<Files03 defaultFile="zip" onDownload={onDownload} />)
    await user.click(screen.getByRole('button', { name: 'Full screen' }))
    const dialog = screen.getByRole('dialog', { name: 'Assets.zip' })
    await user.click(within(dialog).getAllByRole('button', { name: 'Download' })[0] as HTMLElement)
    expect(onDownload).toHaveBeenCalledWith(expect.objectContaining({ id: 'zip' }))
  })
})

describe('Files04', () => {
  it('deletes picked files after asking, and the meter and free space follow', async () => {
    const user = userEvent.setup()
    const onDelete = vi.fn()
    render(<Files04 onDelete={onDelete} />)
    const meter = screen.getByRole('meter', { name: 'By type' })
    expect(meter.getAttribute('aria-valuetext')).toMatch(/almost full/)
    expect(screen.getByRole('button', { name: 'Delete' })).toHaveProperty('disabled', true)
    await user.click(screen.getByRole('checkbox', { name: /Wedding 4K\.mov/ }))
    await user.click(screen.getByRole('checkbox', { name: /Drone footage/ }))
    await user.click(screen.getByRole('button', { name: 'Delete 2' }))
    await user.click(screen.getByRole('button', { name: 'Confirm' }))
    expect(onDelete).toHaveBeenCalledWith(['wedding', 'drone'])
    expect(await screen.findAllByText('Freed 21 GB')).not.toHaveLength(0)
    expect(screen.queryByText('Wedding 4K.mov')).toBeNull()
    expect(screen.getByText('21 GB freed')).toBeTruthy()
    // 86.4 − 20.5 GB leaves the meter under its warning.
    expect(meter.getAttribute('aria-valuetext')).not.toMatch(/almost full/)
  })

  it('runs a cleanup suggestion once', async () => {
    const user = userEvent.setup()
    const onCleanup = vi.fn()
    render(<Files04 onCleanup={onCleanup} />)
    await user.click(screen.getByRole('button', { name: 'Empty trash' }))
    await user.click(screen.getByRole('button', { name: 'Confirm' }))
    expect(onCleanup).toHaveBeenCalledWith('trash')
    expect(await screen.findAllByText('Freed 4.2 GB')).not.toHaveLength(0)
  })
})

describe('Files05', () => {
  const now = new Date('2026-12-22T12:00:00')
  const at = (hours: number) => new Date(now.getTime() - hours * 3600000).toISOString()
  const me = { name: 'You' }
  const files = [
    { id: 'a', name: 'Today.pdf', owner: me, opened: at(1) },
    {
      id: 'b',
      name: 'Old.pdf',
      owner: { name: 'Ana' },
      opened: at(60),
      shared: true,
      sharedAt: at(70),
    },
  ]

  it('groups recent files by day and lists what was shared', async () => {
    const user = userEvent.setup()
    render(<Files05 now={now} files={files} activity={[]} />)
    expect(screen.getByText('Today')).toBeTruthy()
    expect(screen.getByText('Earlier')).toBeTruthy()
    await user.click(screen.getByRole('tab', { name: 'Shared with me' }))
    const panel = screen.getByRole('tabpanel')
    expect(within(panel).getByText('Old.pdf')).toBeTruthy()
    expect(within(panel).queryByText('Today.pdf')).toBeNull()
    expect(within(panel).getByText(/^Ana shared/)).toBeTruthy()
  })

  it('stars files and pins folders in place', async () => {
    const user = userEvent.setup()
    const onStar = vi.fn()
    const onPin = vi.fn()
    const onOpen = vi.fn()
    render(<Files05 now={now} files={files} onStar={onStar} onPin={onPin} onOpen={onOpen} />)
    await user.click(screen.getByRole('button', { name: 'Star Today.pdf' }))
    expect(onStar).toHaveBeenCalledWith('a', true)
    await user.click(screen.getByRole('tab', { name: 'Starred' }))
    expect(within(screen.getByRole('tabpanel')).getByText('Today.pdf')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Today.pdf' }))
    expect(onOpen).toHaveBeenCalledWith(expect.objectContaining({ id: 'a' }))

    const research = screen.getByRole('button', { name: 'Pin Research' })
    expect(research.getAttribute('aria-pressed')).toBe('false')
    await user.click(research)
    expect(onPin).toHaveBeenCalledWith('research', true)
    // Pinned folders move to the front.
    const names = screen.getAllByRole('button', { name: /^Pin / }).map((b) => b.ariaLabel)
    expect(names.indexOf('Pin Research')).toBeLessThan(names.indexOf('Pin Finance'))
  })
})
