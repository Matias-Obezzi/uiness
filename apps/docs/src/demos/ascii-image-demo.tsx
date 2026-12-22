import { AsciiImage } from '@/components/ui/ascii-image'

export default function AsciiImageDemo() {
  return (
    <AsciiImage
      src="/img/gallery-3.png"
      alt="A gallery photo drawn in characters"
      className="h-80 w-full max-w-xl rounded-xl border bg-background"
    />
  )
}
