import {
  BottomSheet,
  BottomSheetBody,
  BottomSheetContent,
  BottomSheetDescription,
  BottomSheetHeader,
  BottomSheetTitle,
  BottomSheetTrigger,
} from '@/components/ui/bottom-sheet'
import { Button } from '@/components/ui/button'

const songs = Array.from({ length: 24 }, (_, i) => `Track ${i + 1}`)

export default function BottomSheetDemo() {
  return (
    <BottomSheet snapPoints={[0.4, 0.9]}>
      <BottomSheetTrigger asChild>
        <Button variant="outline">Open queue</Button>
      </BottomSheetTrigger>
      <BottomSheetContent className="mx-auto max-w-md">
        <BottomSheetHeader>
          <BottomSheetTitle>Up next</BottomSheetTitle>
          <BottomSheetDescription>
            Drag the handle up for more, down to close.
          </BottomSheetDescription>
        </BottomSheetHeader>
        <BottomSheetBody>
          <ol className="divide-y text-sm">
            {songs.map((song) => (
              <li key={song} className="py-3">
                {song}
              </li>
            ))}
          </ol>
        </BottomSheetBody>
      </BottomSheetContent>
    </BottomSheet>
  )
}
