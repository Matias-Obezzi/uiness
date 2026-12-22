import { QRCode } from '@/components/ui/qr-code'

export default function QRCodeDemo() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-8">
      <div className="rounded-xl bg-white p-4 text-neutral-950">
        <QRCode value="https://uiness.vercel.app" />
      </div>
      <div className="rounded-xl bg-white p-4 text-neutral-950">
        <QRCode
          value="https://uiness.vercel.app/docs/components/qr-code"
          label="uiness QR code docs"
          rounded
          logo="/logo.svg"
        />
      </div>
    </div>
  )
}
