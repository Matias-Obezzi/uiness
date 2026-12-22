import { StickerPeel } from '@/components/ui/sticker-peel'

export default function StickerPeelDemo() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-12 py-12">
      <StickerPeel className="-rotate-6">
        <img
          src="/img/gallery-2.png"
          alt="Mountain lake at dawn"
          className="size-40 rounded-2xl object-cover"
        />
      </StickerPeel>
      <StickerPeel className="rotate-3">
        <div className="grid size-40 place-items-center rounded-full bg-primary p-6 text-center font-bold text-2xl text-primary-foreground leading-tight">
          Made with care
        </div>
      </StickerPeel>
    </div>
  )
}
