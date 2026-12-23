import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CameraCapture } from './camera-capture'

function fakeStream(facingMode?: string) {
  const track = { stop: vi.fn(), getSettings: () => ({ deviceId: 'cam-1', facingMode }) }
  return { track, stream: { getTracks: () => [track], getVideoTracks: () => [track] } }
}

function mockCamera(
  getUserMedia: () => Promise<unknown>,
  devices: Partial<MediaDeviceInfo>[] = [{ kind: 'videoinput', deviceId: 'cam-1', label: '' }],
) {
  Object.defineProperty(navigator, 'mediaDevices', {
    configurable: true,
    value: {
      getUserMedia: vi.fn(getUserMedia),
      enumerateDevices: vi.fn().mockResolvedValue(devices),
    },
  })
}

const setHidden = (hidden: boolean) => {
  Object.defineProperty(document, 'hidden', { configurable: true, value: hidden })
  act(() => {
    document.dispatchEvent(new Event('visibilitychange'))
  })
}

beforeEach(() => {
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined)
  Object.defineProperty(HTMLVideoElement.prototype, 'videoWidth', {
    configurable: true,
    get: () => 640,
  })
  Object.defineProperty(HTMLVideoElement.prototype, 'videoHeight', {
    configurable: true,
    get: () => 480,
  })
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    translate: vi.fn(),
    scale: vi.fn(),
    drawImage: vi.fn(),
  } as unknown as CanvasRenderingContext2D)
  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((done) =>
    done(new Blob(['jpeg'], { type: 'image/jpeg' })),
  )
  URL.createObjectURL = vi.fn(() => 'blob:shot')
  URL.revokeObjectURL = vi.fn()
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
  Object.defineProperty(document, 'hidden', { configurable: true, value: false })
})

describe('CameraCapture', () => {
  it('does not touch the camera until asked', () => {
    mockCamera(() => Promise.resolve(fakeStream().stream))
    render(<CameraCapture />)
    expect(screen.getByText(/Take photos and short clips/)).toBeTruthy()
    expect(navigator.mediaDevices.getUserMedia).not.toHaveBeenCalled()
  })

  it('says how to fix a blocked camera, and when there is none', async () => {
    mockCamera(() => Promise.reject(new DOMException('no', 'NotAllowedError')))
    const { unmount } = render(<CameraCapture />)
    await userEvent.click(screen.getByRole('button', { name: 'Turn on camera' }))
    expect(await screen.findByText(/address bar, allow the camera/)).toBeTruthy()
    unmount()
    mockCamera(() => Promise.reject(new DOMException('no', 'NotFoundError')))
    render(<CameraCapture />)
    await userEvent.click(screen.getByRole('button', { name: 'Turn on camera' }))
    expect(await screen.findByText(/No camera found/)).toBeTruthy()
  })

  it('takes a photo into the strip, reviews and deletes it', async () => {
    mockCamera(() => Promise.resolve(fakeStream().stream))
    const onCapture = vi.fn()
    render(<CameraCapture onCapture={onCapture} />)
    await userEvent.click(screen.getByRole('button', { name: 'Turn on camera' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Take photo' }))
    expect(onCapture).toHaveBeenCalledWith(expect.any(Blob))
    expect(screen.getByRole('status').textContent).toBe('Photo taken')
    const strip = screen.getByRole('list', { name: 'Captured shots' })
    await userEvent.click(screen.getByRole('button', { name: 'Photo 1' }))
    const review = screen.getByRole('region', { name: 'Photo 1' })
    expect(review.querySelector('a[download="photo-1.jpg"]')).toBeTruthy()
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Back to camera' })),
    )
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }))
    expect(strip.isConnected).toBe(false)
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:shot')
  })

  it('counts down before the photo when the timer is on', async () => {
    mockCamera(() => Promise.resolve(fakeStream().stream))
    const onCapture = vi.fn()
    render(<CameraCapture onCapture={onCapture} />)
    await userEvent.click(screen.getByRole('button', { name: 'Turn on camera' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Timer, off' }))
    vi.useFakeTimers()
    fireEvent.click(screen.getByRole('button', { name: 'Take photo' }))
    expect(screen.getByRole('button', { name: 'Cancel timer' })).toBeTruthy()
    act(() => {
      vi.advanceTimersByTime(2000)
    })
    expect(onCapture).not.toHaveBeenCalled()
    act(() => {
      vi.advanceTimersByTime(1000)
    })
    expect(onCapture).toHaveBeenCalledTimes(1)
  })

  it('offers a camera picker when there are several webcams', async () => {
    mockCamera(
      () => Promise.resolve(fakeStream().stream),
      [
        { kind: 'videoinput', deviceId: 'cam-1', label: 'Built-in' },
        { kind: 'videoinput', deviceId: 'cam-2', label: '' },
      ],
    )
    render(<CameraCapture />)
    await userEvent.click(screen.getByRole('button', { name: 'Turn on camera' }))
    const picker = await screen.findByRole('combobox', { name: 'Camera' })
    expect(picker.textContent).toContain('Camera 2')
    expect(screen.queryByRole('button', { name: 'Switch camera' })).toBeNull()
  })

  it('switches front and back on a phone, unmirrored on the back', async () => {
    let side = 'user'
    mockCamera(
      () => Promise.resolve(fakeStream(side).stream),
      [
        { kind: 'videoinput', deviceId: 'cam-1', label: 'Front' },
        { kind: 'videoinput', deviceId: 'cam-2', label: 'Back' },
      ],
    )
    render(<CameraCapture />)
    await userEvent.click(screen.getByRole('button', { name: 'Turn on camera' }))
    const mirror = await screen.findByRole('button', { name: 'Mirror' })
    expect(mirror.getAttribute('aria-pressed')).toBe('true')
    side = 'environment'
    await userEvent.click(await screen.findByRole('button', { name: 'Switch camera' }))
    expect(navigator.mediaDevices.getUserMedia).toHaveBeenLastCalledWith({
      audio: false,
      video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } },
    })
    await waitFor(() => expect(mirror.getAttribute('aria-pressed')).toBe('false'))
  })

  it('stops the camera while the tab is hidden and on unmount', async () => {
    const first = fakeStream()
    const second = fakeStream()
    let calls = 0
    mockCamera(() => Promise.resolve((calls++ ? second : first).stream))
    const { unmount } = render(<CameraCapture />)
    await userEvent.click(screen.getByRole('button', { name: 'Turn on camera' }))
    await screen.findByRole('button', { name: 'Take photo' })
    setHidden(true)
    expect(first.track.stop).toHaveBeenCalled()
    setHidden(false)
    await waitFor(() => expect(calls).toBe(2))
    await screen.findByRole('button', { name: 'Take photo' })
    unmount()
    expect(second.track.stop).toHaveBeenCalled()
  })
})
