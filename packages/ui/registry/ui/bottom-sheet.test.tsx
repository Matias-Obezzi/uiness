import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import {
  BottomSheet,
  BottomSheetBody,
  BottomSheetContent,
  BottomSheetHeader,
  BottomSheetTitle,
  nextSnap,
} from './bottom-sheet'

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

function setup(props: Partial<React.ComponentProps<typeof BottomSheet>> = {}) {
  const onOpenChange = vi.fn()
  render(
    <>
      <button type="button">Page button</button>
      <BottomSheet defaultOpen onOpenChange={onOpenChange} {...props}>
        <BottomSheetContent aria-describedby={undefined}>
          <BottomSheetHeader>
            <BottomSheetTitle>Places</BottomSheetTitle>
          </BottomSheetHeader>
          <BottomSheetBody>
            <p>List</p>
          </BottomSheetBody>
        </BottomSheetContent>
      </BottomSheet>
    </>,
  )
  const sheet = screen.getByRole('dialog', { name: 'Places' })
  // 900px tall at its 90% snap point: a 1000px screen.
  Object.defineProperty(sheet, 'offsetHeight', { configurable: true, value: 900 })
  const handle = screen.getByRole('slider', { name: 'Sheet height' })
  return { sheet, handle, onOpenChange }
}

const drag = async (el: HTMLElement, from: number, to: number, pause = 0) => {
  fireEvent.pointerDown(el, { pointerId: 1, button: 0, clientY: from })
  for (let i = 1; i <= 6; i++) {
    fireEvent.pointerMove(el, { pointerId: 1, clientY: from + ((to - from) * i) / 6 })
  }
  if (pause) await new Promise((resolve) => setTimeout(resolve, pause))
  fireEvent.pointerUp(el, { pointerId: 1, clientY: to })
}

const at = (h: number) => `translate3d(0, ${((0.9 - h) / 0.9) * 100}%, 0)`

describe('nextSnap', () => {
  const snaps = [0.25, 0.5, 0.9]
  it('goes one snap point the way a flick goes, and to the nearest on a slow release', () => {
    expect(nextSnap(snaps, 0.3, 0.002, true)).toBe(1)
    expect(nextSnap(snaps, 0.55, 0.002, true)).toBe(2)
    expect(nextSnap(snaps, 0.45, -0.002, true)).toBe(0)
    expect(nextSnap(snaps, 0.2, -0.002, true)).toBe(-1)
    expect(nextSnap(snaps, 0.2, -0.002, false)).toBe(0)
    expect(nextSnap(snaps, 0.62, 0, true)).toBe(1)
    expect(nextSnap(snaps, 0.1, 0, true)).toBe(-1)
    expect(nextSnap(snaps, 0.1, 0, false)).toBe(0)
  })
})

describe('BottomSheet', () => {
  it('changes height from the handle with the keyboard, like a slider', async () => {
    const user = userEvent.setup()
    const { sheet, handle } = setup()
    // A modal sheet puts focus on its first control, the handle.
    await waitFor(() => expect(document.activeElement).toBe(handle))
    expect(handle.getAttribute('aria-valuenow')).toBe('25')
    expect(sheet.style.transform).toBe(at(0.25))
    await user.keyboard('{ArrowUp}')
    expect(handle.getAttribute('aria-valuenow')).toBe('50')
    expect(handle.getAttribute('aria-valuetext')).toBe('50%')
    await user.keyboard('{End}')
    expect(sheet.style.transform).toBe(at(0.9))
    await user.keyboard('{ArrowUp}{Home}')
    expect(handle.getAttribute('aria-valuenow')).toBe('25')
  })

  it('settles a slow drag on the nearest height and closes from a downward flick', async () => {
    const { sheet, handle, onOpenChange } = setup()
    // Up 300px of a 1000px screen: 25% + 30% = 55%, nearest 50%.
    await drag(handle, 800, 500, 150)
    expect(handle.getAttribute('aria-valuenow')).toBe('50')
    expect(sheet.style.transform).toBe(at(0.5))
    // A drag inside the body scrolls it and leaves the sheet alone.
    await drag(screen.getByText('List'), 600, 300, 150)
    expect(handle.getAttribute('aria-valuenow')).toBe('50')
    await drag(handle, 500, 900)
    expect(onOpenChange).toHaveBeenLastCalledWith(false)
  })

  it('dims the backdrop with the height', async () => {
    const user = userEvent.setup()
    const { handle } = setup()
    const backdrop = document.querySelector('[data-slot=bottom-sheet-backdrop]') as HTMLElement
    expect(Number(backdrop.style.opacity)).toBeCloseTo(0.4)
    handle.focus()
    await user.keyboard('{End}')
    expect(Number(backdrop.style.opacity)).toBe(1)
  })

  it('leaves the page usable when non-modal and stays when it cannot be dismissed', async () => {
    const user = userEvent.setup()
    const { sheet, onOpenChange } = setup({ modal: false, dismissible: false })
    expect(sheet.getAttribute('aria-modal')).toBeNull()
    // It does not take focus, and the page under it keeps working.
    expect(document.activeElement).toBe(document.body)
    const backdrop = document.querySelector('[data-slot=bottom-sheet-backdrop]') as HTMLElement
    expect(backdrop.className).toContain('pointer-events-none')
    expect(backdrop.style.opacity).toBe('0')
    await user.click(screen.getByRole('button', { name: 'Page button' }))
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Page button' }))
    await user.keyboard('{Escape}')
    await drag(screen.getByRole('slider'), 800, 990)
    expect(onOpenChange).not.toHaveBeenCalled()
    expect(screen.getByRole('dialog', { name: 'Places' })).toBeTruthy()
  })
})
