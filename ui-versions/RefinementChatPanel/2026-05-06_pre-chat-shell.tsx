'use client'

import { useState, useRef, useEffect } from 'react'

interface RefinementMessage {
  role: 'user' | 'ai'
  content: string
  refinedContent?: string
}

interface RefinementChatPanelProps {
  isOpen: boolean
  onClose: () => void
  componentName: string
  componentId: string
  currentContent: string
  onApplyRefinement: (newContent: string) => void
  projectId: string
}

const QUICK_REFINEMENTS = [
  { label: 'Make concise', prompt: 'Make this more concise while keeping the key message' },
  { label: 'More professional', prompt: 'Make this more professional and polished' },
  { label: 'Add specifics', prompt: 'Add more specific details and examples' },
  { label: 'Simplify', prompt: 'Simplify the language to be more accessible' },
]

export default function RefinementChatPanel({
  isOpen,
  onClose,
  componentName,
  componentId,
  currentContent,
  onApplyRefinement,
  projectId,
}: RefinementChatPanelProps) {
  const [messages, setMessages] = useState<RefinementMessage[]>([])
  const [input, setInput] = useState('')
  const [isRefining, setIsRefining] = useState(false)
  const [latestRefinement, setLatestRefinement] = useState<string | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  // Scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Focus input when panel opens
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 100)
    }
  }, [isOpen])

  // Reset state when panel closes or component changes
  useEffect(() => {
    if (!isOpen) {
      setMessages([])
      setInput('')
      setLatestRefinement(null)
    }
  }, [isOpen, componentId])

  const handleRefine = async (refinementRequest: string) => {
    if (!refinementRequest.trim() || isRefining) return

    const userMessage: RefinementMessage = {
      role: 'user',
      content: refinementRequest,
    }
    setMessages(prev => [...prev, userMessage])
    setInput('')
    // Reset textarea height back to default
    if (inputRef.current) {
      inputRef.current.style.height = ''
    }
    setIsRefining(true)

    try {
      const response = await fetch('/api/foundation/refine-component', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId,
          component: componentId,
          currentContent,
          refinementRequest,
          chatHistory: messages.slice(-4), // Keep last 4 messages for context
        }),
      })

      if (!response.ok) {
        throw new Error('Refinement failed')
      }

      const data = await response.json()
      const refinedContent = data.refinedContent

      const aiMessage: RefinementMessage = {
        role: 'ai',
        content: `Here's a refined version:`,
        refinedContent,
      }
      setMessages(prev => [...prev, aiMessage])
      setLatestRefinement(refinedContent)
    } catch (error) {
      const errorMessage: RefinementMessage = {
        role: 'ai',
        content: 'Sorry, refinement failed. Please try again.',
      }
      setMessages(prev => [...prev, errorMessage])
    } finally {
      setIsRefining(false)
    }
  }

  const handleApply = () => {
    if (latestRefinement) {
      onApplyRefinement(latestRefinement)
      onClose()
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleRefine(input)
    }
  }

  if (!isOpen) return null

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/20 z-40 transition-opacity"
        onClick={onClose}
      />

      {/* Slideout Panel */}
      <div className="fixed inset-y-0 right-0 w-full max-w-md bg-white shadow-2xl z-50 flex flex-col animate-in slide-in-from-right duration-300">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-gradient-to-r from-purple-50 to-indigo-50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white rounded-xl shadow-sm flex items-center justify-center">
              <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <div>
              <h3 className="font-bold text-slate-800">Refine: {componentName}</h3>
              <p className="text-xs text-slate-500">AI-powered content refinement</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Current Content Preview */}
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Current content</p>
          <div className="bg-white rounded-lg border border-slate-200 p-3 max-h-32 overflow-y-auto">
            <p className="text-sm text-slate-700 whitespace-pre-wrap">{currentContent || '(No content yet)'}</p>
          </div>
        </div>

        {/* Quick Refinements */}
        <div className="px-6 py-4 border-b border-slate-200">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Quick refinements</p>
          <div className="flex flex-wrap gap-2">
            {QUICK_REFINEMENTS.map((item) => (
              <button
                key={item.label}
                onClick={() => handleRefine(item.prompt)}
                disabled={isRefining}
                className="px-3 py-1.5 text-xs font-medium bg-purple-50 text-purple-700 rounded-lg hover:bg-purple-100 transition-colors disabled:opacity-50"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Chat Messages */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          {messages.length === 0 && (
            <div className="text-center py-8">
              <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
              </div>
              <p className="text-slate-500 text-sm">Use quick refinements above or type your own request below</p>
            </div>
          )}

          {messages.map((message, index) => (
            <div
              key={index}
              className={`${message.role === 'user' ? 'ml-8' : 'mr-8'}`}
            >
              <div
                className={`rounded-xl p-3 ${
                  message.role === 'user'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-800'
                }`}
              >
                <p className="text-sm">{message.content}</p>
                {message.refinedContent && (
                  <div className="mt-3 p-3 bg-white rounded-lg border border-slate-200">
                    <p className="text-sm text-slate-700 whitespace-pre-wrap">{message.refinedContent}</p>
                  </div>
                )}
              </div>
            </div>
          ))}

          {isRefining && (
            <div className="mr-8">
              <div className="bg-slate-100 rounded-xl p-3">
                <div className="flex items-center gap-2">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-purple-600"></div>
                  <span className="text-sm text-slate-600">Refining...</span>
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Action Buttons (when refinement available) */}
        {latestRefinement && (
          <div className="px-6 py-3 border-t border-slate-200 bg-purple-50">
            <div className="flex items-center gap-2">
              <button
                onClick={handleApply}
                className="flex-1 px-4 py-2 bg-purple-600 text-white font-semibold rounded-lg hover:bg-purple-700 transition-colors"
              >
                Apply Refinement
              </button>
              <button
                onClick={() => handleRefine('Try a different approach')}
                disabled={isRefining}
                className="px-4 py-2 bg-white border border-slate-200 text-slate-700 font-medium rounded-lg hover:bg-slate-50 transition-colors disabled:opacity-50"
              >
                Try Again
              </button>
              <button
                onClick={onClose}
                className="px-4 py-2 text-slate-500 font-medium rounded-lg hover:bg-white transition-colors"
              >
                Keep Original
              </button>
            </div>
          </div>
        )}

        {/* Input */}
        <div className="px-6 py-4 border-t border-slate-200 bg-white">
          <div className="flex items-end gap-2">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => {
                setInput(e.target.value)
                e.target.style.height = 'auto'
                e.target.style.height = Math.min(e.target.scrollHeight, 160) + 'px'
              }}
              onKeyDown={handleKeyDown}
              placeholder="Type a refinement request..."
              className="flex-1 px-4 py-3 bg-slate-100 rounded-xl border-none outline-none resize-none text-sm placeholder:text-slate-400 focus:ring-2 focus:ring-purple-500"
              rows={2}
              style={{ minHeight: '56px', maxHeight: '160px' }}
            />
            <button
              onClick={() => handleRefine(input)}
              disabled={!input.trim() || isRefining}
              className="p-3 bg-purple-600 text-white rounded-xl hover:bg-purple-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
            </button>
          </div>
          <p className="text-[10px] text-slate-400 mt-2">Press Enter to send, Shift+Enter for new line</p>
        </div>
      </div>
    </>
  )
}
