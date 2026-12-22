import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { EmojiPicker } from '@/components/ui/emoji-picker'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'

export default function EmojiPickerDemo() {
  const [picked, setPicked] = useState('🙂')
  const [open, setOpen] = useState(false)

  return (
    <div className="flex flex-wrap items-start justify-center gap-6">
      <EmojiPicker onEmojiSelect={setPicked} />
      <div className="flex flex-col items-center gap-3">
        <span className="text-5xl" role="img" aria-label="Last picked">
          {picked}
        </span>
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button variant="outline">Pick in a popover</Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0">
            <EmojiPicker
              onEmojiSelect={(emoji) => {
                setPicked(emoji)
                setOpen(false)
              }}
            />
          </PopoverContent>
        </Popover>
      </div>
    </div>
  )
}
