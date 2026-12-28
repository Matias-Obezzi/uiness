import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Product02 } from './product-02'
import { Product03 } from './product-03'
import { Product04 } from './product-04'
import { Product05 } from './product-05'

describe('Product02', () => {
  it('swaps the picture with the print and prices by size and frame', () => {
    render(<Product02 />)
    expect(screen.getByRole('region', { name: 'Four Hours' })).toBeTruthy()
    // The lens clones the picture into an inert layer, so the real one is the first.
    expect(screen.getAllByRole('img', { name: 'Hills at dawn' })).toHaveLength(1)
    // The price shows twice: beside the name and in the sticky bar.
    expect(screen.getAllByText('$145', { selector: 'p' })).toHaveLength(2)

    fireEvent.click(screen.getByRole('radio', { name: 'Lagoon' }))
    expect(screen.getByRole('img', { name: 'A green lagoon' })).toBeTruthy()
    expect(
      (screen.getByRole('radio', { name: 'Night, sold out' }) as HTMLButtonElement).disabled,
    ).toBe(true)

    fireEvent.click(screen.getByRole('radio', { name: '50 × 70 cm, $200' }))
    fireEvent.click(screen.getByRole('radio', { name: 'No frame' }))
    expect(screen.getAllByText('$140', { selector: 'p' })).toHaveLength(2)
    expect(screen.getByRole('radio', { name: '70 × 100 cm, sold out' })).toBeTruthy()
  })

  it('adds the choice to the cart and draws a bar per star', async () => {
    const onAddToCart = vi.fn()
    render(<Product02 onAddToCart={onAddToCart} />)
    // The sticky bar stays hidden and out of reach until the button scrolls away.
    const bar = document.querySelector('[data-slot="product-02-bar"]')
    expect(bar?.getAttribute('data-state')).toBe('closed')
    expect(bar?.hasAttribute('inert')).toBe(true)

    await act(async () =>
      fireEvent.click(screen.getAllByRole('button', { name: /Add to cart/ })[0] as HTMLElement),
    )
    expect(onAddToCart).toHaveBeenCalledWith(
      expect.objectContaining({
        variant: expect.objectContaining({ id: 'dawn' }),
        frame: expect.objectContaining({ id: 'oak' }),
        size: expect.objectContaining({ id: 's' }),
      }),
    )
    expect(screen.getByRole('status').textContent).toBe('Added to cart')
    expect(screen.getByRole('img', { name: /stars/ })).toBeTruthy()
    expect(screen.getByText('5 stars')).toBeTruthy()
    expect(screen.getByText('77%')).toBeTruthy()
  })

  it('hides the pickers and reviews that are not given', () => {
    render(<Product02 frames={[]} sizes={[]} reviews={null} />)
    expect(screen.queryByRole('radiogroup', { name: /Frame/ })).toBeNull()
    expect(screen.queryByText('Reviews')).toBeNull()
  })
})

describe('Product03', () => {
  it('renders the name, the plates, the quote and specs that open in place', () => {
    render(<Product03 />)
    expect(screen.getByRole('region', { name: 'Horizons' })).toBeTruthy()
    expect(screen.getByText('$64')).toBeTruthy()
    expect(screen.getByRole('region', { name: 'Plates' })).toBeTruthy()
    expect(
      screen.getByRole('img', { name: 'A turquoise lake below pine forest and mountains' }),
    ).toBeTruthy()
    expect(screen.getByText('Plate 11. The lagoon')).toBeTruthy()
    expect(screen.getByRole('blockquote')).toBeTruthy()
    // The first section starts open.
    expect(screen.getByRole('button', { name: 'Format' }).getAttribute('aria-expanded')).toBe(
      'true',
    )
    const binding = screen.getByRole('button', { name: 'Binding' })
    fireEvent.click(binding)
    expect(binding.getAttribute('aria-expanded')).toBe('true')
    expect(screen.getByText('Swiss bound, so every spread lies flat')).toBeTruthy()
  })

  it('adds to the cart and leaves out what is not given', async () => {
    const onAddToCart = vi.fn()
    render(<Product03 onAddToCart={onAddToCart} quote={null} byline={null} specs={[]} />)
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Add to bag' })))
    expect(onAddToCart).toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'In your bag' })).toBeTruthy()
    expect(screen.queryByRole('blockquote')).toBeNull()
    expect(screen.queryByText(/Lena Ward/, { selector: 'p.italic' })).toBeNull()
  })
})

describe('Product04', () => {
  it('switches models and lights its column', () => {
    render(<Product04 />)
    expect(screen.getByRole('img', { name: /Arc City/ })).toBeTruthy()
    fireEvent.click(screen.getByRole('radio', { name: 'Arc Trail' }))
    expect(screen.getByRole('img', { name: /Arc Trail/ })).toBeTruthy()
    expect(screen.getByText('$2,890')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Order the Arc Trail' })).toBeTruthy()
    const header = screen.getByRole('columnheader', { name: 'Arc Trail' })
    expect(header.getAttribute('aria-current')).toBe('true')
    // The column header picks a model too.
    fireEvent.click(within(screen.getByRole('table')).getByRole('button', { name: 'Arc Cargo' }))
    expect(screen.getByRole('button', { name: 'Order the Arc Cargo' })).toBeTruthy()
  })

  it('hides the rows where every model agrees', () => {
    render(<Product04 />)
    expect(screen.getByRole('rowheader', { name: 'Brakes' })).toBeTruthy()
    expect(screen.getAllByText('Included').length).toBeGreaterThan(0)
    fireEvent.click(screen.getByRole('switch', { name: 'Only show differences' }))
    expect(screen.queryByRole('rowheader', { name: 'Brakes' })).toBeNull()
    expect(screen.queryByRole('rowheader', { name: 'Integrated lights' })).toBeNull()
    expect(screen.getByRole('rowheader', { name: 'Battery' })).toBeTruthy()
  })

  it('orders the chosen model', async () => {
    const onAddToCart = vi.fn()
    render(<Product04 defaultModel="cargo" onAddToCart={onAddToCart} />)
    await act(async () =>
      fireEvent.click(screen.getByRole('button', { name: 'Order the Arc Cargo' })),
    )
    expect(onAddToCart).toHaveBeenCalledWith(expect.objectContaining({ id: 'cargo' }))
    expect(screen.getByRole('status').textContent).toBe('Arc Cargo is in your cart')
  })
})

describe('Product05', () => {
  it('offers the download for the visitor’s platform and the others beside it', () => {
    const ua = vi
      .spyOn(navigator, 'userAgent', 'get')
      .mockReturnValue('Mozilla/5.0 (Windows NT 10.0)')
    render(<Product05 />)
    expect(screen.getByRole('region', { name: 'Lumen' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Download for Windows' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'macOS' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Linux' })).toBeTruthy()
    expect(screen.getByRole('img', { name: '4.8 of 5 stars' })).toBeTruthy()
    ua.mockRestore()
  })

  it('shows screenshots with captions and folds older releases away', () => {
    render(<Product05 />)
    expect(screen.getByRole('region', { name: 'Screenshots' })).toBeTruthy()
    expect(screen.getByRole('img', { name: 'Lumen editing a sunrise photo' })).toBeTruthy()
    expect(screen.getByText('Grade a whole shoot at once.')).toBeTruthy()
    expect(screen.getByText('Exports to AVIF and JPEG XL.')).toBeTruthy()
    // Closed releases stay in the page, hidden until opened or found.
    expect(screen.getByText('Haze removal.').closest('[hidden]')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /Earlier versions \(2\)/ }))
    expect(screen.getByText('Haze removal.').closest('[hidden]')).toBeNull()
    expect(screen.getByText('Windows 10 (22H2) or later')).toBeTruthy()
  })
})
