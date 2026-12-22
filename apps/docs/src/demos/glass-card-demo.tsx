import { GlassCard } from '@/components/ui/glass-card'
import { MeshGradient } from '@/components/ui/mesh-gradient'

export default function GlassCardDemo() {
  return (
    <div className="relative isolate flex h-96 w-full items-center justify-center overflow-hidden rounded-xl border p-6">
      <MeshGradient />
      <div className="relative h-60 w-full max-w-sm">
        <GlassCard className="absolute inset-x-0 top-0 h-44 p-6">
          <p className="text-sm">Total balance</p>
          <p className="mt-1 font-semibold text-3xl tabular-nums">$12,480.00</p>
        </GlassCard>
        <GlassCard depth={2} className="absolute top-28 right-4 left-10 p-5">
          <p className="font-medium">Savings goal</p>
          <p className="text-sm">68% of $8,000 by June</p>
        </GlassCard>
        <GlassCard depth={3} className="absolute top-20 right-0 rounded-full px-3 py-1 text-sm">
          +4.2%
        </GlassCard>
      </div>
    </div>
  )
}
