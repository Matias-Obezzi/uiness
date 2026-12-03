import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
} from './navigation-menu'

function Header({ viewport }: { viewport?: boolean }) {
  return (
    <NavigationMenu viewport={viewport}>
      <NavigationMenuList>
        <NavigationMenuItem>
          <NavigationMenuTrigger>Products</NavigationMenuTrigger>
          <NavigationMenuContent>
            <NavigationMenuLink href="/analytics">Analytics</NavigationMenuLink>
          </NavigationMenuContent>
        </NavigationMenuItem>
        <NavigationMenuItem>
          <NavigationMenuTrigger>Company</NavigationMenuTrigger>
          <NavigationMenuContent>
            <NavigationMenuLink href="/about">About</NavigationMenuLink>
          </NavigationMenuContent>
        </NavigationMenuItem>
        <NavigationMenuItem>
          <NavigationMenuLink href="/docs" className={navigationMenuTriggerStyle()} active>
            Docs
          </NavigationMenuLink>
        </NavigationMenuItem>
      </NavigationMenuList>
    </NavigationMenu>
  )
}

const trigger = (name: string) => screen.getByRole('button', { name })

describe('NavigationMenu', () => {
  it('renders closed triggers and plain links', () => {
    render(<Header />)
    expect(screen.getByRole('navigation').dataset.slot).toBe('navigation-menu')
    expect(trigger('Products').getAttribute('aria-expanded')).toBe('false')
    expect(screen.queryByRole('link', { name: 'Analytics' })).toBeNull()
    const docs = screen.getByRole('link', { name: 'Docs' })
    expect(docs.getAttribute('aria-current')).toBe('page')
    expect(docs.className).toContain('h-9')
  })

  it('expands a trigger into its panel, inside the shared viewport', async () => {
    render(<Header />)
    await userEvent.click(trigger('Products'))
    expect(trigger('Products').getAttribute('aria-expanded')).toBe('true')
    const link = screen.getByRole('link', { name: 'Analytics' })
    expect(link.closest('[data-slot=navigation-menu-viewport]')).toBeTruthy()
    await userEvent.click(trigger('Products'))
    expect(trigger('Products').getAttribute('aria-expanded')).toBe('false')
  })

  it('closes on Escape and gives focus back to the trigger', async () => {
    render(<Header />)
    await userEvent.click(trigger('Products'))
    await userEvent.keyboard('{Escape}')
    expect(trigger('Products').getAttribute('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(trigger('Products'))
  })

  it('opens each panel under its own trigger without the viewport', async () => {
    render(<Header viewport={false} />)
    expect(document.querySelector('[data-slot=navigation-menu-viewport]')).toBeNull()
    await userEvent.click(trigger('Products'))
    const link = screen.getByRole('link', { name: 'Analytics' })
    expect(link.closest('[data-slot=navigation-menu-item]')).toBeTruthy()
  })
})
