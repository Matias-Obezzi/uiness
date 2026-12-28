import { Fx, fluted, grain, halftone, lines } from '@/components/ui/fx'

const presets = [
  { title: 'halftone({ size: 4 })', effects: [halftone({ size: 4 })] },
  { title: 'grain(0.1)', effects: [grain(0.1)] },
  { title: 'fluted()', effects: [fluted()] },
  { title: 'lines({ spacing: 4, color })', effects: [lines({ spacing: 4, color: '#7c2d12' })] },
]

export default function FxTextureDemo() {
  return (
    <div className="grid w-full grid-cols-2 gap-3">
      {presets.map((p) => (
        <figure key={p.title} className="flex flex-col gap-1">
          <Fx src="/img/photos/pottery.jpg" alt="" effects={p.effects} />
          <figcaption className="truncate font-mono text-muted-foreground text-xs">
            {p.title}
          </figcaption>
        </figure>
      ))}
    </div>
  )
}
