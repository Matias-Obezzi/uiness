import { AsciiImage } from '@/components/ui/ascii-image'

export default function AsciiImageColorDemo() {
  return (
    <AsciiImage
      src="/img/gallery-1.png"
      alt="A gallery photo drawn in coloured characters"
      color
      cell={8}
      lens={0}
      className="h-80 w-full max-w-xl rounded-xl border bg-zinc-950"
    />
  )
}
