import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { Editor01 } from './editor-01'
import { Editor02 } from './editor-02'
import { Editor03 } from './editor-03'
import { cutRange, Editor04, toEdit, toSource } from './editor-04'
import { Editor05 } from './editor-05'

beforeAll(() => {
  window.matchMedia = ((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent: () => false,
  })) as typeof window.matchMedia
  globalThis.IntersectionObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return []
    }
  } as unknown as typeof IntersectionObserver
})

describe('Editor01', () => {
  it('edits the selected layer from the inspector, and undoes and redoes it', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Editor01 onChange={onChange} />)
    const layers = screen.getByRole('list', { name: 'Layers' })
    await user.click(within(layers).getByRole('button', { name: 'Badge' }))
    const x = screen.getByRole('spinbutton', { name: 'X' }) as HTMLInputElement
    // Badge's x is animated: at the playhead it is between its two keys.
    const before = x.value
    await user.click(x)
    await user.keyboard('{ArrowUp}')
    expect(x.value).not.toBe(before)
    expect(onChange).toHaveBeenCalledTimes(1)
    // A new key sits at the playhead on the Badge x track.
    expect(
      onChange.mock.calls[0]?.[0].tracks.find((t: { id: string }) => t.id === 'badge:x').keyframes,
    ).toHaveLength(3)
    await user.click(screen.getByRole('button', { name: 'Undo' }))
    expect(x.value).toBe(before)
    within(screen.getByRole('region', { name: 'Stage' }))
      .getByRole('group', { name: 'Badge' })
      .focus()
    await user.keyboard('{Control>}{Shift>}z{/Shift}{/Control}')
    expect(x.value).not.toBe(before)
  })

  it('moves a layer from the keyboard, deletes it with Delete and plays with Space', async () => {
    const user = userEvent.setup()
    render(<Editor01 />)
    const stage = screen.getByRole('region', { name: 'Stage' })
    const layers = screen.getByRole('list', { name: 'Layers' })
    const card = within(stage).getByRole('group', { name: 'Card' })
    act(() => card.focus())
    expect(within(layers).getByRole('button', { name: 'Card' }).getAttribute('aria-pressed')).toBe(
      'true',
    )
    const left = card.style.left
    await user.keyboard('{ArrowRight}')
    expect(card.style.left).not.toBe(left)
    await user.keyboard(' ')
    expect(screen.getAllByRole('button', { name: 'Pause' }).length).toBeGreaterThan(0)
    await user.keyboard(' ')
    await user.keyboard('{Delete}')
    expect(within(stage).queryByRole('group', { name: 'Card' })).toBeNull()
    expect(within(layers).queryByRole('button', { name: 'Card' })).toBeNull()
    await user.keyboard('{Control>}z{/Control}')
    expect(within(stage).getByRole('group', { name: 'Card' })).toBeTruthy()
  })

  it('opens the easing editor for the picked keyframe and sets a curve', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Editor01 onChange={onChange} />)
    expect(screen.queryByRole('button', { name: 'Easing' })).toBeNull()
    await user.click(screen.getByRole('button', { name: /Title · opacity: 0 at/ }))
    await user.click(screen.getByRole('button', { name: 'Easing' }))
    await user.click(await screen.findByRole('button', { name: 'back-out' }))
    const scene = onChange.mock.calls.at(-1)?.[0]
    expect(scene.curves.t1).toEqual({ type: 'bezier', points: [0.34, 1.56, 0.64, 1] })
  })
})

describe('Editor02', () => {
  const harbor = /^Harbor,/

  it('splits the selected clip at the playhead, trims and deletes, with undo', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Editor02 onChange={onChange} />)
    await user.click(screen.getByRole('button', { name: harbor }))
    await user.keyboard('s')
    expect(screen.getAllByRole('button', { name: harbor })).toHaveLength(2)
    expect(screen.getByRole('button', { name: 'Harbor, 0:00.0 to 0:01.0' })).toBeTruthy()
    // The second half is selected; W trims its end to the playhead, which it starts at: held to half a second.
    await user.keyboard('w')
    expect(screen.getByRole('button', { name: 'Harbor, 0:01.0 to 0:01.5' })).toBeTruthy()
    await user.keyboard('{Delete}')
    expect(screen.getAllByRole('button', { name: harbor })).toHaveLength(1)
    await user.keyboard('{Control>}z{/Control}{Control>}z{/Control}{Control>}z{/Control}')
    expect(screen.getAllByRole('button', { name: harbor })).toHaveLength(1)
    expect(screen.getByRole('button', { name: 'Harbor, 0:00.0 to 0:05.0' })).toBeTruthy()
  })

  it('moves a clip with the arrows and adds media at the playhead', async () => {
    const user = userEvent.setup()
    render(<Editor02 />)
    screen.getByRole('button', { name: /^Market,/ }).focus()
    await user.keyboard('{Shift>}{ArrowRight}{/Shift}')
    expect(screen.getByRole('button', { name: 'Market, 0:10.5 to 0:14.0' })).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Add Voice over at the playhead' }))
    expect(
      within(screen.getByRole('group', { name: 'Audio' })).getByRole('button', {
        name: 'Voice over, 0:01.0 to 0:07.0',
      }),
    ).toBeTruthy()
  })

  it('shows the clip at the playhead with its caption', () => {
    render(<Editor02 />)
    const preview = screen.getByRole('figure', { name: 'Preview' })
    expect(within(preview).getByRole('img', { name: 'Harbor' })).toBeTruthy()
    expect(within(preview).getByText('Six days on the coast')).toBeTruthy()
  })

  it('renders an export with progress and reports it', async () => {
    const user = userEvent.setup()
    const onExport = vi.fn()
    render(<Editor02 onExport={onExport} />)
    await user.click(screen.getByRole('button', { name: 'Export' }))
    await user.click(screen.getByRole('radio', { name: '4K' }))
    await user.click(screen.getByRole('button', { name: 'Render' }))
    expect(screen.getByRole('progressbar')).toBeTruthy()
    expect(await screen.findByText('Your video is ready.', {}, { timeout: 5000 })).toBeTruthy()
    expect(onExport).toHaveBeenCalledWith({ resolution: '4k', format: 'mp4' })
  })
})

describe('Editor03', () => {
  it('records each adjustment and filter in the history, and jumps back through it', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Editor03 onChange={onChange} />)
    screen.getByRole('slider', { name: 'Brightness' }).focus()
    await user.keyboard('{ArrowRight}{ArrowRight}')
    const history = screen.getByRole('list', { name: '' })
    expect(within(history).getByRole('button', { name: 'Brightness +2' })).toBeTruthy()
    expect(within(history).getAllByRole('button')).toHaveLength(3)
    await user.click(screen.getByRole('radio', { name: 'Mono' }))
    expect(screen.getByRole('radio', { name: 'Mono' }).getAttribute('aria-checked')).toBe('true')
    const photo = screen.getByRole('img', { name: 'Green hills over a lake' })
    expect(photo.style.filter).toContain('grayscale(1)')
    await user.click(screen.getByRole('button', { name: 'Open' }))
    expect(screen.getByRole('button', { name: 'Open' }).getAttribute('aria-current')).toBe('step')
    expect(screen.getByRole('radio', { name: 'Original' }).getAttribute('aria-checked')).toBe(
      'true',
    )
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ preset: 'none' }))
    screen.getByRole('radio', { name: 'Original' }).focus()
    await user.keyboard('{Control>}{Shift>}z{/Shift}{/Control}')
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ adjust: expect.objectContaining({ brightness: 1 }) }),
    )
  })

  it('compares with the original and straightens on the ruler', async () => {
    const user = userEvent.setup()
    render(<Editor03 />)
    await user.click(screen.getByRole('button', { name: 'Compare with the original' }))
    expect(screen.getByRole('slider', { name: 'Compare with the original' })).toBeTruthy()
    await user.click(screen.getByRole('radio', { name: 'Straighten' }))
    screen.getByRole('slider', { name: 'Straighten' }).focus()
    await user.keyboard('{ArrowRight}')
    expect(screen.getByRole('button', { name: 'Straighten 0.5°' })).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Flip horizontally' }))
    expect(screen.getByRole('button', { name: 'Flip' })).toBeTruthy()
  })
})

describe('Editor04', () => {
  it('maps time through ripple cuts', () => {
    const kept = cutRange([[0, 40]], 10, 15)
    expect(kept).toEqual([
      [0, 10],
      [15, 40],
    ])
    expect(toEdit(kept, 12)).toBeNull()
    expect(toEdit(kept, 20)).toBe(15)
    expect(toSource(kept, 15)).toBe(20)
    expect(cutRange(kept, 5, 12)).toEqual([
      [0, 5],
      [17, 40],
    ])
  })

  it('cuts the selection from every track and the transcript, with undo', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Editor04 onChange={onChange} />)
    expect(screen.getByText('cat')).toBeTruthy()
    screen.getByRole('slider', { name: 'Playhead' }).focus()
    await user.keyboard('{Delete}')
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        kept: [
          [0, 21.4],
          [26.4, 42],
        ],
      }),
    )
    expect(screen.queryByText('cat')).toBeNull()
    expect(screen.getByRole('slider', { name: 'Playhead' }).getAttribute('aria-valuemax')).toBe(
      '37',
    )
    await user.keyboard('{Control>}z{/Control}')
    expect(screen.getByText('cat')).toBeTruthy()
  })

  it('selects with I and O, marks chapters with M, and mutes a track', async () => {
    const user = userEvent.setup()
    render(<Editor04 />)
    const ruler = screen.getByRole('slider', { name: 'Playhead' })
    ruler.focus()
    await user.keyboard('{Escape}{Shift>}{ArrowRight}{/Shift}io')
    expect(screen.getByText('Selected 0:01.0 to 0:01.0')).toBeTruthy()
    await user.keyboard('{Shift>}{ArrowRight}{ArrowRight}{/Shift}o')
    expect(screen.getByText('Selected 0:01.0 to 0:03.0')).toBeTruthy()
    await user.keyboard('m')
    expect(screen.getAllByRole('textbox', { name: 'Chapter title' })).toHaveLength(3)
    const mute = screen.getByRole('button', { name: 'Mute Music' })
    await user.click(mute)
    expect(mute.getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByRole('meter', { name: 'Music level' }).getAttribute('aria-valuenow')).toBe(
      '0',
    )
  })
})

describe('Editor05', () => {
  it('adds, formats and deletes elements, with undo', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Editor05 onChange={onChange} />)
    await user.click(screen.getByRole('button', { name: 'Add text' }))
    const added = screen.getByRole('group', { name: 'Double-click to edit' })
    expect(added).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Bold' }))
    expect(onChange.mock.calls.at(-1)?.[0][0].elements.at(-1)).toMatchObject({ bold: true })
    added.focus()
    await user.keyboard('{Delete}')
    expect(screen.queryByRole('group', { name: 'Double-click to edit' })).toBeNull()
    await user.keyboard('{Control>}z{/Control}')
    expect(screen.getByRole('group', { name: 'Double-click to edit' })).toBeTruthy()
  })

  it('types into a text after a double click', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Editor05 onChange={onChange} />)
    await user.dblClick(screen.getByRole('group', { name: 'Quarterly review' }))
    const box = await screen.findByRole('textbox', { name: '' })
    await waitFor(() => expect(document.activeElement).toBe(box))
    box.textContent = 'Year in review'
    fireEvent.blur(box)
    expect(onChange.mock.calls.at(-1)?.[0][0].elements[1]).toMatchObject({ text: 'Year in review' })
  })

  it('deletes a focused slide and presents the deck', async () => {
    const user = userEvent.setup()
    render(<Editor05 />)
    const nav = screen.getByRole('navigation', { name: 'Slides' })
    expect(within(nav).getAllByRole('listitem', { name: /^Slide \d$/ })).toHaveLength(3)
    within(nav).getByRole('listitem', { name: 'Slide 3' }).focus()
    await user.keyboard('{Delete}')
    expect(within(nav).getAllByRole('listitem', { name: /^Slide \d$/ })).toHaveLength(2)
    within(nav).getByRole('listitem', { name: 'Slide 1' }).focus()
    await user.click(screen.getByRole('button', { name: 'Present' }))
    const show = screen.getByRole('dialog', { name: 'Presenting' })
    expect(within(show).getByText('1 of 2')).toBeTruthy()
    act(() => {
      fireEvent.keyDown(show, { key: 'ArrowRight' })
    })
    expect(within(show).getByText('2 of 2')).toBeTruthy()
    expect(within(show).getByText(/activation by 9 points/)).toBeTruthy()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})
