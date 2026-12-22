'use client'

import * as React from 'react'
import { Marquee } from '@/components/ui/marquee'
import { cn } from '@/lib/utils'

export interface Marquee3DProps extends React.ComponentProps<'div'> {
  /** How many columns to deal the children into. Default 4. */
  columns?: number
  /** Seconds for one loop of the slowest column; the others run a little faster. Default 40. */
  duration?: number
}

/**
 * A wall of cards or images laid on a tilted plane, in columns that scroll up and down at
 * different speeds. The children are dealt into the columns in turn, and each column is a
 * vertical `Marquee`, so the loop has no seam. Pointing at the wall or tabbing into it pauses
 * every column; the edges fade out. With reduced motion the columns stand still and the wall
 * is a tilted grid.
 */
function Marquee3D({
  columns = 4,
  duration = 40,
  className,
  style,
  children,
  ...props
}: Marquee3DProps) {
  const cards = React.Children.toArray(children)
  const count = Math.max(1, Math.min(columns, cards.length))
  const dealt = Array.from({ length: count }, (_, c) => cards.filter((_, i) => i % count === c))
  return (
    <div
      data-slot="marquee-3d"
      className={cn(
        'relative h-[32rem] w-full overflow-hidden [perspective:1000px] hover:[&_[data-slot=marquee-group]]:[animation-play-state:paused] focus-within:[&_[data-slot=marquee-group]]:[animation-play-state:paused]',
        className,
      )}
      style={{
        maskImage: 'radial-gradient(ellipse at center, #000 45%, transparent 75%)',
        ...style,
      }}
      {...props}
    >
      <div
        data-slot="marquee-3d-plane"
        className="absolute top-1/2 left-1/2 grid h-[180%] w-[140%] gap-4 [transform-style:preserve-3d]"
        style={{
          gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))`,
          transform: 'translate(-50%, -50%) rotateX(35deg) rotateZ(-25deg)',
        }}
      >
        {dealt.map((column, c) => (
          <Marquee
            // biome-ignore lint/suspicious/noArrayIndexKey: columns are positions, not records
            key={c}
            vertical
            reverse={c % 2 === 1}
            fade={false}
            pauseOnHover={false}
            repeat={4}
            duration={duration / (1 + 0.2 * (c % 3))}
            className="h-full"
          >
            {column}
          </Marquee>
        ))}
      </div>
    </div>
  )
}

export { Marquee3D }
