import { useId, useState } from 'react'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { OrgChart, type OrgChartPerson } from '@/components/ui/org-chart'
import { Switch } from '@/components/ui/switch'

const org: OrgChartPerson = {
  id: 'maya',
  name: 'Maya Ortiz',
  title: 'Chief Executive',
  department: 'Leadership',
  children: [
    {
      id: 'sam',
      name: 'Sam Patel',
      title: 'VP Engineering',
      department: 'Engineering',
      children: [
        {
          id: 'kai',
          name: 'Kai Nakamura',
          title: 'Platform Lead',
          department: 'Engineering',
          children: [
            { id: 'noor', name: 'Noor Haddad', title: 'Engineer', department: 'Engineering' },
            { id: 'teo', name: 'Teo Rossi', title: 'Engineer', department: 'Engineering' },
          ],
        },
        {
          id: 'lena',
          name: 'Lena Fischer',
          title: 'Apps Lead',
          department: 'Engineering',
          children: [
            { id: 'omar', name: 'Omar Said', title: 'Engineer', department: 'Engineering' },
            { id: 'ines', name: 'Inés Duarte', title: 'Engineer', department: 'Engineering' },
            { id: 'jun', name: 'Jun Li', title: 'Engineer', department: 'Engineering' },
          ],
        },
      ],
    },
    {
      id: 'ada',
      name: 'Ada Brooks',
      title: 'Head of Design',
      department: 'Design',
      children: [
        { id: 'leo', name: 'Leo Martin', title: 'Product Designer', department: 'Design' },
        { id: 'zoe', name: 'Zoe Clark', title: 'Brand Designer', department: 'Design' },
      ],
    },
    {
      id: 'ravi',
      name: 'Ravi Menon',
      title: 'VP Sales',
      department: 'Sales',
      children: [
        { id: 'eva', name: 'Eva Novak', title: 'Account Executive', department: 'Sales' },
        { id: 'tom', name: 'Tom Walsh', title: 'Account Executive', department: 'Sales' },
      ],
    },
    { id: 'priya', name: 'Priya Shah', title: 'Head of People', department: 'People' },
  ],
}

const reportsOf = (p: OrgChartPerson): number =>
  (p.children ?? []).reduce((sum, c) => sum + 1 + reportsOf(c), 0)

export default function OrgChartDemo() {
  const [person, setPerson] = useState<OrgChartPerson>(org)
  const [compact, setCompact] = useState(false)
  const id = useId()
  return (
    <div className="grid w-full gap-4 lg:grid-cols-[minmax(0,1fr)_15rem]">
      <div className="flex min-w-0 flex-col gap-3">
        <div className="flex items-center gap-2">
          <Switch id={id} checked={compact} onCheckedChange={setCompact} />
          <Label htmlFor={id}>Compact</Label>
        </div>
        <OrgChart data={org} compact={compact} onSelect={setPerson} height={420} />
      </div>
      <Card className="h-fit">
        <CardHeader className="flex flex-row items-center gap-3">
          <Avatar className="size-12">
            <AvatarFallback>
              {person.name
                .split(' ')
                .map((part) => part[0])
                .join('')}
            </AvatarFallback>
          </Avatar>
          <div className="grid gap-0.5">
            <CardTitle>{person.name}</CardTitle>
            <CardDescription>{person.title}</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="grid gap-1 text-sm">
          <p>
            <span className="text-muted-foreground">Department: </span>
            {person.department}
          </p>
          <p>
            <span className="text-muted-foreground">Direct reports: </span>
            {person.children?.length ?? 0}
          </p>
          <p>
            <span className="text-muted-foreground">Whole team: </span>
            {reportsOf(person)}
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
