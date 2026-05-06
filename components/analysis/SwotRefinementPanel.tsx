'use client'

import { useState, useRef, useEffect } from 'react'

interface RefinementMessage {
  role: 'user' | 'ai'
  content: string
  refinedTitle?: string
  refinedDescription?: string
}

interface SwotRefinementPanelProps {
  isOpen: boolean
  onClose: () => void
  category: 'strengths' | 'weaknesses' | 'opportunities' | 'threats'
  itemTitle: string
  itemDescription: string
  onApplyRefinement: (newTitle: string, newDescription: string) => void
  projectId: string
}

const CATEGORY_LABELS: Record<string, string> = {
  strengths: 'Strength',
  weaknesses: 'Weakness',
  opportunities: 'Opportunity',
  threats: 'Threat',
}

const CATEGORY_COLORS: Record<string, { bg: string; text: string; border: string; accent: string }> = {
  strengths: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', accent: 'bg-emerald-600' },
  weaknesses: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200', accent: 'bg-amber-600' },
  opportunities: { bg: 'bg-indigo-50', text: 'text-indigo-700', border: 'border-indigo-200', accent: 'bg-indigo-600' },
  threats: { bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200', accent: 'bg-rose-600' },
}

const QUICK_REFINEMENTS = [
  { label: 'Make concise', prompt: 'Make this more concise while keeping the key insight' },
  { label: 'More specific', prompt: 'Add more specific details, metrics, or examples' },
  { label: 'More strategic', prompt: 'Make this more strategic and actionable' },
  { label: 'Simplify', prompt: 'Simplify the language to be clearer' },
]

export function SwotRefinementPanel({
  isOpen,
  onClose,
  category,
  itemTitle,
  itemDescription,
  onApplyRefinement,
  projectId,
}: SwotRefinementPanelProps) {
  const [messages, setMessages] = useState<RefinementMessage[]>([])
  const [input, setInput] = useState('')
  const [isRefining, setIsRefining] = useState(false)
  const [latestRefinement, setLatestRefinement] = useState<{ title: string; description: string } | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  const colors = CATEGORY_COLORS[category]
  const categoryLabel = CATEGORY_LABELS[category]

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 100)
    }
  }, [isOpen])

  useEffect(() => {
    if (!isOpen) {
      setMessages([])
      setInput('')
      setLatestRefinement(null)
    }
  }, [isOpen, itemTitle])

  const handleRefine = async (refinementRequest: string) => {
    if (!refinementRequest.trim() || isRefining) return

    const userMessage: RefinementMessage = {
      role: 'user',
      content: refinementRequest,
    }
    setMessages(prev => [...prev, userMessage])
    setInput('')
    if (inputRef.current) {
      inputRef.current.style.height = ''
    }
    setIsRefining(true)

    try {
      const response = await fetch('/api/swot/refine-item', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId,
          category,
          itemTitle,
          itemDescription,
          refinementRequest,
          chatHistory: messages.slice(-4),
        }),
      })

      if (!response.ok) {
        throw new Error('Refinement failed')
      }

      const data = await response.json()
      const refinedTitle = data.refinedTitle
      const refinedDescription = data.refinedDescription

      const aiMessage: RefinementMessage = {
        role: 'ai',
        content: 'Here\'s a refined version:',
        refinedTitle,
        refinedDescription,
      }
      setMessages(prev => [...prev, aiMessage])
      setLatestRefinement({ title: refinedTitle, description: refinedDescription })
    } catch (err) {
      const aiMessage: RefinementMessage = {
        role: 'ai',
        content: 'Sorry, refinement failed. Please try again.',
      }
      setMessages(prev => [...prev, aiMessage])
    } finally {
      setIsRefining(false)
    }
  }

  const handleApply = () => {
    if (latestRefinement) {
      onApplyRefinement(latestRefinement.title, latestRefinement.description)
      onClose()
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-y-0 right-0 w-full max-w-md bg-white shadow-2xl border-l border-slate-200 z-[10000] flex flex-col">
      {/* Header */}
      <div className={`px-5 py-4 border-b ${colors.border} ${colors.bg}`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`w-8 h-8 ${colors.accent} rounded-lg flex items-center justify-center`}>
              <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
              </svg>
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-sm">AI Refine {categoryLabel}</h3>
              <p className="text-xs text-slate-500 truncate max-w-[200px]">{itemTitle}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-white/60 rounded-lg transition-colors"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      {/* Current content preview */}
      <div className="px-5 py-3 border-b border-slate-100 bg-slate-50">
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Current</p>
        <p className="text-sm font-semibold text-slate-800">{itemTitle}</p>
        <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{itemDescription}</p>
      </div>

      {/* Quick refinements */}
      {messages.length === 0 && (
        <div className="px-5 py-3 border-b border-slate-100">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Quick Refinements</p>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_REFINEMENTS.map(qr => (
              <button
                key={qr.label}
                onClick={() => handleRefine(qr.prompt)}
                disabled={isRefining}
                className="px-3 py-1.5 text-xs font-medium text-purple-700 bg-purple-50 hover:bg-purple-100 rounded-lg transition-colors disabled:opacity-50"
              >
                {qr.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
        {messages.map((msg, idx) => (
          <div key={idx}>
            {msg.role === 'user' && (
              <div className="flex justify-end">
                <div className="max-w-[85%] rounded-2xl px-4 py-2.5 bg-indigo-600 text-white rounded-br-md">
                  <p className="text-sm">{msg.content}</p>
                </div>
              </div>
            )}
            {msg.role === 'ai' && (
              <div className="flex justify-start">
                <div className="max-w-[90%] space-y-2">
                  <div className="rounded-2xl px-4 py-2.5 bg-slate-100 text-slate-800 rounded-bl-md">
                    <p className="text-xs font-medium text-purple-600 mb-1">AI Copilot</p>
                    <p className="text-sm">{msg.content}</p>
                  </div>
                  {msg.refinedTitle && (
                    <div className={`${colors.bg} ${colors.border} border rounded-xl p-3`}>
                      <p className={`text-sm font-semibold ${colors.text}`}>{msg.refinedTitle}</p>
                      {msg.refinedDescription && (
                        <p className="text-xs text-slate-600 mt-1">{msg.refinedDescription}</p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        ))}

        {isRefining && (
          <div className="flex justify-start">
            <div className="rounded-2xl px-4 py-2.5 bg-slate-100 rounded-bl-md">
              <p className="text-xs font-medium text-purple-600 mb-1">AI Copilot</p>
              <div className="flex items-center gap-1">
                <span className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Action buttons when refinement is available */}
      {latestRefinement && (
        <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex gap-2">
          <button
            onClick={handleApply}
            className="flex-1 py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-xl hover:bg-indigo-700 transition-colors"
          >
            Apply Refinement
          </button>
          <button
            onClick={() => setLatestRefinement(null)}
            className="px-4 py-2.5 text-sm font-medium text-slate-600 bg-white border border-slate-200 rounded-xl hover:bg-slate-100 transition-colors"
          >
            Try Again
          </button>
          <button
            onClick={onClose}
            className="px-4 py-2.5 text-sm font-medium text-slate-400 hover:text-slate-600 transition-colors"
          >
            Keep Original
          </button>
        </div>
      )}

      {/* Input */}
      <div className="px-5 py-3 border-t border-slate-200">
        <div className="flex gap-2">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => {
              setInput(e.target.value)
              e.target.style.height = 'auto'
              e.target.style.height = Math.min(e.target.scrollHeight, 160) + 'px'
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                handleRefine(input)
              }
            }}
            placeholder="Describe how you'd like to refine this item..."
            className="flex-1 min-h-[56px] max-h-[160px] resize-none px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm"
            rows={2}
          />
          <button
            onClick={() => handleRefine(input)}
            disabled={!input.trim() || isRefining}
            className="self-end p-2.5 bg-purple-600 text-white rounded-xl hover:bg-purple-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  )
}
