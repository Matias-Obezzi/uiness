import { GradientSurface, gradientShapes } from '@/components/ui/gradient-surface'

export default function GradientSurfaceShapesDemo() {
  return (
    <div className="@container w-full">
      <div className="grid grid-cols-2 gap-2 @2xl:grid-cols-4">
        {gradientShapes.map((shape) => (
          <GradientSurface
            key={shape}
            shape={shape}
            className="flex aspect-[4/3] items-end rounded-lg border p-2"
          >
            <span className="rounded bg-black/55 px-1.5 py-0.5 font-medium text-white text-xs">
              {shape}
            </span>
          </GradientSurface>
        ))}
      </div>
    </div>
  )
}
