import { HoloCard } from '@/components/ui/holo-card'

export default function HoloCardDemo() {
  return (
    <HoloCard orientation className="w-64 bg-zinc-900 text-zinc-50">
      <div className="flex flex-col gap-3 p-4">
        <div className="flex items-center justify-between font-semibold text-sm">
          <span>Ember Fox</span>
          <span className="text-zinc-400">HP 120</span>
        </div>
        <img
          src="/img/gallery-5.png"
          alt=""
          className="aspect-[4/3] w-full rounded-md object-cover"
        />
        <p className="text-xs text-zinc-300">
          Quick strike: deals 40 damage and draws a card when played first.
        </p>
        <div className="flex justify-between text-[10px] text-zinc-500 uppercase tracking-widest">
          <span>Rare holo</span>
          <span>017/150</span>
        </div>
      </div>
    </HoloCard>
  )
}
