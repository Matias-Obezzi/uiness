'use client'

import { MessageSquareIcon, PackageIcon, PlusIcon, ShoppingBagIcon } from 'lucide-react'
import * as React from 'react'
import { type AgentStep, AgentSteps } from '@/components/ui/agent-steps'
import { Attachments } from '@/components/ui/attachments'
import { ChatBubble, ChatMessageGroup, ChatMessages } from '@/components/ui/chat-thread'
import { type CitationSource, Citations } from '@/components/ui/citations'
import { ContextMeter } from '@/components/ui/context-meter'
import { EmptyState } from '@/components/ui/empty-state'
import type { Model } from '@/components/ui/model-selector'
import { PromptInput } from '@/components/ui/prompt-input'
import { Reasoning } from '@/components/ui/reasoning'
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
import { StreamingMarkdown } from '@/components/ui/streaming-markdown'
import { ThinkingLoader } from '@/components/ui/thinking-loader'
import { ToolApproval, type ToolCall } from '@/components/ui/tool-approval'
import { ToolCallCard } from '@/components/ui/tool-call-card'
import { cn } from '@/lib/utils'

export interface TemplateAgentProps extends React.ComponentProps<'div'> {
  /** The assistant's name, in the sidebar, on its replies and in the prompt. */
  brand?: string
  /** Offered on a new chat. Three specific asks work better than a generic "Ask me anything". */
  examples?: string[]
}

const models: Model[] = [
  { id: 'quick', name: 'Quick', description: 'Lookups and short answers' },
  {
    id: 'thorough',
    name: 'Thorough',
    description: 'Multi-step work across your tools',
    efforts: ['Low', 'Medium', 'High'],
  },
]

const history = [
  {
    label: 'Today',
    chats: [{ id: 'refunds', title: 'Refunds waiting on the warehouse' }],
  },
  {
    label: 'Previous 7 days',
    chats: [
      { id: 'shipping', title: 'Why shipping costs rose in November' },
      { id: 'policy', title: 'Draft the holiday returns policy' },
      { id: 'restock', title: 'Restock list for January' },
      { id: 'repeat', title: 'Customers who ordered twice this month' },
    ],
  },
]

const defaultExamples = [
  'Which orders shipped late this week, and who has not been told yet?',
  'Compare December returns by product and flag anything above 8%.',
  'Draft replies to the open tickets about the Linen Apron restock.',
]

const reasoning = `The CSV lists 14 parcels the warehouse received back. Two have no order number, so I will match those by email.

Then I need to know which ones are still unpaid in Shopify, and whether anyone was promised a refund by email. Refunds move money, so I will ask before issuing them.`

const answer = `**4 orders are back at the warehouse and still waiting on a refund**, €412.40 in total. The other 10 were refunded already or are exchanges.

| Order | Customer | Item | Amount |
| --- | --- | --- | --- |
| #4821 | Lotte Jansen | Linen Apron, sand | €86.00 |
| #4833 | Omar Haddad | Stoneware set of 4 | €142.50 |
| #4840 | Ines Moreau | Oak serving board | €64.90 |
| #4852 | Tomás Silva | Linen Apron ×2 | €119.00 |`

const sources: CitationSource[] = [
  {
    id: 'csv',
    title: 'returns-december.csv, rows 3 to 16',
    url: '#source-returns-csv',
    snippet: '14 parcels received, 2 without an order number.',
  },
  {
    id: 'shopify',
    title: 'Shopify: orders with status Returned',
    url: '#source-shopify',
    snippet: '4 returned orders show refund status: none.',
  },
  {
    id: 'inbox',
    title: 'Support inbox: thread with Omar Haddad',
    url: '#source-inbox',
    snippet: 'We will refund you as soon as the set is back with us.',
  },
]

const initialSteps: AgentStep[] = [
  {
    id: 'read',
    label: 'Read returns-december.csv',
    status: 'done',
    detail: '14 returns, 2 matched by email',
  },
  {
    id: 'match',
    label: 'Match them to Shopify orders',
    status: 'done',
    detail: '4 still unrefunded',
  },
  {
    id: 'inbox',
    label: 'Check the support inbox for promises',
    status: 'done',
    detail: '2 customers were promised a refund',
  },
  {
    id: 'refund',
    label: 'Refund the 4 orders',
    status: 'running',
    detail: 'Waiting for your approval',
  },
  { id: 'reply', label: 'Tell each customer', status: 'pending' },
]

const refund: ToolCall = {
  id: 'refund',
  name: 'shopify.refund_orders',
  destructive: true,
  status: 'pending',
  args: { orders: ['#4821', '#4833', '#4840', '#4852'], total: '€412.40', notify: true },
}

/** The run started 48 seconds before the page opened, so the timer reads like a live one. */
const RUN_SECONDS = 48

/** A person's message: their words and the files they sent. */
function Asked({ text, files }: { text: string; files?: { name: string; size: number }[] }) {
  return (
    <ChatMessageGroup self>
      {files && (
        <Attachments
          items={files.map((f) => ({ id: f.name, name: f.name, size: f.size, type: 'text/csv' }))}
        />
      )}
      <ChatBubble self>
        <span className="sr-only">You: </span>
        {text}
      </ChatBubble>
    </ChatMessageGroup>
  )
}

/**
 * The main screen of an assistant for a small online shop's operations. The current chat shows
 * the agent's work instead of a spinner: its reasoning, the plan as steps, the tools it ran, the
 * answer with its sources, and the refund it needs a person to approve. New chat opens on three
 * specific asks. Calm by design: no orb, no sparkles, the theme's own accent.
 */
function TemplateAgent({
  brand = 'Harbor',
  examples = defaultExamples,
  className,
  ...props
}: TemplateAgentProps) {
  const [chat, setChat] = React.useState<string | null>('refunds')
  const [asked, setAsked] = React.useState<string[]>([])
  const [decision, setDecision] = React.useState<'approved' | 'denied' | null>(null)
  const [startedAt] = React.useState(() => Date.now() - RUN_SECONDS * 1000)
  const [endedAt, setEndedAt] = React.useState<number>()

  const current = chat === 'refunds'
  const title = history.flatMap((g) => g.chats).find((c) => c.id === chat)?.title ?? 'New chat'
  const steps = initialSteps.map((step): AgentStep => {
    if (step.id === 'refund' && decision === 'approved')
      return { ...step, status: 'done', detail: '€412.40 back to 4 customers' }
    if (step.id === 'refund' && decision === 'denied')
      return { ...step, status: 'error', detail: 'You declined: nothing was refunded' }
    if (step.id === 'reply' && decision === 'approved')
      return { ...step, status: 'done', detail: 'Shopify sent each a receipt' }
    return step
  })
  const decide = (next: 'approved' | 'denied') => {
    setDecision(next)
    setEndedAt(Date.now())
  }
  const open = (id: string | null) => {
    setChat(id)
    setAsked([])
  }

  return (
    <SidebarProvider collapsible="click" breakpoint="lg" cookieName={false}>
      <div
        data-slot="block-template-agent"
        className={cn('flex h-dvh min-h-[36rem] w-full bg-background text-foreground', className)}
        {...props}
      >
        <Sidebar label="Chats" className="h-full">
          <SidebarHeader className="flex-col items-stretch gap-2">
            <span className="flex h-10 items-center gap-2 px-2 font-semibold">
              <span
                aria-hidden
                className="flex size-7 shrink-0 items-center justify-center rounded-full bg-sidebar-primary text-sidebar-primary-foreground text-xs"
              >
                {brand[0]}
              </span>
              <span className="truncate group-data-[state=collapsed]/sidebar:sr-only">{brand}</span>
            </span>
            {/* A link, not a button: links close the phone drawer, so the new chat shows. */}
            <SidebarLink
              href="#new-chat"
              icon={<PlusIcon />}
              active={chat === null}
              onClick={(e) => {
                e.preventDefault()
                open(null)
              }}
            >
              New chat
            </SidebarLink>
          </SidebarHeader>
          <SidebarContent>
            {history.map((group) => (
              <SidebarGroup key={group.label}>
                <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
                <SidebarMenu>
                  {group.chats.map((c) => (
                    <SidebarMenuItem key={c.id}>
                      <SidebarLink
                        href={`#${c.id}`}
                        icon={<MessageSquareIcon />}
                        active={chat === c.id}
                        onClick={(e) => {
                          e.preventDefault()
                          open(c.id)
                        }}
                      >
                        {c.title}
                      </SidebarLink>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroup>
            ))}
          </SidebarContent>
        </Sidebar>

        <SidebarInset className="flex min-h-0 flex-col">
          <header className="flex h-14 shrink-0 items-center gap-2 border-b px-3">
            <SidebarTrigger />
            <h1 className="min-w-0 flex-1 truncate font-medium text-sm">{title}</h1>
            {current && (
              <ContextMeter
                limit={200_000}
                sources={[
                  { label: 'Instructions', tokens: 3_200 },
                  { label: 'returns-december.csv', tokens: 18_400 },
                  { label: 'Orders and emails read', tokens: 41_700 },
                  { label: 'Conversation', tokens: 9_100 },
                ]}
              />
            )}
          </header>

          {!current && asked.length === 0 ? (
            <div className="flex min-h-0 flex-1 items-center justify-center overflow-y-auto p-4">
              <EmptyState
                titleAs="h2"
                icon={<PackageIcon />}
                title={`What should ${brand} look into?`}
                description="It reads your Shopify orders, the support inbox and the warehouse sheet, and asks before it changes anything."
                actions={
                  <ul className="grid w-full max-w-md gap-2">
                    {examples.map((ask) => (
                      <li key={ask}>
                        <button
                          type="button"
                          onClick={() => setAsked([ask])}
                          className="w-full rounded-xl border bg-card px-4 py-3 text-left text-sm outline-none transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50"
                        >
                          {ask}
                        </button>
                      </li>
                    ))}
                  </ul>
                }
              />
            </div>
          ) : (
            <ChatMessages
              aria-label={`Conversation with ${brand}`}
              scrollKey={asked.length}
              className="overflow-hidden [&_[role=log]]:mx-auto [&_[role=log]]:w-full [&_[role=log]]:max-w-3xl"
              status={
                asked.length > 0 && (
                  <div className="mx-auto w-full max-w-3xl">
                    <ThinkingLoader
                      phrases={['Reading the orders…', 'Checking the inbox…', 'Writing it up…']}
                      elapsed
                    />
                  </div>
                )
              }
            >
              {current && (
                <>
                  <Asked
                    text="Which December returns are still waiting on a refund? Refund the ones the warehouse has confirmed."
                    files={[{ name: 'returns-december.csv', size: 18_240 }]}
                  />
                  <article aria-label={`${brand}'s reply`} className="flex min-w-0 flex-col gap-3">
                    <h2 className="font-medium text-xs">
                      {brand} <span className="font-normal text-muted-foreground">· Thorough</span>
                    </h2>
                    <Reasoning duration={9}>
                      <StreamingMarkdown>{reasoning}</StreamingMarkdown>
                    </Reasoning>
                    <AgentSteps steps={steps} startedAt={startedAt} endedAt={endedAt} />
                    <div className="grid gap-2">
                      <h3 className="text-muted-foreground text-xs">Tools it ran</h3>
                      <ToolCallCard
                        name="shopify.search_orders"
                        icon={<ShoppingBagIcon />}
                        status="done"
                        duration={840}
                        args={{ status: 'returned', created_after: '2026-12-01' }}
                        summary="Returned orders since 1 December"
                        result={{
                          count: 14,
                          unrefunded: ['#4821', '#4833', '#4840', '#4852'],
                        }}
                      />
                      <ToolCallCard
                        name="inbox.search"
                        icon={<MessageSquareIcon />}
                        status="done"
                        duration={1210}
                        args={{ query: 'refund', from: ['#4821', '#4833', '#4840', '#4852'] }}
                        summary="Emails about these 4 orders"
                        result="2 threads promise a refund: Omar Haddad (#4833), Tomás Silva (#4852)."
                      />
                    </div>
                    <StreamingMarkdown>{answer}</StreamingMarkdown>
                    <Citations
                      sources={sources}
                      segments={[
                        {
                          text: 'The warehouse logged all four parcels as received in good condition.',
                          sources: ['csv'],
                        },
                        {
                          text: 'Shopify still shows no refund on any of them,',
                          sources: ['shopify'],
                        },
                        {
                          text: 'and Omar Haddad was promised his by email on 19 December.',
                          sources: ['inbox'],
                        },
                      ]}
                    />
                    <ToolApproval
                      calls={[
                        decision === 'approved'
                          ? {
                              ...refund,
                              status: 'done',
                              output: 'Refunded 4 orders, €412.40. Each customer got a receipt.',
                            }
                          : decision === 'denied'
                            ? { ...refund, status: 'denied' }
                            : refund,
                      ]}
                      onApprove={() => decide('approved')}
                      onDeny={() => decide('denied')}
                    />
                  </article>
                </>
              )}
              {asked.map((text, i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: the same ask can be sent twice
                <Asked key={i} text={text} />
              ))}
            </ChatMessages>
          )}

          <div className="mx-auto w-full max-w-3xl shrink-0 px-3 pb-3">
            <PromptInput
              models={models}
              defaultModel={{ model: 'thorough', effort: 'Medium' }}
              accept=".csv,.pdf,image/*"
              tools={[
                { id: 'shopify', label: 'Shopify orders', icon: <ShoppingBagIcon /> },
                { id: 'inbox', label: 'Support inbox', icon: <MessageSquareIcon /> },
              ]}
              labels={{ placeholder: `Ask ${brand} about orders, returns or customers…` }}
              onSubmit={({ text }) => {
                if (text) setAsked((list) => [...list, text])
              }}
            />
          </div>
        </SidebarInset>
      </div>
    </SidebarProvider>
  )
}

export { TemplateAgent }
