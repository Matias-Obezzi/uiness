import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { QrScanner } from './qr-scanner'

const g = globalThis as Record<string, unknown>

function fakeStream() {
  const track = {
    stop: vi.fn(),
    getCapabilities: () => ({ torch: true }),
    getSettings: () => ({ deviceId: 'back' }),
    applyConstraints: vi.fn().mockResolvedValue(undefined),
  }
  return { track, stream: { getTracks: () => [track], getVideoTracks: () => [track] } }
}

function mockCamera(getUserMedia: () => Promise<unknown>) {
  Object.defineProperty(navigator, 'mediaDevices', {
    configurable: true,
    value: { getUserMedia: vi.fn(getUserMedia), enumerateDevices: vi.fn().mockResolvedValue([]) },
  })
}

beforeEach(() => {
  g.BarcodeDetector = class {
    detect = vi.fn().mockResolvedValue([{ rawValue: 'https://example.com', format: 'qr_code' }])
  }
  g.createImageBitmap = vi.fn().mockResolvedValue({ close: () => {} })
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined)
  Object.defineProperty(navigator, 'vibrate', { configurable: true, value: vi.fn(() => true) })
})

afterEach(() => {
  delete g.BarcodeDetector
  delete g.createImageBitmap
  vi.restoreAllMocks()
})

describe('QrScanner', () => {
  it('says so plainly when the browser cannot read codes', () => {
    delete g.BarcodeDetector
    render(<QrScanner onScan={() => {}} />)
    expect(screen.getByText(/cannot read QR codes/)).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Start camera/ })).toBeNull()
  })

  it('does not touch the camera until asked', () => {
    mockCamera(() => Promise.resolve(fakeStream().stream))
    render(<QrScanner onScan={() => {}} />)
    expect(navigator.mediaDevices.getUserMedia).not.toHaveBeenCalled()
  })

  it('reads an uploaded image, vibrates and reports the code', async () => {
    const onScan = vi.fn()
    const { container } = render(<QrScanner onScan={onScan} />)
    const input = container.querySelector('input[type=file]') as HTMLInputElement
    await act(async () => {
      fireEvent.change(input, {
        target: { files: [new File(['x'], 'code.png', { type: 'image/png' })] },
      })
    })
    expect(onScan).toHaveBeenCalledWith({ rawValue: 'https://example.com', format: 'qr_code' })
    expect(navigator.vibrate).toHaveBeenCalled()
    expect(screen.getByText('Found: https://example.com')).toBeTruthy()
  })

  it('shows the blocked state when permission is denied', async () => {
    mockCamera(() => Promise.reject(new DOMException('no', 'NotAllowedError')))
    render(<QrScanner onScan={() => {}} />)
    await userEvent.click(screen.getByRole('button', { name: 'Start camera' }))
    expect(await screen.findByText(/Camera access is blocked/)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Upload an image' })).toBeTruthy()
  })

  it('starts the camera with a flashlight toggle, and stops it on unmount', async () => {
    const { stream, track } = fakeStream()
    mockCamera(() => Promise.resolve(stream))
    const { unmount } = render(<QrScanner onScan={() => {}} />)
    await userEvent.click(screen.getByRole('button', { name: 'Start camera' }))
    const torch = await screen.findByRole('button', { name: 'Flashlight' })
    expect(navigator.mediaDevices.getUserMedia).toHaveBeenCalledWith({
      audio: false,
      video: { facingMode: 'environment' },
    })
    await userEvent.click(torch)
    await waitFor(() => expect(torch.getAttribute('aria-pressed')).toBe('true'))
    expect(track.applyConstraints).toHaveBeenCalledWith({ advanced: [{ torch: true }] })
    unmount()
    expect(track.stop).toHaveBeenCalled()
  })
})
