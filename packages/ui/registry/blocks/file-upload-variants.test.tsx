import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { FileUpload02 } from './file-upload-02'
import { FileUpload03 } from './file-upload-03'
import { FileUpload04 } from './file-upload-04'
import { FileUpload05, type ImportRow, parseCsv } from './file-upload-05'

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
  URL.createObjectURL = vi.fn(() => 'blob:photo')
  URL.revokeObjectURL = vi.fn()
})

afterEach(() => {
  reduce = false
  vi.useRealTimers()
})

const png = (name = 'me.png') => new File(['x'], name, { type: 'image/png' })

/** The picker input of the nth dropzone on the page. */
const pickInto = (files: File[], nth = 0) => {
  const input = document.querySelectorAll<HTMLInputElement>('[data-slot=dropzone-input]')[nth]
  if (!input) throw new Error('no dropzone input')
  fireEvent.change(input, { target: { files } })
}

/** jsdom has no DragEvent; a plain event with a stubbed dataTransfer is enough for the listeners. */
const drag = (type: string, target: EventTarget = window, files: File[] = []) => {
  const event = new Event(type, { bubbles: true, cancelable: true })
  Object.defineProperty(event, 'dataTransfer', {
    value: { types: ['Files'], items: files.length ? files : [1, 2], files, dropEffect: 'none' },
  })
  act(() => {
    target.dispatchEvent(event)
  })
  return event
}

describe('FileUpload02', () => {
  it('crops a picked photo and uploads it with a ring of progress', async () => {
    const user = userEvent.setup()
    const onUploaded = vi.fn()
    const upload = vi.fn(
      async (_blob: Blob, { onProgress }: { onProgress: (p: number) => void }) => {
        onProgress(0.5)
      },
    )
    render(<FileUpload02 upload={upload} onUploaded={onUploaded} />)
    expect(screen.getByRole('region', { name: 'Profile photo' })).toBeTruthy()
    pickInto([png()])
    expect(await screen.findByText(/Drag the circle/)).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Save photo' }))
    expect(await screen.findByText('Photo updated')).toBeTruthy()
    expect(upload).toHaveBeenCalledTimes(1)
    expect(onUploaded).toHaveBeenCalledTimes(1)
    expect(screen.queryByText(/Drag the circle/)).toBeNull()
  })

  it('keeps the crop after a failure so retry sends it again', async () => {
    const user = userEvent.setup()
    const upload = vi
      .fn()
      .mockRejectedValueOnce(new Error('Server is down.'))
      .mockResolvedValueOnce(undefined)
    render(<FileUpload02 upload={upload} />)
    pickInto([png()])
    await user.click(await screen.findByRole('button', { name: 'Save photo' }))
    expect(await screen.findByText('Server is down.')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Retry' }))
    expect(await screen.findByText('Photo updated')).toBeTruthy()
    expect(upload.mock.calls[1]?.[0]).toBe(upload.mock.calls[0]?.[0])
  })

  it('cancels a crop and removes the photo for initials', async () => {
    const user = userEvent.setup()
    const onRemove = vi.fn()
    render(<FileUpload02 name="Grace Hopper" onRemove={onRemove} />)
    pickInto([png()])
    await user.click(await screen.findByRole('button', { name: 'Cancel' }))
    expect(screen.queryByText(/Drag the circle/)).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Remove' }))
    expect(onRemove).toHaveBeenCalled()
    expect(screen.getByText('GH')).toBeTruthy()
  })
})

describe('FileUpload03', () => {
  const seeds = [
    // Big enough that the simulation does not finish during the test.
    { name: 'a.mov', size: 1e12, progress: 0.2 },
    { name: 'b.zip', size: 1e12, status: 'paused' as const, progress: 0.4 },
  ]

  it('pauses, resumes, cancels and folds the queue', async () => {
    const user = userEvent.setup()
    render(<FileUpload03 defaultQueue={seeds} />)
    expect(screen.getByText('Uploading 1 item')).toBeTruthy()
    expect(screen.getByText('Paused · 40%')).toBeTruthy()

    await user.click(screen.getByRole('button', { name: 'Pause a.mov' }))
    expect(screen.getByText('2 uploads stopped')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Resume b.zip' }))
    expect(screen.getByText('Uploading 1 item')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Cancel b.zip' }))
    expect(screen.getByText('Canceled')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Retry b.zip' })).toBeTruthy()

    const fold = screen.getByRole('button', { name: 'Collapse uploads' })
    await user.click(fold)
    expect(fold.getAttribute('aria-expanded')).toBe('false')
    expect(document.getElementById(fold.getAttribute('aria-controls') ?? '')?.hidden).toBe(true)
  })

  it('shows the overlay for a file drag over the window and uploads the drop', async () => {
    const onUploaded = vi.fn()
    render(
      <FileUpload03
        title="Specs"
        defaultQueue={[]}
        upload={async () => {}}
        onUploaded={onUploaded}
      />,
    )
    drag('dragenter', document.body)
    expect(screen.getByText('Drop to upload to Specs')).toBeTruthy()
    expect(screen.getByText('2 files')).toBeTruthy()
    const file = new File(['x'], 'spec.pdf', { type: 'application/pdf' })
    const drop = drag('drop', document.body, [file])
    expect(drop.defaultPrevented).toBe(true)
    expect(screen.queryByText('Drop to upload to Specs')).toBeNull()
    await waitFor(() => expect(onUploaded).toHaveBeenCalled())
    expect(screen.getAllByText('spec.pdf').length).toBeGreaterThan(0)
  })

  it('steps aside for another drop target and on reduced motion still works', () => {
    reduce = true
    render(<FileUpload03 title="Specs" defaultQueue={[]} />)
    // Another drop target cancels dragover before the window sees it.
    const other = document.createElement('div')
    other.addEventListener('dragover', (event) => event.preventDefault())
    document.body.append(other)
    drag('dragenter', document.body)
    expect(screen.getByText('Drop to upload to Specs')).toBeTruthy()
    drag('dragover', other)
    expect(screen.queryByText('Drop to upload to Specs')).toBeNull()
    drag('dragleave', document.body)
    other.remove()
  })
})

describe('FileUpload04', () => {
  const photos = [
    { name: 'one.png', src: '/1.png' },
    { name: 'two.png', src: '/2.png' },
    { name: 'three.png', src: '/3.png' },
  ]
  const order = () =>
    screen.getAllByRole('button', { name: /^\d\. / }).map((tile) => tile.getAttribute('aria-label'))

  it('makes any photo the cover by moving it first', async () => {
    const user = userEvent.setup()
    const onPhotosChange = vi.fn()
    render(<FileUpload04 defaultPhotos={photos} onPhotosChange={onPhotosChange} />)
    expect(order()).toEqual(['1. one.png, Cover', '2. two.png', '3. three.png'])
    await user.click(screen.getByRole('button', { name: 'Make cover: three.png' }))
    expect(order()).toEqual(['1. three.png, Cover', '2. one.png', '3. two.png'])
    expect(onPhotosChange.mock.lastCall?.[0].map((p: { name: string }) => p.name)).toEqual([
      'three.png',
      'one.png',
      'two.png',
    ])
    expect(screen.getByText('three.png is the cover now.')).toBeTruthy()
  })

  it('reorders with the keyboard and removes a photo', async () => {
    const user = userEvent.setup()
    render(<FileUpload04 defaultPhotos={photos} />)
    screen.getByRole('button', { name: '1. one.png, Cover' }).focus()
    await user.keyboard(' ')
    await user.keyboard('{ArrowRight}')
    await user.keyboard(' ')
    expect(order()).toEqual(['1. two.png, Cover', '2. one.png', '3. three.png'])
    await user.click(screen.getByRole('button', { name: 'Remove one.png' }))
    expect(order()).toEqual(['1. two.png, Cover', '2. three.png'])
  })

  it('uploads added photos on their tiles and stops at the limit', async () => {
    const upload = vi.fn(async () => {})
    render(<FileUpload04 defaultPhotos={photos} maxPhotos={4} upload={upload} />)
    pickInto([png('four.png')])
    expect(await screen.findByRole('button', { name: '4. four.png' })).toBeTruthy()
    await waitFor(() => expect(screen.queryByRole('progressbar')).toBeNull())
    expect(upload).toHaveBeenCalledTimes(1)
    expect(screen.getByText('4 of 4 photos')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Add photos' })).toBeNull()
  })
})

describe('parseCsv', () => {
  it('reads quotes, doubled quotes, line breaks in cells and CRLF', () => {
    expect(parseCsv('\uFEFFa,b\r\n"x, y","say ""hi"""\n"two\nlines",\n\n')).toEqual([
      ['a', 'b'],
      ['x, y', 'say "hi"'],
      ['two\nlines', ''],
    ])
  })
})

describe('FileUpload05', () => {
  it('maps the sample, flags bad rows and imports the good ones', async () => {
    const user = userEvent.setup()
    const onImport = vi.fn(async (_rows: ImportRow[]) => {})
    render(<FileUpload05 onImport={onImport} />)
    await user.click(screen.getByRole('button', { name: 'Try the sample file' }))
    expect((screen.getByLabelText(/Email/) as HTMLSelectElement).value).toBe('1')
    expect((screen.getByLabelText(/Plan/) as HTMLSelectElement).value).toBe('3')
    expect(document.activeElement?.textContent).toBe('Map columns')

    await user.click(screen.getByRole('button', { name: 'Continue' }))
    expect(screen.getByText('5 rows ready')).toBeTruthy()
    expect(screen.getByText('3 rows with problems')).toBeTruthy()
    expect(screen.getByText('Not an email address')).toBeTruthy()
    await user.click(screen.getByLabelText('Only rows with problems'))
    expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(4)

    await user.click(screen.getByRole('button', { name: 'Import 5 rows' }))
    expect(await screen.findByText('5 contacts imported')).toBeTruthy()
    expect(onImport.mock.calls[0]?.[0]).toHaveLength(5)
    expect(onImport.mock.calls[0]?.[0][0]).toEqual({
      name: 'Ada Lovelace',
      email: 'ada@analytical.io',
      company: 'Analytical Engines',
      plan: 'pro',
    })
    await user.click(screen.getByRole('button', { name: 'Import another file' }))
    expect(screen.getByRole('button', { name: 'Try the sample file' })).toBeTruthy()
  })

  it('will not continue until required fields are mapped', async () => {
    const user = userEvent.setup()
    render(<FileUpload05 />)
    await user.click(screen.getByRole('button', { name: 'Try the sample file' }))
    await user.selectOptions(screen.getByLabelText(/Full name/), '')
    await user.click(screen.getByRole('button', { name: 'Continue' }))
    expect(screen.getByRole('alert').textContent).toMatch(/Choose a column for Full name/)
    expect(screen.getByLabelText(/Full name/).getAttribute('aria-invalid')).toBe('true')
  })

  it('says when a file has no rows', async () => {
    render(<FileUpload05 />)
    pickInto([new File(['only,a,header'], 'empty.csv', { type: 'text/csv' })])
    expect((await screen.findByRole('alert')).textContent).toMatch(/no rows to import/)
  })
})
