import * as React from 'react'
import { Spreadsheet } from '@/components/ui/spreadsheet'

const budget = [
  ['Item', 'Jan', 'Feb', 'Mar', 'Total'],
  ['Rent', '1200', '1200', '1200', '=SUM(B2:D2)'],
  ['Food', '340', '298', '410', '=SUM(B3:D3)'],
  ['Travel', '90', '420', '65', '=SUM(B4:D4)'],
  ['Total', '=SUM(B2:B4)', '=SUM(C2:C4)', '=SUM(D2:D4)', '=SUM(E2:E4)'],
  ['Average', '=AVG(B2:B4)', '=AVG(C2:C4)', '=AVG(D2:D4)', '=E5/3'],
]

export default function SpreadsheetDemo() {
  const [data, setData] = React.useState(budget)
  return (
    <div className="flex w-full max-w-2xl flex-col gap-2">
      <Spreadsheet value={data} onChange={setData} rows={12} columns={6} className="h-80" />
      <p className="text-muted-foreground text-sm">
        Change a month and the totals follow. Try =MAX(B2:D4) in an empty cell, or paste a range
        from Excel.
      </p>
    </div>
  )
}
