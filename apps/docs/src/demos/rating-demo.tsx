import { HeartIcon } from 'lucide-react'
import { useState } from 'react'
import { Label } from '@/components/ui/label'
import { Rating } from '@/components/ui/rating'

export default function RatingDemo() {
  const [stars, setStars] = useState(3.5)
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Label id="rating-stay">How was your stay?</Label>
        <Rating aria-labelledby="rating-stay" value={stars} onValueChange={setStars} allowHalf />
        <p className="text-muted-foreground text-sm">
          {stars === 0 ? 'Not rated yet.' : `You gave it ${stars} of 5.`}
        </p>
      </div>
      <div className="flex items-center gap-2 text-sm">
        <Rating readOnly value={4.3} />
        <span className="text-muted-foreground">4.3 from 128 reviews</span>
      </div>
      <Rating
        aria-label="Favorite level"
        defaultValue={2}
        icon={<HeartIcon />}
        className="[&_[data-slot=rating-fill]]:text-rose-500"
      />
    </div>
  )
}
