import { fireEvent, render, screen } from '@testing-library/react'
import { FileArchiveIcon, FileCodeIcon, FileIcon, FileImageIcon, FileTextIcon } from 'lucide-react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Attachments, fileTypeIcon } from './attachments'

afterEach(() => {
  vi.unstubAllGlobals()
})

const png = () => new File(['x'], 'cat.png', { type: 'image/png' })
const stubUrls = (create: () => string, revoke = vi.fn()) =>
  vi.stubGlobal(
    'URL',
    class extends URL {
      static createObjectURL = create
      static revokeObjectURL = revoke
    },
  )

describe('fileTypeIcon', () => {
  it('picks by MIME type, then by extension', () => {
    expect(fileTypeIcon('image/png', 'a')).toBe(FileImageIcon)
    expect(fileTypeIcon('', 'src.ZIP')).toBe(FileArchiveIcon)
    expect(fileTypeIcon('', 'app.tsx')).toBe(FileCodeIcon)
    expect(fileTypeIcon('application/pdf', 'doc.pdf')).toBe(FileTextIcon)
    expect(fileTypeIcon('text/plain', 'notes')).toBe(FileTextIcon)
    expect(fileTypeIcon('', 'mystery')).toBe(FileIcon)
  })
})

describe('Attachments', () => {
  it('shows a thumbnail from the file and revokes it on unmount', () => {
    const create = vi.fn(() => 'blob:cat')
    const revoke = vi.fn()
    stubUrls(create, revoke)
    const { container, unmount } = render(<Attachments items={[{ id: '1', file: png() }]} />)
    expect(container.querySelector('img')?.getAttribute('src')).toBe('blob:cat')
    expect(screen.getByText('cat.png')).toBeTruthy()
    expect(screen.getByText('1 B')).toBeTruthy()
    unmount()
    expect(revoke).toHaveBeenCalledWith('blob:cat')
  })

  it('uses an uploaded url without making an object URL, and an icon for other files', () => {
    const create = vi.fn(() => 'blob:x')
    stubUrls(create)
    const { container } = render(
      <Attachments
        items={[
          { id: '1', file: png(), url: '/cat.png' },
          { id: '2', name: 'report.pdf', size: 2.5 * 1024 * 1024, type: 'application/pdf' },
        ]}
      />,
    )
    expect(create).not.toHaveBeenCalled()
    expect(container.querySelectorAll('img')).toHaveLength(1)
    expect(screen.getByText('2.5 MB')).toBeTruthy()
    expect(screen.getByRole('list', { name: 'Attachments' })).toBeTruthy()
  })

  it('shows a progress ring while uploading', () => {
    render(<Attachments items={[{ id: '1', name: 'a.txt', size: 10, progress: 42.4 }]} />)
    const bar = screen.getByRole('progressbar', { name: 'Uploading a.txt' })
    expect(bar.getAttribute('aria-valuenow')).toBe('42')
    expect(screen.getByText('42%')).toBeTruthy()
  })

  it('shows the error with a retry, and removes', () => {
    const onRetry = vi.fn()
    const onRemove = vi.fn()
    render(
      <Attachments
        items={[{ id: 'f', name: 'a.txt', progress: 30, error: 'Too large' }]}
        onRetry={onRetry}
        onRemove={onRemove}
      />,
    )
    expect(screen.getByRole('alert').textContent).toBe('Too large')
    expect(screen.queryByRole('progressbar')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Retry a.txt' }))
    fireEvent.click(screen.getByRole('button', { name: 'Remove a.txt' }))
    expect(onRetry).toHaveBeenCalledWith('f')
    expect(onRemove).toHaveBeenCalledWith('f')
  })

  it('has no buttons without handlers, and nothing for an empty list', () => {
    const { container, rerender } = render(<Attachments items={[{ id: '1', name: 'a' }]} />)
    expect(screen.queryByRole('button')).toBeNull()
    rerender(<Attachments items={[]} />)
    expect(container.innerHTML).toBe('')
  })
})
