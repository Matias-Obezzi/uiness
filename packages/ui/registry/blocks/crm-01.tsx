'use client'

import { Columns3Icon, MailIcon, Trash2Icon, UserRoundIcon, XIcon } from 'lucide-react'
import * as React from 'react'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { DataTable, type DataTableColumn } from '@/components/ui/data-table'
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from '@/components/ui/drawer'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'

export type ContactLifecycle = 'lead' | 'qualified' | 'customer' | 'churned'

export interface CrmContact {
  id: string
  name: string
  email: string
  phone?: string
  company: string
  /** Job title, shown under the name in the preview. */
  title?: string
  /** Who owns the relationship. */
  owner: string
  lifecycle: ContactLifecycle
  /** Last call, email or meeting, as an ISO date. */
  lastContacted: string
  /** Open deal value. */
  value: number
}

export interface CrmView {
  id: string
  label: string
  /** Which contacts the view keeps. Without it, the view shows everyone. */
  filter?: (contact: CrmContact) => boolean
}

/** The columns a reader can show or hide. The name always shows. */
export type CrmContactColumn =
  | 'company'
  | 'owner'
  | 'lifecycle'
  | 'lastContacted'
  | 'value'
  | 'phone'

export interface Crm01Labels {
  views: string
  name: string
  columns: Record<CrmContactColumn, string>
  lifecycles: Record<ContactLifecycle, string>
  showColumns: string
  /** `{count}` is replaced. */
  selected: string
  assign: string
  setLifecycle: string
  delete: string
  clearSelection: string
  email: string
  sendEmail: string
}

export interface Crm01Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  title?: React.ReactNode
  description?: React.ReactNode | null
  contacts?: CrmContact[]
  /** Saved views, shown as tabs with their counts. */
  views?: CrmView[]
  /** Columns shown at first. */
  defaultColumns?: CrmContactColumn[]
  /** Called with the whole list after a bulk change: a new owner, stage, or a delete. */
  onContactsChange?: (contacts: CrmContact[]) => void
  currency?: string
  locale?: string
  labels?: Partial<Crm01Labels>
}

const defaultLabels: Crm01Labels = {
  views: 'Saved views',
  name: 'Name',
  columns: {
    company: 'Company',
    owner: 'Owner',
    lifecycle: 'Stage',
    lastContacted: 'Last contacted',
    value: 'Open deals',
    phone: 'Phone',
  },
  lifecycles: { lead: 'Lead', qualified: 'Qualified', customer: 'Customer', churned: 'Churned' },
  showColumns: 'Columns',
  selected: '{count} selected',
  assign: 'Assign to',
  setLifecycle: 'Set stage',
  delete: 'Delete',
  clearSelection: 'Clear selection',
  email: 'Email',
  sendEmail: 'Send email',
}

const defaultContacts: CrmContact[] = [
  {
    id: 'c1',
    name: 'Maya Chen',
    email: 'maya@northwind.io',
    phone: '+1 415 555 0134',
    company: 'Northwind',
    title: 'Head of Operations',
    owner: 'Ana Ruiz',
    lifecycle: 'customer',
    lastContacted: '2026-12-18',
    value: 24000,
  },
  {
    id: 'c2',
    name: 'Daniel Okoro',
    email: 'daniel@lumenlabs.com',
    phone: '+44 20 7946 0321',
    company: 'Lumen Labs',
    title: 'CTO',
    owner: 'Tom Becker',
    lifecycle: 'qualified',
    lastContacted: '2026-12-15',
    value: 7200,
  },
  {
    id: 'c3',
    name: 'Sofia Rossi',
    email: 'sofia@harbor.co',
    company: 'Harbor & Co',
    title: 'Procurement lead',
    owner: 'Ana Ruiz',
    lifecycle: 'lead',
    lastContacted: '2026-12-20',
    value: 0,
  },
  {
    id: 'c4',
    name: 'Kenji Watanabe',
    email: 'kenji@atlasfreight.jp',
    phone: '+81 3 5550 1987',
    company: 'Atlas Freight',
    title: 'VP Logistics',
    owner: 'Priya Natarajan',
    lifecycle: 'qualified',
    lastContacted: '2026-12-02',
    value: 46000,
  },
  {
    id: 'c5',
    name: 'Lena Fischer',
    email: 'lena@pinecone.de',
    company: 'Pinecone',
    title: 'Founder',
    owner: 'Tom Becker',
    lifecycle: 'lead',
    lastContacted: '2026-11-28',
    value: 0,
  },
  {
    id: 'c6',
    name: 'Omar Haddad',
    email: 'omar@kestrel.bank',
    phone: '+971 4 555 0172',
    company: 'Kestrel Bank',
    title: 'Director of IT',
    owner: 'Priya Natarajan',
    lifecycle: 'customer',
    lastContacted: '2026-12-21',
    value: 64000,
  },
  {
    id: 'c7',
    name: 'Grace Miller',
    email: 'grace@mosaic.app',
    company: 'Mosaic',
    title: 'Operations manager',
    owner: 'Ana Ruiz',
    lifecycle: 'churned',
    lastContacted: '2026-10-09',
    value: 0,
  },
  {
    id: 'c8',
    name: 'Lucas Martins',
    email: 'lucas@brightline.com.br',
    phone: '+55 11 5555 0190',
    company: 'Brightline',
    title: 'Head of Growth',
    owner: 'Sara Okafor',
    lifecycle: 'customer',
    lastContacted: '2026-12-11',
    value: 12500,
  },
]

const defaultViews: CrmView[] = [
  { id: 'all', label: 'All contacts' },
  { id: 'mine', label: 'My contacts', filter: (c) => c.owner === 'Ana Ruiz' },
  { id: 'leads', label: 'New leads', filter: (c) => c.lifecycle === 'lead' },
  { id: 'customers', label: 'Customers', filter: (c) => c.lifecycle === 'customer' },
]

const lifecycles: ContactLifecycle[] = ['lead', 'qualified', 'customer', 'churned']

const lifecycleVariant: Record<ContactLifecycle, 'default' | 'secondary' | 'outline'> = {
  lead: 'outline',
  qualified: 'secondary',
  customer: 'default',
  churned: 'outline',
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

/**
 * A contacts list. Saved views sit in tabs with their counts, stage and owner chips filter the
 * table, a column picker shows or hides columns, and picking rows brings up bulk actions to
 * reassign, restage or delete them. A name opens the contact in a drawer. The table turns into
 * cards on a narrow container.
 */
function Crm01({
  title = 'Contacts',
  description = 'Everyone you sell to, in the views your team uses.',
  contacts: contactsProp = defaultContacts,
  views = defaultViews,
  defaultColumns = ['company', 'owner', 'lifecycle', 'lastContacted', 'value'],
  onContactsChange,
  currency = 'USD',
  locale = 'en-US',
  labels: labelsProp,
  className,
  ...props
}: Crm01Props) {
  const labels = {
    ...defaultLabels,
    ...labelsProp,
    columns: { ...defaultLabels.columns, ...labelsProp?.columns },
    lifecycles: { ...defaultLabels.lifecycles, ...labelsProp?.lifecycles },
  }
  const headingId = React.useId()
  const [contacts, setContacts] = React.useState(contactsProp)
  const [view, setView] = React.useState(views[0]?.id ?? '')
  const [shown, setShown] = React.useState<ReadonlySet<CrmContactColumn>>(
    () => new Set(defaultColumns),
  )
  const [selection, setSelection] = React.useState<string[]>([])
  const [previewId, setPreviewId] = React.useState<string | null>(null)

  const owners = [...new Set(contacts.map((c) => c.owner))]
  const preview = contacts.find((c) => c.id === previewId)
  const formatMoney = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  })
  const formatDate = new Intl.DateTimeFormat(locale, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })

  const update = (next: CrmContact[]) => {
    setContacts(next)
    onContactsChange?.(next)
  }
  const changeSelected = (patch: Partial<CrmContact>) =>
    update(contacts.map((c) => (selection.includes(c.id) ? { ...c, ...patch } : c)))

  const all: Record<CrmContactColumn, DataTableColumn<CrmContact>> = {
    company: { id: 'company', header: labels.columns.company, accessor: 'company', sortable: true },
    owner: { id: 'owner', header: labels.columns.owner, accessor: 'owner', sortable: true },
    lifecycle: {
      id: 'lifecycle',
      header: labels.columns.lifecycle,
      accessor: 'lifecycle',
      sortable: true,
      card: 'badge',
      searchable: false,
      compare: (a, b) => lifecycles.indexOf(a.lifecycle) - lifecycles.indexOf(b.lifecycle),
      cell: (c) => (
        <Badge variant={lifecycleVariant[c.lifecycle]}>{labels.lifecycles[c.lifecycle]}</Badge>
      ),
    },
    lastContacted: {
      id: 'lastContacted',
      header: labels.columns.lastContacted,
      accessor: 'lastContacted',
      sortable: true,
      searchable: false,
      cell: (c) => formatDate.format(new Date(c.lastContacted)),
    },
    value: {
      id: 'value',
      header: labels.columns.value,
      accessor: 'value',
      sortable: true,
      align: 'right',
      searchable: false,
      className: 'tabular-nums',
      cell: (c) => (c.value ? formatMoney.format(c.value) : '—'),
    },
    phone: { id: 'phone', header: labels.columns.phone, accessor: 'phone' },
  }
  const columns: DataTableColumn<CrmContact>[] = [
    {
      id: 'name',
      header: labels.name,
      label: labels.name,
      accessor: (c) => `${c.name} ${c.email}`,
      compare: (a, b) => a.name.localeCompare(b.name),
      sortable: true,
      card: 'title',
      cell: (c) => (
        <span className="flex min-w-0 items-center gap-3">
          <Avatar className="size-8">
            <AvatarFallback className="text-xs">{initials(c.name)}</AvatarFallback>
          </Avatar>
          <span className="grid min-w-0">
            <button
              type="button"
              onClick={() => setPreviewId(c.id)}
              className="relative truncate rounded-sm text-left font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50 pointer-coarse:after:absolute pointer-coarse:after:-inset-y-3 pointer-coarse:after:inset-x-0"
            >
              {c.name}
            </button>
            <span className="truncate text-muted-foreground text-xs">{c.email}</span>
          </span>
        </span>
      ),
    },
    ...(Object.keys(all) as CrmContactColumn[]).filter((id) => shown.has(id)).map((id) => all[id]),
  ]
  const filters = [
    {
      column: 'lifecycle',
      title: labels.columns.lifecycle,
      options: lifecycles.map((value) => ({ value, label: labels.lifecycles[value] })),
    },
    { column: 'owner', title: labels.columns.owner },
  ].filter((f) => shown.has(f.column as CrmContactColumn))

  const columnPicker = (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm">
          <Columns3Icon aria-hidden />
          {labels.showColumns}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {(Object.keys(all) as CrmContactColumn[]).map((id) => (
          <DropdownMenuCheckboxItem
            key={id}
            checked={shown.has(id)}
            onSelect={(e) => e.preventDefault()}
            onCheckedChange={(on) => {
              const next = new Set(shown)
              if (on) next.add(id)
              else next.delete(id)
              setShown(next)
            }}
          >
            {labels.columns[id]}
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )

  return (
    <section
      data-slot="block-crm-01"
      aria-labelledby={headingId}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 @xl:px-6">
        <header>
          <h2 id={headingId} className="text-heading">
            {title}
          </h2>
          {description && <p className="mt-1 text-muted-foreground text-sm">{description}</p>}
        </header>

        <Tabs
          value={view}
          onValueChange={(next) => {
            setView(next)
            setSelection([])
          }}
          className="gap-4"
        >
          <TabsList aria-label={labels.views} className="max-w-full justify-start overflow-x-auto">
            {views.map((v) => (
              <TabsTrigger key={v.id} value={v.id} className="flex-none">
                {v.label}
                <span className="text-muted-foreground tabular-nums">
                  {v.filter ? contacts.filter(v.filter).length : contacts.length}
                </span>
              </TabsTrigger>
            ))}
          </TabsList>

          {selection.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-muted/50 px-3 py-2">
              <output className="mr-auto font-medium text-sm tabular-nums">
                {labels.selected.replace('{count}', String(selection.length))}
              </output>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm">
                    <UserRoundIcon aria-hidden />
                    {labels.assign}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuLabel>{labels.assign}</DropdownMenuLabel>
                  {owners.map((owner) => (
                    <DropdownMenuItem key={owner} onSelect={() => changeSelected({ owner })}>
                      {owner}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm">
                    {labels.setLifecycle}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuLabel>{labels.setLifecycle}</DropdownMenuLabel>
                  {lifecycles.map((lifecycle) => (
                    <DropdownMenuItem
                      key={lifecycle}
                      onSelect={() => changeSelected({ lifecycle })}
                    >
                      {labels.lifecycles[lifecycle]}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  update(contacts.filter((c) => !selection.includes(c.id)))
                  setSelection([])
                }}
              >
                <Trash2Icon aria-hidden />
                {labels.delete}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="size-8"
                aria-label={labels.clearSelection}
                onClick={() => setSelection([])}
              >
                <XIcon aria-hidden />
              </Button>
            </div>
          )}

          {views.map((v) => (
            <TabsContent key={v.id} value={v.id}>
              <DataTable
                data={v.filter ? contacts.filter(v.filter) : contacts}
                columns={columns}
                filters={filters}
                selectable
                selection={selection}
                onSelectionChange={setSelection}
                defaultSort={[{ id: 'name', desc: false }]}
                toolbar={columnPicker}
                pageSize={8}
              />
            </TabsContent>
          ))}
        </Tabs>
      </div>

      <Drawer open={preview != null} onOpenChange={(open) => !open && setPreviewId(null)}>
        <DrawerContent side="right" className="w-full max-w-md">
          {preview && (
            <>
              <DrawerHeader className="pt-6">
                <Avatar className="mb-3 size-14">
                  <AvatarFallback className="text-lg">{initials(preview.name)}</AvatarFallback>
                </Avatar>
                <DrawerTitle>{preview.name}</DrawerTitle>
                <DrawerDescription>
                  {[preview.title, preview.company].filter(Boolean).join(' · ')}
                </DrawerDescription>
              </DrawerHeader>
              <DrawerBody>
                <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-3 text-sm">
                  <dt className="text-muted-foreground">{labels.email}</dt>
                  <dd className="truncate">{preview.email}</dd>
                  {preview.phone && (
                    <>
                      <dt className="text-muted-foreground">{labels.columns.phone}</dt>
                      <dd className="tabular-nums">{preview.phone}</dd>
                    </>
                  )}
                  <dt className="text-muted-foreground">{labels.columns.owner}</dt>
                  <dd>{preview.owner}</dd>
                  <dt className="text-muted-foreground">{labels.columns.lifecycle}</dt>
                  <dd>
                    <Badge variant={lifecycleVariant[preview.lifecycle]}>
                      {labels.lifecycles[preview.lifecycle]}
                    </Badge>
                  </dd>
                  <dt className="text-muted-foreground">{labels.columns.lastContacted}</dt>
                  <dd>{formatDate.format(new Date(preview.lastContacted))}</dd>
                  <dt className="text-muted-foreground">{labels.columns.value}</dt>
                  <dd className="tabular-nums">
                    {preview.value ? formatMoney.format(preview.value) : '—'}
                  </dd>
                </dl>
              </DrawerBody>
              <DrawerFooter>
                <Button asChild>
                  <a href={`mailto:${preview.email}`}>
                    <MailIcon aria-hidden />
                    {labels.sendEmail}
                  </a>
                </Button>
              </DrawerFooter>
            </>
          )}
        </DrawerContent>
      </Drawer>
    </section>
  )
}

export { Crm01 }
