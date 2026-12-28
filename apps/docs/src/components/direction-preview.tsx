import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { GradientSurface } from '@/components/ui/gradient-surface'
import { Input } from '@/components/ui/input'
import { directions } from '~/lib/directions'
import { fontPairings } from '~/lib/fonts'
import { presetCss } from '~/lib/themes'

const bars = [70, 45, 90, 60, 35]

/**
 * A type specimen in one direction: eyebrow, headline, body, actions, a field, chart colors,
 * its gradient surface and code, in its own fonts, colors, radius and motion. It always shows
 * the direction, not the reader's theme, and follows the site's light or dark.
 */
export function DirectionPreview({ name }: { name: string }) {
  const direction = directions.find((d) => d.name === name)
  if (!direction) {
    return (
      <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">
        Direction <code>{name}</code> not found.
      </p>
    )
  }
  const fonts = fontPairings[direction.theme.font ?? 'system']
  return (
    <figure className="not-prose my-6 overflow-hidden rounded-xl border">
      <style>{presetCss(direction)}</style>
      <div data-preset={direction.name} className="@container bg-background p-5 sm:p-8">
        <p className="font-semibold text-muted-foreground text-xs uppercase tracking-widest">
          {direction.name}
        </p>
        <p
          className="mt-2 text-balance font-semibold text-3xl leading-tight tracking-tight @lg:text-4xl"
          style={{ fontFamily: 'var(--font-heading)' }}
        >
          Every word set in its own voice
        </p>
        <p className="mt-3 max-w-prose text-muted-foreground">{direction.summary}</p>
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <Button>Get started</Button>
          <Button variant="outline">Read more</Button>
          <Badge variant="secondary">New</Badge>
        </div>
        <div className="mt-5 flex max-w-md gap-2">
          <Input
            aria-label="Email"
            type="email"
            placeholder="you@example.com"
            className="w-0 min-w-0 flex-1"
          />
          <Button variant="secondary">Subscribe</Button>
        </div>
        <div className="mt-6 flex flex-wrap items-end gap-6">
          <div aria-hidden className="flex h-12 items-end gap-1.5">
            {bars.map((h, i) => (
              <span
                key={h}
                className="w-4 rounded-t-sm"
                style={{ height: `${h}%`, background: `var(--chart-${i + 1})` }}
              />
            ))}
          </div>
          {/* No colors: it reads the chart colors of the scope it sits in, this direction's. */}
          <GradientSurface
            {...direction.gradient}
            speed={direction.theme.motion === 'none' ? 0 : 1}
            className="h-12 w-28 rounded-md border"
          />
          <code className="rounded-md bg-muted px-2 py-1 text-sm">npm run build</code>
        </div>
      </div>
      <figcaption className="border-t px-4 py-2 text-muted-foreground text-xs">
        {fonts.label}, radius {direction.theme.radius}rem, motion {direction.theme.motion ?? 'full'}
        , {direction.gradient.shape} gradient with {direction.gradient.surface}
      </figcaption>
    </figure>
  )
}
