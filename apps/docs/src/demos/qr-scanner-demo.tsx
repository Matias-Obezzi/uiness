import { useState } from 'react'
import { QrScanner, type ScanResult } from '@/components/ui/qr-scanner'

export default function QrScannerDemo() {
  const [scans, setScans] = useState<ScanResult[]>([])
  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <QrScanner onScan={(result) => setScans((s) => [result, ...s].slice(0, 3))} />
      {scans.length > 0 && (
        <ul className="grid gap-1 text-sm">
          {scans.map((scan, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: the same code can be scanned twice
            <li key={i} className="flex gap-2">
              <span className="shrink-0 rounded border px-1.5 font-mono text-muted-foreground text-xs leading-5">
                {scan.format}
              </span>
              <span className="min-w-0 truncate">{scan.rawValue}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
