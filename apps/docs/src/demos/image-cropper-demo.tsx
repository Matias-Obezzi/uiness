'use client'

import * as React from 'react'
import { Button } from '@/components/ui/button'
import { type CropArea, ImageCropper, type ImageCropperHandle } from '@/components/ui/image-cropper'

export default function ImageCropperDemo() {
  const cropper = React.useRef<ImageCropperHandle>(null)
  const [area, setArea] = React.useState<CropArea>()
  const [preview, setPreview] = React.useState<string>()
  React.useEffect(() => () => (preview ? URL.revokeObjectURL(preview) : undefined), [preview])

  return (
    <div className="flex w-full max-w-lg flex-col gap-4">
      <ImageCropper
        ref={cropper}
        src="/img/gallery-3.png"
        alt="Dusk in the forest"
        aspect={1}
        shape="circle"
        onCropComplete={setArea}
      />
      <div className="flex items-center gap-3">
        <Button
          variant="outline"
          onClick={async () => {
            const blob = await cropper.current?.getCroppedBlob()
            if (blob) setPreview(URL.createObjectURL(blob))
          }}
        >
          Crop
        </Button>
        {preview && (
          <img src={preview} alt="The cropped avatar" className="size-12 rounded-full border" />
        )}
        {area && (
          <span className="text-muted-foreground text-xs tabular-nums">
            x {area.x}, y {area.y}
          </span>
        )}
      </div>
    </div>
  )
}
