import { LightRays } from '@/components/ui/light-rays'

export default function LightRaysDemo() {
  return (
    <div className="relative isolate flex h-80 w-full items-end justify-center overflow-hidden rounded-xl border bg-neutral-950 p-8 text-center text-white">
      <LightRays origin="pointer" color="oklch(0.95 0.06 90)" />
      <div className="relative">
        <h2 className="font-bold text-3xl tracking-tight">Into the light</h2>
        <p className="mt-2 text-sm text-white/75">Move the pointer and the light follows.</p>
      </div>
    </div>
  )
}
