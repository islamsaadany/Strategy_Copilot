'use client'

import { Sparkles, User, Info, AlertTriangle, CheckCircle2 } from 'lucide-react'
import type { ChatMessage } from '@/lib/chat/types'

interface MessageBubbleProps {
  message: ChatMessage
  /**
   * Optional renderer for `proposal` content. The chat shell injects a
   * phase-specific renderer (Foundation renders 5 elements, Analysis
   * renders SWOT, etc.). When omitted, proposals render as JSON for
   * debugging.
   */
  renderProposal?: (payload: Record<string, unknown>, singlePackage: boolean) => React.ReactNode
  /**
   * Slot for action buttons rendered below the message — e.g., RoadPicker
   * after a road_pick prompt, ApproveGate after a proposal. The chat
   * shell decides what to inject based on message kind and current state.
   */
  actionsSlot?: React.ReactNode
}

/**
 * Renders a single chat message in its appropriate visual treatment.
 *
 * Visual variants by role:
 * - assistant: left-aligned bubble with sparkles avatar, light card style
 * - user: right-aligned, indigo bubble
 * - system: full-width subtle banner (no bubble)
 *
 * Visual variants by kind (when role-appropriate):
 * - proposal: bordered card highlighting that this is a proposed outcome
 * - approval / version_apply: success-toned with check icon
 * - road_pick: shown as a plain user text confirmation ("I'll [road label]")
 * - text: standard
 */
export function MessageBubble({ message, renderProposal, actionsSlot }: MessageBubbleProps) {
  // System messages render as a centered banner, not a chat bubble
  if (message.role === 'system') {
    return <SystemBanner message={message} />
  }

  const isUser = message.role === 'user'
  const isProposal = message.kind === 'proposal'
  const isApproval = message.kind === 'approval' || message.kind === 'version_apply'

  return (
    <div className={`flex gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
      <Avatar role={message.role} />
      <div className={`flex max-w-[85%] flex-col ${isUser ? 'items-end' : 'items-start'}`}>
        <div
          className={[
            'rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm',
            isUser
              ? 'rounded-tr-sm bg-indigo-600 text-white'
              : isProposal
                ? 'rounded-tl-sm border border-blue-200 bg-blue-50 text-gray-900'
                : isApproval
                  ? 'rounded-tl-sm border border-emerald-200 bg-emerald-50 text-gray-900'
                  : 'rounded-tl-sm border border-gray-200 bg-white text-gray-900',
          ].join(' ')}
        >
          <BubbleContent message={message} renderProposal={renderProposal} />
        </div>
        {actionsSlot && <div className="mt-2 w-full">{actionsSlot}</div>}
      </div>
    </div>
  )
}

function Avatar({ role }: { role: 'user' | 'assistant' }) {
  if (role === 'user') {
    return (
      <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-indigo-100 text-indigo-700">
        <User className="h-4 w-4" aria-hidden="true" />
      </div>
    )
  }
  return (
    <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-700">
      <Sparkles className="h-4 w-4" aria-hidden="true" />
    </div>
  )
}

function BubbleContent({
  message,
  renderProposal,
}: {
  message: ChatMessage
  renderProposal?: MessageBubbleProps['renderProposal']
}) {
  const c = message.content

  switch (c.kind) {
    case 'text':
      return <p className="whitespace-pre-wrap">{c.text}</p>

    case 'road_pick': {
      // Lookup the road label (avoids importing ROAD_CATALOG here for SSR
      // safety; we render a generic confirmation since this message kind
      // is rare and informational).
      const labels: Record<string, string> = {
        answer_questions: "Answer questions",
        upload_raw: "Upload my data",
        template: "Download a template",
        import_finished: "Import finished work",
      }
      return <p className="whitespace-pre-wrap">{labels[c.road] ?? c.road}</p>
    }

    case 'proposal': {
      if (!renderProposal) {
        return (
          <pre className="overflow-x-auto whitespace-pre-wrap text-xs">
            {JSON.stringify(c.payload, null, 2)}
          </pre>
        )
      }
      return <div>{renderProposal(c.payload, c.singlePackage)}</div>
    }

    case 'approval':
      return (
        <p className="flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
          <span>Approved as v{c.appliedVersion}.</span>
        </p>
      )

    case 'version_apply':
      return (
        <p className="flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
          <span>Applied v{c.appliedVersion}.</span>
        </p>
      )

    case 'system':
      // Should not reach here — system messages render as banner — but defend.
      return <p>{c.text}</p>

    default:
      return null
  }
}

function SystemBanner({ message }: { message: ChatMessage }) {
  if (message.content.kind !== 'system') return null
  const tone = message.content.tone ?? 'info'

  const toneStyles = {
    info: 'border-gray-200 bg-gray-50 text-gray-700',
    success: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    warning: 'border-amber-200 bg-amber-50 text-amber-800',
  } as const

  const Icon = tone === 'warning' ? AlertTriangle : tone === 'success' ? CheckCircle2 : Info

  return (
    <div
      className={`flex items-center justify-center gap-2 rounded-md border px-3 py-2 text-xs ${toneStyles[tone]}`}
    >
      <Icon className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
      <span>{message.content.text}</span>
    </div>
  )
}
