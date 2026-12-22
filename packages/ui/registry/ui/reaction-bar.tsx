'use client'

import { SmilePlusIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { EmojiPicker, type EmojiPickerProps } from '@/components/ui/emoji-picker'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { useLabels, useLocale } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface Reaction {
  emoji: string
  /** Who reacted with it. The count is the length. */
  userIds: string[]
}

export interface ReactionUser {
  id: string
  name: string
}

export interface ReactionBarLabels {
  /** Name of the row. */
  reactions: string
  addReaction: string
  /** Stands for the viewer in the list of who reacted. */
  you: string
  /** Tooltip of a reaction. `names` is already joined, "Ada, Grace and you". */
  reactedBy: (names: string, emoji: string) => string
}

export const defaultReactionBarLabels: ReactionBarLabels = {
  reactions: 'Reactions',
  addReaction: 'Add reaction',
  you: 'You',
  reactedBy: (names, emoji) => `${names} reacted with ${emoji}`,
}

export interface ReactionBarProps extends Omit<React.ComponentProps<'div'>, 'onToggle'> {
  reactions: Reaction[]
  /** Marks the reactions that are the viewer's, which pressing takes away. */
  currentUserId?: string
  /** Looks up names for the tooltip. Unknown ids are shown as they are. */
  users?: ReactionUser[]
  /**
   * Called with the emoji pressed or picked, and whether the viewer's reaction is added or taken
   * away. Without it the reactions are only shown, and there is no add button.
   */
  onToggle?: (emoji: string, added: boolean) => void
  /** Passed to the emoji picker of the add button, `categories` for example. */
  pickerProps?: Omit<EmojiPickerProps, 'onEmojiSelect'>
  /** BCP 47 tag for joining names, "Ada, Grace and you". Default the browser's. */
  locale?: string
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<ReactionBarLabels>
}

/**
 * The reactions under a message: an emoji and a count each, pressed for the viewer's own,
 * with who reacted in a tooltip. Pressing one toggles it with a small pop, and the last button
 * opens an emoji picker to add another.
 */
function ReactionBar({
  reactions,
  currentUserId,
  users,
  onToggle,
  pickerProps,
  locale: localeProp,
  labels: labelsProp,
  className,
  ...props
}: ReactionBarProps) {
  const labels = useLabels('reaction-bar', defaultReactionBarLabels, labelsProp)
  const locale = useLocale(localeProp)
  const reduced = useReducedMotion()
  const [open, setOpen] = React.useState(false)
  const rootRef = React.useRef<HTMLDivElement>(null)
  const shown = reactions.filter((reaction) => reaction.userIds.length > 0)
  const mine = (reaction?: Reaction) =>
    currentUserId !== undefined && !!reaction?.userIds.includes(currentUserId)
  const nameOf = (id: string) =>
    id === currentUserId ? labels.you : (users?.find((u) => u.id === id)?.name ?? id)

  // WAAPI, so there is no keyframe to ship; jsdom and old browsers simply skip it.
  const pop = (button: Element | null | undefined) => {
    if (reduced) return
    button
      ?.querySelector('[data-slot=reaction-emoji]')
      ?.animate?.(
        [{ transform: 'scale(1)' }, { transform: 'scale(1.35)' }, { transform: 'scale(1)' }],
        { duration: 300, easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)' },
      )
  }

  const toggle = (emoji: string, button?: Element | null) => {
    const added = !mine(shown.find((r) => r.emoji === emoji))
    if (added) pop(button)
    onToggle?.(emoji, added)
  }

  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset would bring its own box model
    <div
      ref={rootRef}
      data-slot="reaction-bar"
      role="group"
      aria-label={labels.reactions}
      className={cn('flex flex-wrap items-center gap-1', className)}
      {...props}
    >
      {shown.map((reaction) => {
        const count = reaction.userIds.length
        return (
          <Tooltip key={reaction.emoji}>
            <TooltipTrigger asChild>
              <button
                type="button"
                data-emoji={reaction.emoji}
                aria-pressed={mine(reaction)}
                aria-label={`${reaction.emoji} ${count}`}
                // aria-disabled, not disabled, so the tooltip of who reacted still opens.
                aria-disabled={!onToggle || undefined}
                onClick={(event) => {
                  if (onToggle) toggle(reaction.emoji, event.currentTarget)
                }}
                className="relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] inline-flex h-7 items-center gap-1 rounded-full border bg-background px-2 text-sm tabular-nums outline-none transition-colors duration-(--duration-fast,150ms) hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-disabled:cursor-default aria-disabled:hover:bg-background aria-pressed:border-primary/40 aria-pressed:bg-primary/10 aria-pressed:text-primary"
              >
                <span aria-hidden data-slot="reaction-emoji" className="inline-block">
                  {reaction.emoji}
                </span>
                <span aria-hidden className="text-xs">
                  {count}
                </span>
              </button>
            </TooltipTrigger>
            <TooltipContent>
              {labels.reactedBy(
                new Intl.ListFormat(locale, { type: 'conjunction' }).format(
                  reaction.userIds.map(nameOf),
                ),
                reaction.emoji,
              )}
            </TooltipContent>
          </Tooltip>
        )
      })}
      {onToggle ? (
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              aria-label={labels.addReaction}
              className="size-7 rounded-full text-muted-foreground"
            >
              <SmilePlusIcon />
            </Button>
          </PopoverTrigger>
          <PopoverContent align="start" className="w-auto p-0">
            <EmojiPicker
              {...pickerProps}
              onEmojiSelect={(emoji) => {
                setOpen(false)
                // Picking one the viewer already has keeps it, instead of taking it away.
                if (mine(shown.find((r) => r.emoji === emoji))) return
                const existing = Array.from(
                  rootRef.current?.querySelectorAll('[data-emoji]') ?? [],
                ).find((el) => el.getAttribute('data-emoji') === emoji)
                toggle(emoji, existing)
              }}
            />
          </PopoverContent>
        </Popover>
      ) : null}
    </div>
  )
}

export { ReactionBar }
