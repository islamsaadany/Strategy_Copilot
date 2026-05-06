'use client'

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Send } from 'lucide-react'
import type { ChatMessage } from '@/lib/chat/types'
import { MessageBubble } from './MessageBubble'

interface ChatShellProps {
  messages: ChatMessage[]
  /** Render a phase-specific proposal payload inside proposal bubbles. */
  renderProposal?: (payload: Record<string, unknown>, singlePackage: boolean) => ReactNode
  /**
   * Render the appropriate action UI below the LATEST assistant message
   * (e.g., RoadPicker after road_pick prompts, ApproveGate after a proposal,
   * file dropzone for upload roads, etc.).
   *
   * The chat shell is intentionally dumb here — the parent (FoundationChat)
   * decides what action surface is appropriate based on the current state
   * machine.
   */
  renderLatestActions?: (latestAssistantMessage: ChatMessage | null) => ReactNode
  /** Called when the user submits a free-text message via the input box. */
  onSendText?: (text: string) => void | Promise<void>
  /** Disable the text input (e.g., during awaiting-approval states). */
  inputDisabled?: boolean
  inputPlaceholder?: string
  /** Show a skeleton/spinner while messages are being loaded for the first time. */
  loading?: boolean
  /** Optional banner shown above the message stream (errors, info). */
  banner?: ReactNode
  /** Optional className for the outermost container. */
  className?: string
}

/**
 * The unified chat shell.
 *
 * Phase-agnostic. Renders the message stream, mounts a phase-specific action
 * surface beneath the latest assistant message, and provides a text input
 * for refinement turns.
 *
 * State machine ownership: this component owns NO chat state. The parent
 * (FoundationChat / AnalysisChat / ...) owns the message list and decides
 * what action surface to render based on the latest message + current
 * road. Keeping this dumb makes it cleanly reusable across phases.
 */
export function ChatShell({
  messages,
  renderProposal,
  renderLatestActions,
  onSendText,
  inputDisabled = false,
  inputPlaceholder = 'Type a message…',
  loading = false,
  banner,
  className = '',
}: ChatShellProps) {
  const [draft, setDraft] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    const el = scrollRef.current
    if (!el) return
    el.scrollTop = el.scrollHeight
  }, [messages.length])

  const latestAssistant = [...messages].reverse().find((m) => m.role === 'assistant') ?? null

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const text = draft.trim()
    if (!text || !onSendText) return
    setSubmitting(true)
    try {
      await onSendText(text)
      setDraft('')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className={`flex h-full flex-col bg-gray-50 ${className}`}>
      {banner}

      {/* Message stream */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto px-4 py-6 sm:px-6"
        data-testid="chat-message-stream"
      >
        {loading && messages.length === 0 ? (
          <ChatSkeleton />
        ) : messages.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="mx-auto flex max-w-3xl flex-col gap-4">
            {messages.map((m, idx) => {
              const isLatestAssistant = m.id === latestAssistant?.id
              const actions = isLatestAssistant && renderLatestActions
                ? renderLatestActions(m)
                : null
              return (
                <MessageBubble
                  key={m.id ?? `msg-${idx}`}
                  message={m}
                  renderProposal={renderProposal}
                  actionsSlot={actions}
                />
              )
            })}
          </div>
        )}
      </div>

      {/* Text input */}
      {onSendText && (
        <form
          onSubmit={handleSubmit}
          className="flex-shrink-0 border-t border-gray-200 bg-white px-4 py-3 sm:px-6"
        >
          <div className="mx-auto flex max-w-3xl gap-2">
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={inputPlaceholder}
              disabled={inputDisabled || submitting}
              className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:cursor-not-allowed disabled:bg-gray-100 disabled:opacity-60"
              aria-label="Message"
            />
            <button
              type="submit"
              disabled={inputDisabled || submitting || !draft.trim()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              aria-label="Send message"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Send</span>
            </button>
          </div>
        </form>
      )}
    </div>
  )
}

function ChatSkeleton() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4">
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex gap-3">
          <div className="h-8 w-8 flex-shrink-0 animate-pulse rounded-full bg-gray-200" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-3/4 animate-pulse rounded bg-gray-200" />
            <div className="h-4 w-1/2 animate-pulse rounded bg-gray-200" />
          </div>
        </div>
      ))}
    </div>
  )
}

function EmptyState() {
  return (
    <div className="flex h-full items-center justify-center">
      <p className="text-sm text-gray-500">No messages yet.</p>
    </div>
  )
}
