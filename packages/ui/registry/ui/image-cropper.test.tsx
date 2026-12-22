import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import {
  boxRatio,
  clampView,
  ImageCropper,
  initialBox,
  moveBox,
  resizeBox,
  toNatural,
  zoomAt,
} from './image-cropper'

const close = (box: object, expected: Record<string, number>) => {
  for (const [key, value] of Object.entries(expected)) {
    expect((box as Record<string, number>)[key]).toBeCloseTo(value, 6)
  }
}

describe('geometry', () => {
  it('starts centered, and inside the frame whatever the ratio', () => {
    close(initialBox(), { x: 0.1, y: 0.1, width: 0.8, height: 0.8 })
    // A square crop on a 2:1 image: half as wide in frame fractions as it is tall.
    const ratio = boxRatio(1, 2) ?? 0
    expect(ratio).toBe(2)
    close(initialBox(ratio), { x: 0.3, y: 0.1, width: 0.4, height: 0.8 })
    expect(boxRatio(undefined, 2)).toBeUndefined()
  })

  it('moves the box but stops it at the edges', () => {
    const box = { x: 0.1, y: 0.1, width: 0.5, height: 0.5 }
    close(moveBox(box, 0.2, -0.05), { x: 0.3, y: 0.05 })
    close(moveBox(box, 1, -1), { x: 0.5, y: 0, width: 0.5, height: 0.5 })
  })

  it('resizes a free box from any handle, within the frame and above the minimum', () => {
    const box = { x: 0.2, y: 0.2, width: 0.4, height: 0.4 }
    close(resizeBox(box, 'se', 0.1, 0.2), { x: 0.2, y: 0.2, width: 0.5, height: 0.6 })
    close(resizeBox(box, 'nw', -1, -1), { x: 0, y: 0, width: 0.6, height: 0.6 })
    close(resizeBox(box, 'e', -1, 0), { x: 0.2, width: 0.05 })
    close(resizeBox(box, 'n', 0.5, 0.1), { x: 0.2, y: 0.3, width: 0.4, height: 0.3 })
  })

  it('keeps the ratio while resizing, and the box in the frame', () => {
    const box = { x: 0.2, y: 0.2, width: 0.2, height: 0.4 }
    // A corner follows the axis that moved more.
    close(resizeBox(box, 'se', 0.1, 0, 2), { x: 0.2, y: 0.2, width: 0.3, height: 0.6 })
    close(resizeBox(box, 'se', 0, 0.1, 2), { width: 0.25, height: 0.5 })
    // Growing as far as the bottom edge allows: 0.8 tall, so 0.4 wide.
    close(resizeBox(box, 'se', 1, 1, 2), { width: 0.4, height: 0.8 })
    // A side handle grows from the middle of the other sides, as far as the nearest edge.
    close(resizeBox(box, 'e', 0.1, 0, 2), { x: 0.2, width: 0.3, height: 0.6, y: 0.1 })
    close(resizeBox(box, 'e', 0.5, 0, 2), { x: 0.2, width: 0.4, height: 0.8, y: 0 })
  })

  it('keeps a zoomed image covering the frame, and zooms about a point', () => {
    close(clampView({ x: 0.5, y: -5, zoom: 2 }), { x: 0, y: -1, zoom: 2 })
    close(clampView({ x: 0, y: 0, zoom: 10 }), { zoom: 4 })
    // Zooming to 2× about the middle puts the image's middle in the middle.
    close(zoomAt({ x: 0, y: 0, zoom: 1 }, 2, 0.5, 0.5), { x: -0.5, y: -0.5, zoom: 2 })
    // Zooming back out never leaves an empty edge.
    close(zoomAt({ x: -1, y: -1, zoom: 2 }, 1, 0, 0), { x: 0, y: 0, zoom: 1 })
  })

  it('converts the box to whole pixels of the image, through the zoom', () => {
    const natural = { width: 1000, height: 500 }
    const box = { x: 0.25, y: 0.5, width: 0.5, height: 0.25 }
    expect(toNatural(box, { x: 0, y: 0, zoom: 1 }, natural)).toEqual({
      x: 250,
      y: 250,
      width: 500,
      height: 125,
    })
    expect(toNatural(box, { x: -0.5, y: -0.5, zoom: 2 }, natural)).toEqual({
      x: 375,
      y: 250,
      width: 250,
      height: 63,
    })
    // Rounding never runs past the edge of the image.
    expect(
      toNatural({ x: 0.0006, y: 0, width: 0.9996, height: 1 }, { x: 0, y: 0, zoom: 1 }, natural),
    ).toEqual({ x: 1, y: 0, width: 999, height: 500 })
  })
})

describe('ImageCropper', () => {
  function setup(props: Partial<React.ComponentProps<typeof ImageCropper>> = {}) {
    const onCropComplete = vi.fn()
    render(
      <ImageCropper src="/photo.png" alt="A pier" onCropComplete={onCropComplete} {...props} />,
    )
    const image = screen.getByRole('img', { name: 'A pier' })
    Object.defineProperty(image, 'naturalWidth', { value: 1000 })
    Object.defineProperty(image, 'naturalHeight', { value: 500 })
    fireEvent.load(image)
    return { onCropComplete, box: screen.getByRole('group', { name: 'Crop area' }) }
  }

  it('reports the starting crop in pixels of the image once it loads', () => {
    const { onCropComplete } = setup({ aspect: 1 })
    expect(onCropComplete).toHaveBeenLastCalledWith({ x: 300, y: 50, width: 400, height: 400 })
  })

  it('makes a circle crop square', () => {
    const { onCropComplete, box } = setup({ shape: 'circle' })
    expect(box.className).toMatch(/rounded-full/)
    const area = onCropComplete.mock.lastCall?.[0]
    expect(area.width).toBe(area.height)
  })

  it('moves the box with the arrows and resizes it with Shift', () => {
    const { onCropComplete, box } = setup()
    fireEvent.keyDown(box, { key: 'ArrowRight' })
    expect(onCropComplete).toHaveBeenLastCalledWith({ x: 110, y: 50, width: 800, height: 400 })
    fireEvent.keyDown(box, { key: 'ArrowUp', shiftKey: true })
    expect(onCropComplete).toHaveBeenLastCalledWith({ x: 110, y: 50, width: 800, height: 395 })
  })
})
