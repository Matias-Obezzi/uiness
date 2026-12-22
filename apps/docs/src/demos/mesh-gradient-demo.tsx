import { MeshGradient } from '@/components/ui/mesh-gradient'

export default function MeshGradientDemo() {
  return (
    <div className="relative isolate flex h-80 w-full items-center justify-center overflow-hidden rounded-xl border p-6 text-center">
      <MeshGradient />
      <div className="relative">
        <h2 className="font-bold text-3xl text-white tracking-tight drop-shadow-sm">
          Five colors, melting
        </h2>
        <p className="mt-2 text-sm text-white/85">
          The theme chart colors, drifting under fine grain.
        </p>
      </div>
    </div>
  )
}
