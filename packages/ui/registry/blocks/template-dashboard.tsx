'use client'

import {
  DownloadIcon,
  FileTextIcon,
  GlobeIcon,
  KeyRoundIcon,
  LayoutDashboardIcon,
  type LucideIcon,
  MailIcon,
  MegaphoneIcon,
  ShieldOffIcon,
  WebhookIcon,
} from 'lucide-react'
import type * as React from 'react'
import { Badge } from '@/components/ui/badge'
import { BarChart } from '@/components/ui/bar-chart'
import { Button } from '@/components/ui/button'
import { addDays, type DateRange, startOfDay } from '@/components/ui/calendar'
import { DataTable, type DataTableColumn } from '@/components/ui/data-table'
import { EmptyState } from '@/components/ui/empty-state'
import { MetricCard } from '@/components/ui/metric-card'
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarLink,
  SidebarMenu,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from '@/components/ui/sidebar'
import { Skeleton } from '@/components/ui/skeleton'
import { Sparkline } from '@/components/ui/sparkline'
import { UsageMeter } from '@/components/ui/usage-meter'
import { cn } from '@/lib/utils'
import { PageHeader03 } from './page-header-03'

export interface TemplateDashboardProps extends React.ComponentProps<'div'> {
  /** The product's name, in the sidebar and the phone bar. */
  brand?: string
  /** The customer's workspace, first in the breadcrumbs. */
  workspace?: string
  /** The sending domain in the copy, the one whose DKIM record broke. */
  domain?: string
  /** Placeholders in every panel, while the numbers load. */
  loading?: boolean
}

interface Issue {
  id: string
  issue: string
  where: string
  since: string
  affected: number
  severity: 'Blocking' | 'Degraded' | 'Watch'
}

const DAY = 86_400_000
const SENT_PER_DAY = 14_200
const LIMIT = 2_000_000
const usage = [
  { key: 'transactional', label: 'Transactional', value: 1_214_300 },
  { key: 'broadcast', label: 'Broadcast', value: 408_900 },
]

const count = new Intl.NumberFormat('en-US')
const short = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' })
const percent = (n: number) =>
  new Intl.NumberFormat('en-US', { style: 'percent', maximumFractionDigits: 2 }).format(n)

/** A repeatable wobble, so the same day always shows the same sample numbers. */
const wave = (seed: number) => {
  const x = Math.sin(seed * 12.9898) * 43758.5453
  return x - Math.floor(x)
}

/** The day the DKIM record stopped resolving: three days ago, so it is always in the default range. */
const incident = () => addDays(startOfDay(new Date()), -3)

/** One row per day of the range, at most 90, with a spike of hard bounces on the incident. */
function bounces(range: DateRange) {
  const to = range.to ?? range.from ?? startOfDay(new Date())
  const from = range.from ?? to
  const length = Math.min(Math.max(Math.round((to.getTime() - from.getTime()) / DAY) + 1, 1), 90)
  const spike = incident().getTime()
  return Array.from({ length }, (_, i) => {
    const date = addDays(to, i - length + 1)
    const seed = Math.floor(date.getTime() / DAY)
    const broke = Math.abs(date.getTime() - spike) < DAY / 2
    return {
      date: date.toISOString().slice(0, 10),
      hard: Math.round(38 + wave(seed) * 30 + (broke ? 1_840 : 0)),
      soft: Math.round(70 + wave(seed + 1) * 60),
      complaints: Math.round(2 + wave(seed + 2) * 5),
      sent: Math.round(SENT_PER_DAY * (0.85 + wave(seed + 3) * 0.3)),
      latency: 1.5 + wave(seed + 4) * 0.6 + (broke ? 0.9 : 0),
    }
  })
}

/** When the monthly allowance runs out at this month's pace, or null when it lasts. */
function runsOut(used: number) {
  const today = startOfDay(new Date())
  const reset = new Date(today.getFullYear(), today.getMonth() + 1, 1)
  const date = addDays(today, Math.ceil((LIMIT - used) / (used / today.getDate())))
  return { date: date < reset ? date : null, reset }
}

const severityOrder = { Blocking: 0, Degraded: 1, Watch: 2 }

const columns: DataTableColumn<Issue>[] = [
  {
    id: 'issue',
    header: 'Issue',
    accessor: (row) => `${row.issue} ${row.where}`,
    cell: (row) => (
      <span className="grid gap-0.5">
        <span className="font-medium">{row.issue}</span>
        <code className="break-all font-normal text-muted-foreground text-xs">{row.where}</code>
      </span>
    ),
  },
  {
    id: 'severity',
    header: 'Severity',
    card: 'badge',
    sortable: true,
    compare: (a, b) => severityOrder[a.severity] - severityOrder[b.severity],
    cell: (row) => (
      <Badge variant={row.severity === 'Blocking' ? 'destructive' : 'outline'}>
        {row.severity}
      </Badge>
    ),
  },
  { id: 'since', header: 'Since', searchable: false },
  {
    id: 'affected',
    header: 'Emails affected',
    align: 'right',
    sortable: true,
    searchable: false,
    cell: (row) => (row.affected ? count.format(row.affected) : '–'),
  },
  {
    id: 'actions',
    header: <span className="sr-only">Actions</span>,
    label: 'Actions',
    align: 'right',
    cell: (row) => (
      <Button variant="outline" size="sm" asChild>
        <a href={`#${row.id}`}>
          Fix<span className="sr-only"> {row.issue}</span>
        </a>
      </Button>
    ),
  },
]

/** A panel whose heading is the question it answers. */
function Panel({
  id,
  question,
  answer,
  className,
  children,
}: {
  id: string
  question: string
  answer?: React.ReactNode
  className?: string
  children: React.ReactNode
}) {
  return (
    <section
      aria-labelledby={id}
      className={cn('flex min-w-0 flex-col gap-4 rounded-lg border bg-card p-4', className)}
    >
      <div className="grid gap-0.5">
        <h2 id={id} className="font-semibold text-sm">
          {question}
        </h2>
        {answer && <p className="text-muted-foreground text-sm">{answer}</p>}
      </div>
      {children}
    </section>
  )
}

function Body({ range, domain, loading }: { range: DateRange; domain: string; loading: boolean }) {
  const days = bounces(range)
  const sent = days.reduce((sum, d) => sum + d.sent, 0)
  const failed = days.reduce((sum, d) => sum + d.hard + d.soft, 0)
  const complaints = days.reduce((sum, d) => sum + d.complaints, 0)
  const rate = sent ? 1 - failed / sent : 1
  const latency = days.map((d) => d.latency)
  const median = [...latency].sort((a, b) => a - b)[Math.floor(latency.length / 2)] ?? 0
  const broke = short.format(incident())
  const inRange = days.some((d) => d.hard > 1_000)
  const used = usage.reduce((sum, s) => sum + s.value, 0)
  const { date: out, reset } = runsOut(used)
  const issues: Issue[] = [
    {
      id: 'dkim',
      issue: 'DKIM record not found',
      where: domain,
      since: broke,
      affected: 1_840,
      severity: 'Blocking',
    },
    {
      id: 'webhook',
      issue: 'Webhook answers 502',
      where: 'api.fernhill.co/hooks/mail',
      since: '2 hours ago',
      affected: 312,
      severity: 'Degraded',
    },
    {
      id: 'template',
      issue: 'Bounce rate of 6.1% on a template',
      where: 'invoice-reminder',
      since: short.format(addDays(incident(), -2)),
      affected: 204,
      severity: 'Degraded',
    },
    {
      id: 'list',
      issue: 'Hard bounces from an imported list',
      where: 'winter-menu-2026',
      since: short.format(addDays(incident(), -5)),
      affected: 96,
      severity: 'Watch',
    },
    {
      id: 'dmarc',
      issue: 'DMARC policy is p=none',
      where: 'fernhill.co',
      since: 'Setup',
      affected: 0,
      severity: 'Watch',
    },
  ]

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4 @4xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <Panel
        id="dashboard-delivery"
        question="Is mail getting through?"
        answer={
          loading
            ? 'Counting…'
            : `${percent(rate)} of ${count.format(sent)} emails reached the inbox server.`
        }
      >
        {loading ? (
          <Skeleton className="h-[220px] w-full" />
        ) : (
          <>
            <p className="font-semibold text-5xl tabular-nums tracking-tight">{percent(rate)}</p>
            <BarChart
              data={days}
              x="date"
              stacked
              height={200}
              aria-label={`Bounces and complaints per day, ${short.format(new Date(days[0]?.date ?? ''))} to ${short.format(new Date(days[days.length - 1]?.date ?? ''))}`}
              series={[
                { key: 'hard', label: 'Hard bounces', color: 'var(--destructive)' },
                { key: 'soft', label: 'Soft bounces', color: 'var(--chart-3)' },
                { key: 'complaints', label: 'Spam complaints', color: 'var(--chart-2)' },
              ]}
            />
            {inRange && (
              <p className="border-destructive border-l-2 pl-3 text-sm">
                Hard bounces jumped on {broke}: the DKIM record for <code>{domain}</code> stopped
                resolving, so Gmail and Outlook refuse its mail.{' '}
                <a href="#dkim" className="font-medium underline underline-offset-4">
                  Check the DNS record
                </a>
              </p>
            )}
          </>
        )}
      </Panel>

      <div className="grid content-start gap-4">
        <MetricCard
          label="Median time to inbox"
          value={`${median.toFixed(1)} s`}
          delta={-0.08}
          inverse
          comparison="vs the previous period"
          loading={loading}
          sparkline={
            <Sparkline
              data={latency}
              animate={false}
              color="var(--chart-1)"
              format={(n) => `${n.toFixed(1)} s`}
            />
          }
        />
        <MetricCard
          label="Spam complaint rate"
          value={percent(sent ? complaints / sent : 0)}
          comparison="Gmail asks senders to stay under 0.3%"
          loading={loading}
          sparkline={
            <Sparkline
              data={days.map((d) => d.complaints)}
              variant="bar"
              animate={false}
              color="var(--chart-2)"
            />
          }
        />
      </div>

      <Panel
        id="dashboard-issues"
        question="What needs fixing?"
        answer="Sorted by what blocks mail first. Each fix opens the setting it needs."
      >
        <DataTable
          data={issues}
          columns={columns}
          loading={loading}
          pageSize={false}
          defaultSort={[{ id: 'severity', desc: false }]}
          searchPlaceholder="Search issues…"
          filters={[{ column: 'severity', title: 'Severity' }]}
          empty="Nothing to fix. Every domain and webhook checks out."
        />
      </Panel>

      <div className="grid content-start gap-4">
        <Panel
          id="dashboard-limit"
          question="Will we hit the plan limit?"
          answer={
            loading
              ? 'Counting…'
              : out
                ? `At this pace, on ${short.format(out)}: before the reset on ${short.format(reset)}.`
                : `No. At this pace the month ends under the limit; it resets on ${short.format(reset)}.`
          }
        >
          {loading ? (
            <Skeleton className="h-16 w-full" />
          ) : (
            <UsageMeter
              label="Emails this month"
              limit={LIMIT}
              segments={usage}
              format={(n) => new Intl.NumberFormat('en-US', { notation: 'compact' }).format(n)}
            />
          )}
        </Panel>
        <Panel id="dashboard-scheduled" question="Anything going out this week?">
          <EmptyState
            size="sm"
            titleAs="h3"
            illustration="inbox-zero"
            title="No broadcasts scheduled"
            description="Transactional mail keeps sending. Schedule a broadcast to see it here."
            actions={
              <Button variant="outline" size="sm" asChild>
                <a href="#broadcasts">Schedule a broadcast</a>
              </Button>
            }
          />
        </Panel>
      </div>
    </div>
  )
}

const nav: {
  label: string
  items: { label: string; icon: LucideIcon; active?: boolean; badge?: number }[]
}[] = [
  {
    label: 'Send',
    items: [
      { label: 'Overview', icon: LayoutDashboardIcon, active: true },
      { label: 'Messages', icon: MailIcon },
      { label: 'Templates', icon: FileTextIcon },
      { label: 'Broadcasts', icon: MegaphoneIcon },
    ],
  },
  {
    label: 'Configure',
    items: [
      { label: 'Domains', icon: GlobeIcon, badge: 1 },
      { label: 'Webhooks', icon: WebhookIcon, badge: 1 },
      { label: 'Suppressions', icon: ShieldOffIcon },
      { label: 'API keys', icon: KeyRoundIcon },
    ],
  },
]

/**
 * The main screen of a transactional email service, built from the three questions its on-call
 * engineer asks every morning: is mail getting through, what needs fixing, will we hit the plan
 * limit. The first answer gets the most room. Nothing moves on load and nothing scales on hover:
 * it is a tool, it should feel still.
 */
function TemplateDashboard({
  brand = 'Postwise',
  workspace = 'Fernhill',
  domain = 'news.fernhill.co',
  loading = false,
  className,
  ...props
}: TemplateDashboardProps) {
  return (
    <SidebarProvider collapsible="hover">
      <div
        data-slot="block-template-dashboard"
        className={cn('flex w-full bg-background text-foreground', className)}
        {...props}
      >
        <Sidebar label={`${brand} menu`}>
          <SidebarHeader className="h-14">
            <span className="flex items-center gap-2 px-2 font-semibold">
              <span
                aria-hidden
                className="flex size-7 shrink-0 items-center justify-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground text-xs"
              >
                {brand[0]}
              </span>
              <span className="truncate group-data-[state=collapsed]/sidebar:sr-only">{brand}</span>
            </span>
          </SidebarHeader>
          <SidebarContent>
            {nav.map((group) => (
              <SidebarGroup key={group.label}>
                <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
                <SidebarMenu>
                  {group.items.map(({ label, icon: Icon, active, badge }) => (
                    <SidebarMenuItem key={label}>
                      <SidebarLink
                        href={`#${label.toLowerCase().replace(' ', '-')}`}
                        icon={<Icon />}
                        active={active}
                        badge={badge}
                      >
                        {label}
                      </SidebarLink>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroup>
            ))}
          </SidebarContent>
        </Sidebar>
        <SidebarInset className="@container">
          <div className="flex h-12 items-center gap-2 border-b px-4 md:hidden">
            <SidebarTrigger />
            <span className="font-semibold">{brand}</span>
          </div>
          <PageHeader03
            breadcrumbs={[
              { label: workspace, href: '#' },
              { label: 'Sending', href: '#' },
            ]}
            title="Overview"
            status={null}
            description="Delivery across every sending domain. Updated 3 minutes ago."
            kpis={[]}
            actions={[{ label: 'Export CSV', icon: DownloadIcon }]}
            locale="en-US"
          >
            {({ range }) => <Body range={range} domain={domain} loading={loading} />}
          </PageHeader03>
        </SidebarInset>
      </div>
    </SidebarProvider>
  )
}

export { TemplateDashboard }
