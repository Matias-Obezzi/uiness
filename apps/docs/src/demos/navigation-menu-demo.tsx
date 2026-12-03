import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
} from '@/components/ui/navigation-menu'

const products = [
  { title: 'Analytics', text: 'See where visitors come from and what they do.' },
  { title: 'Automations', text: 'Run work on a schedule or when something changes.' },
  { title: 'Reports', text: 'Share numbers with your team every week.' },
  { title: 'Integrations', text: 'Connect the tools you already use.' },
]

const company = ['About', 'Careers', 'Blog', 'Contact']

export default function NavigationMenuDemo() {
  return (
    <NavigationMenu>
      <NavigationMenuList>
        <NavigationMenuItem>
          <NavigationMenuTrigger>Products</NavigationMenuTrigger>
          <NavigationMenuContent>
            <ul className="grid gap-1 sm:w-[30rem] sm:grid-cols-2">
              {products.map((item) => (
                <li key={item.title}>
                  <NavigationMenuLink href="#">
                    <span className="font-medium">{item.title}</span>
                    <span className="text-muted-foreground">{item.text}</span>
                  </NavigationMenuLink>
                </li>
              ))}
            </ul>
          </NavigationMenuContent>
        </NavigationMenuItem>
        <NavigationMenuItem>
          <NavigationMenuTrigger>Company</NavigationMenuTrigger>
          <NavigationMenuContent>
            <ul className="grid w-48 gap-1">
              {company.map((title) => (
                <li key={title}>
                  <NavigationMenuLink href="#">{title}</NavigationMenuLink>
                </li>
              ))}
            </ul>
          </NavigationMenuContent>
        </NavigationMenuItem>
        <NavigationMenuItem>
          <NavigationMenuLink href="#" className={navigationMenuTriggerStyle()}>
            Pricing
          </NavigationMenuLink>
        </NavigationMenuItem>
      </NavigationMenuList>
    </NavigationMenu>
  )
}
