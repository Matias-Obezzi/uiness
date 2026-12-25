'use client'

import * as React from 'react'
import { Button, type ButtonProps } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export type RevealButtonStyle = 'splice' | 'curtain' | 'iris'

// `--o` flips from 0 to 1 on hover, keyboard focus and press. Each shape below is written in
// terms of it, so the computed clip-path changes and the browser transitions it, all in CSS.
const overlayClip: Record<RevealButtonStyle, string> = {
  splice: '[clip-path:inset(0_calc((1_-_var(--o))_*_50%))]',
  curtain: '[clip-path:inset(0_0_calc((1_-_var(--o))_*_100%)_0)]',
  iris: '[clip-path:circle(calc(var(--o)_*_150%)_at_var(--x)_var(--y))]',
}

/** The button's own background, so the label over the fill reads as its inverse. */
const inverted: Record<NonNullable<ButtonProps['variant']>, string> = {
  default: 'text-primary',
  destructive: 'text-destructive',
  outline: 'text-background',
  secondary: 'text-secondary',
  ghost: 'text-background',
  link: 'text-background',
}

const ease = 'duration-500 ease-[cubic-bezier(0.65,0,0.35,1)]'

export interface RevealButtonProps extends ButtonProps {
  /** How the second label comes in. Default `curtain`. */
  reveal?: RevealButtonStyle
  /** The label revealed on hover, focus and press. Hidden from screen readers. Defaults to the children. */
  revealLabel?: React.ReactNode
}

/**
 * A Button whose label gives way to a second one on hover, keyboard focus and press: `splice`
 * splits the label down the middle and opens the new one between the halves, `curtain` drops a
 * fill with the inverted label, and `iris` grows that fill as a circle from the pointer.
 *
 * Screen readers always hear the children, since the revealed copy is `aria-hidden`. With reduced
 * motion nothing slides or grows; the second label just fades in.
 */
function RevealButton({
  reveal = 'curtain',
  revealLabel,
  variant,
  asChild,
  className,
  children,
  onPointerEnter,
  onPointerLeave,
  onPointerDown,
  ...props
}: RevealButtonProps) {
  const child = asChild ? React.Children.only(children) : null
  const label =
    child && React.isValidElement<{ children?: React.ReactNode }>(child)
      ? child.props.children
      : children
  const second = revealLabel ?? label
  const splice = reveal === 'splice'

  // The iris grows from where the pointer came in, and shrinks back to where it left.
  const aim = (event: React.PointerEvent<HTMLElement>) => {
    const el = event.currentTarget
    const box = el.getBoundingClientRect()
    el.style.setProperty('--x', `${event.clientX - box.left}px`)
    el.style.setProperty('--y', `${event.clientY - box.top}px`)
  }

  const inner = (
    <>
      <span className="grid overflow-hidden *:[grid-area:1/1]">
        <span
          data-slot="reveal-button-label"
          className={cn(
            splice &&
              `[clip-path:inset(0_calc(50%_-_0.5px)_0_0)] [translate:calc(var(--o)_*_-50%)_0] opacity-[calc(1_-_var(--o))] transition-[translate,opacity] motion-reduce:translate-none ${ease}`,
          )}
        >
          {label}
        </span>
        {splice && (
          <span
            aria-hidden="true"
            className={`[clip-path:inset(0_0_0_50%)] [translate:calc(var(--o)_*_50%)_0] opacity-[calc(1_-_var(--o))] transition-[translate,opacity] motion-reduce:translate-none ${ease}`}
          >
            {label}
          </span>
        )}
        {/* Reserves the width of the longer label. */}
        <span aria-hidden="true" className="invisible">
          {second}
        </span>
      </span>
      <span
        aria-hidden="true"
        data-slot="reveal-button-reveal"
        className={cn(
          'pointer-events-none absolute inset-0 flex items-center justify-center rounded-[inherit] transition-[clip-path] motion-reduce:opacity-(--o) motion-reduce:transition-opacity motion-reduce:[clip-path:none]',
          ease,
          overlayClip[reveal],
          !splice && 'bg-current',
        )}
      >
        <span className={cn(!splice && inverted[variant ?? 'default'])}>{second}</span>
      </span>
    </>
  )

  return (
    <Button
      data-reveal={reveal}
      variant={variant}
      asChild={asChild}
      className={cn(
        '[--o:0] [--x:50%] [--y:50%] focus-visible:[--o:1] active:[--o:1] hover:[--o:1]',
        className,
      )}
      onPointerEnter={(event) => {
        aim(event)
        onPointerEnter?.(event)
      }}
      onPointerLeave={(event) => {
        aim(event)
        onPointerLeave?.(event)
      }}
      onPointerDown={(event) => {
        aim(event)
        onPointerDown?.(event)
      }}
      {...props}
    >
      {child && React.isValidElement(child) ? React.cloneElement(child, undefined, inner) : inner}
    </Button>
  )
}

export { RevealButton }
