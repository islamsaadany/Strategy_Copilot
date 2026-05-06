'use client'

import { useState, useEffect, useRef } from 'react'
import { Button } from '@/components/ui/Button'

interface Comment {
  id: string
  projectId: string
  phase: string
  component: string | null
  commentText: string
  resolved: boolean
  createdAt: string
  user?: {
    id: string
    name: string | null
    email: string
    image: string | null
  }
}

interface FixedChatPanelProps {
  isExpanded: boolean
  onToggle: () => void
  projectId: string
  phase: string
  component?: string
  title?: string
  unresolvedCount?: number
}

export function FixedChatPanel({
  isExpanded,
  onToggle,
  projectId,
  phase,
  component,
  title,
  unresolvedCount = 0,
}: FixedChatPanelProps) {
  const [comments, setComments] = useState<Comment[]>([])
  const [newComment, setNewComment] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  // Fetch comments
  useEffect(() => {
    if (isExpanded) {
      fetchComments()
    }
  }, [isExpanded, projectId, phase, component])

  // Scroll to bottom when new comments added
  useEffect(() => {
    if (messagesEndRef.current && isExpanded) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [comments, isExpanded])

  // Focus input when panel expands
  useEffect(() => {
    if (isExpanded && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 300)
    }
  }, [isExpanded])

  const fetchComments = async () => {
    try {
      setIsLoading(true)
      const params = new URLSearchParams({ projectId, phase })
      if (component) params.append('component', component)

      const response = await fetch(`/api/comments?${params}`)
      const data = await response.json()

      if (data.success) {
        setComments(data.data)
      }
    } catch (error) {
      console.error('Failed to fetch comments:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault()
    if (!newComment.trim() || isSubmitting) return

    try {
      setIsSubmitting(true)
      const response = await fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId,
          phase,
          component: component || null,
          commentText: newComment.trim(),
        }),
      })

      const data = await response.json()

      if (data.success) {
        setNewComment('')
        fetchComments()
      }
    } catch (error) {
      console.error('Failed to submit comment:', error)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleResolve = async (commentId: string, resolved: boolean) => {
    try {
      await fetch('/api/comments', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: commentId, resolved }),
      })
      fetchComments()
    } catch (error) {
      console.error('Failed to update comment:', error)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit()
    }
  }

  const formatTime = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMs / 3600000)
    const diffDays = Math.floor(diffMs / 86400000)

    if (diffMins < 1) return 'Just now'
    if (diffMins < 60) return `${diffMins}m ago`
    if (diffHours < 24) return `${diffHours}h ago`
    if (diffDays < 7) return `${diffDays}d ago`
    return date.toLocaleDateString()
  }

  return (
    <div
      className={`fixed right-0 top-0 h-screen bg-white border-l border-slate-200 shadow-lg flex flex-col transition-all duration-300 z-40 ${
        isExpanded ? 'w-80' : 'w-12'
      }`}
    >
      {/* Collapsed State - Toggle Button */}
      {!isExpanded && (
        <button
          onClick={onToggle}
          className="flex flex-col items-center justify-center py-4 px-2 hover:bg-slate-50 transition-colors h-full"
          title="Open Chat Panel"
        >
          <div className="relative">
            <svg className="w-5 h-5 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
            {unresolvedCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                {unresolvedCount > 9 ? '9+' : unresolvedCount}
              </span>
            )}
          </div>
          <span className="text-[9px] text-slate-400 mt-2 font-medium writing-mode-vertical" style={{ writingMode: 'vertical-rl', textOrientation: 'mixed' }}>
            Chat
          </span>
        </button>
      )}

      {/* Expanded State */}
      {isExpanded && (
        <>
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 bg-slate-50">
            <div className="flex items-center gap-2">
              <svg className="w-5 h-5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
              <span className="font-semibold text-slate-800 text-sm">{title || 'Comments'}</span>
              {unresolvedCount > 0 && (
                <span className="px-1.5 py-0.5 bg-red-100 text-red-600 text-[10px] font-bold rounded-full">
                  {unresolvedCount}
                </span>
              )}
            </div>
            <button
              onClick={onToggle}
              className="p-1.5 rounded-lg hover:bg-slate-200 transition-colors"
              title="Collapse panel"
            >
              <svg className="w-4 h-4 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 5l7 7-7 7M5 5l7 7-7 7" />
              </svg>
            </button>
          </div>

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <svg className="w-6 h-6 text-slate-300 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
              </div>
            ) : comments.length === 0 ? (
              <div className="text-center py-8">
                <svg className="w-12 h-12 text-slate-200 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
                <p className="text-slate-400 text-sm">No comments yet</p>
                <p className="text-slate-300 text-xs mt-1">Start the conversation!</p>
              </div>
            ) : (
              comments.map((comment) => (
                <div
                  key={comment.id}
                  className={`rounded-lg p-3 text-sm ${
                    comment.resolved
                      ? 'bg-slate-50 border border-slate-100'
                      : 'bg-indigo-50 border border-indigo-100'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-6 h-6 rounded-full bg-indigo-100 flex items-center justify-center flex-shrink-0">
                        {comment.user?.image ? (
                          <img src={comment.user.image} alt="" className="w-6 h-6 rounded-full" />
                        ) : (
                          <span className="text-[10px] font-bold text-indigo-600">
                            {comment.user?.name?.[0] || comment.user?.email?.[0] || '?'}
                          </span>
                        )}
                      </div>
                      <span className="text-xs font-medium text-slate-600 truncate">
                        {comment.user?.name || comment.user?.email?.split('@')[0] || 'User'}
                      </span>
                    </div>
                    <span className="text-[10px] text-slate-400 flex-shrink-0">
                      {formatTime(comment.createdAt)}
                    </span>
                  </div>
                  <p className={`mt-2 text-sm ${comment.resolved ? 'text-slate-500 line-through' : 'text-slate-700'}`}>
                    {comment.commentText}
                  </p>
                  <div className="mt-2 flex justify-end">
                    <button
                      onClick={() => handleResolve(comment.id, !comment.resolved)}
                      className={`text-[10px] font-medium px-2 py-1 rounded ${
                        comment.resolved
                          ? 'text-indigo-600 hover:bg-indigo-100'
                          : 'text-emerald-600 hover:bg-emerald-100'
                      }`}
                    >
                      {comment.resolved ? 'Reopen' : 'Resolve'}
                    </button>
                  </div>
                </div>
              ))
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Area */}
          <div className="border-t border-slate-200 p-3">
            <form onSubmit={handleSubmit} className="flex gap-2">
              <textarea
                ref={inputRef}
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Add a comment..."
                rows={1}
                className="flex-1 px-3 py-2 text-sm border border-slate-200 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
              <button
                type="submit"
                disabled={!newComment.trim() || isSubmitting}
                className="px-3 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                </svg>
              </button>
            </form>
          </div>
        </>
      )}
    </div>
  )
}

export default FixedChatPanel
