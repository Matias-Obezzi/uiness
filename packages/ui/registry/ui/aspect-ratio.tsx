import type * as React from 'react'
import { cn } from '@/lib/utils'

export interface AspectRatioProps extends React.ComponentProps<'div'> {
  /** Width over height, `16 / 9`. Default 1. */
  ratio?: number
}

// The CSS aspect-ratio property does the work, so there is no padding hack and no script.
function AspectRatio({ ratio = 1, className, style, ...props }: AspectRatioProps) {
  return (
    <div
      data-slot="aspect-ratio"
      className={cn('relative w-full overflow-hidden', className)}
      style={{ aspectRatio: ratio, ...style }}
      {...props}
    />
  )
}

export { AspectRatio }
