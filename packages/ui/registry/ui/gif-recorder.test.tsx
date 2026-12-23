import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { encodeGif, GifRecorder } from './gif-recorder'

/** A `size` square frame of one solid color. */
const solid = (size: number, [r, g, b]: number[], delay = 100) => {
  const data = new Uint8ClampedArray(size * size * 4)
  for (let i = 0; i < data.length; i += 4) data.set([r ?? 0, g ?? 0, b ?? 0, 255], i)
  return { data, width: size, height: size, delay }
}

const header = (bytes: Uint8Array) => String.fromCharCode(...bytes.slice(0, 6))

describe('encodeGif', () => {
  const frames = [solid(8, [255, 0, 0]), solid(8, [0, 255, 0]), solid(8, [0, 0, 255])]

  it.each(['shared', 'frame'] as const)('makes a GIF with a %s palette', async (palette) => {
    const onProgress = vi.fn()
    const bytes = await encodeGif(frames, { palette, onProgress })
    expect(header(bytes)).toBe('GIF89a')
    // Width and height, little-endian, then the trailer at the end.
    expect([bytes[6], bytes[8]]).toEqual([8, 8])
    expect(bytes.at(-1)).toBe(0x3b)
    expect(onProgress.mock.calls.map(([n]) => n)).toEqual([1 / 3, 2 / 3, 1])
  })

  it('gives one palette in all when shared, so the file is smaller', async () => {
    const shared = await encodeGif(frames, { palette: 'shared' })
    const each = await encodeGif(frames, { palette: 'frame' })
    expect(shared.length).toBeLessThan(each.length)
  })

  it('stops when aborted', async () => {
    const controller = new AbortController()
    controller.abort()
    await expect(encodeGif(frames, { signal: controller.signal })).rejects.toThrow()
  })
})

describe('GifRecorder', () => {
  it('says so when there is no canvas to record', () => {
    render(
      <GifRecorder>
        <p>No canvas here</p>
      </GifRecorder>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Record' }))
    expect(screen.getByRole('alert').textContent).toBe('There is no canvas to record.')
  })

  it('uses its own words', () => {
    render(<GifRecorder labels={{ record: 'Grabar' }} />)
    expect(screen.getByRole('button', { name: 'Grabar' })).toBeTruthy()
  })
})
