import { BellIcon, ChevronRightIcon, ShieldCheckIcon } from 'lucide-react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemSeparator,
  ItemTitle,
} from '@/components/ui/item'

export default function ItemDemo() {
  return (
    <div className="grid w-full max-w-md gap-6">
      <Item variant="outline">
        <ItemMedia>
          <Avatar>
            <AvatarImage src="/img/gallery-2.png" alt="" />
            <AvatarFallback>ID</AvatarFallback>
          </Avatar>
        </ItemMedia>
        <ItemContent>
          <ItemTitle>Ines Duarte</ItemTitle>
          <ItemDescription>Invited you to the Design workspace.</ItemDescription>
        </ItemContent>
        <ItemActions>
          <Button size="sm" variant="outline">
            Decline
          </Button>
          <Button size="sm">Accept</Button>
        </ItemActions>
      </Item>
      <ItemGroup className="rounded-lg border">
        <Item asChild size="sm">
          <a href="#notifications">
            <ItemMedia variant="icon">
              <BellIcon />
            </ItemMedia>
            <ItemContent>
              <ItemTitle>Notifications</ItemTitle>
            </ItemContent>
            <ChevronRightIcon className="size-4 text-muted-foreground" />
          </a>
        </Item>
        <ItemSeparator />
        <Item asChild size="sm">
          <a href="#security">
            <ItemMedia variant="icon">
              <ShieldCheckIcon />
            </ItemMedia>
            <ItemContent>
              <ItemTitle>Security</ItemTitle>
            </ItemContent>
            <ChevronRightIcon className="size-4 text-muted-foreground" />
          </a>
        </Item>
      </ItemGroup>
    </div>
  )
}
