import { GradientSurface, gradientSurfaces } from '@/components/ui/gradient-surface'

export default function GradientSurfaceSurfacesDemo() {
  return (
    <div className="@container w-full">
      <div className="grid grid-cols-2 gap-2 @xl:grid-cols-5">
        {gradientSurfaces.map((surface) => (
          <GradientSurface
            key={surface}
            surface={surface}
            scale={0.6}
            className="flex aspect-[4/3] items-end rounded-lg border p-2"
          >
            <span className="rounded bg-black/55 px-1.5 py-0.5 font-medium text-white text-xs">
              {surface}
            </span>
          </GradientSurface>
        ))}
      </div>
    </div>
  )
}
