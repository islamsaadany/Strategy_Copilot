'use client'

import { useState, useEffect, useRef } from 'react'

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

interface EmbeddedChatPanelProps {
  projectId: string
  phase: string
  component?: string
  title?: string
  onCommentCountChange?: (count: number) => void
}

export function EmbeddedChatPanel({
  projectId,
  phase,
  component,
  title = 'Comments',
  onCommentCountChange,
}: EmbeddedChatPanelProps) {
  const [comments, setComments] = useState<Comment[]>([])
  const [newComment, setNewComment] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [filter, setFilter] = useState<'all' | 'open' | 'resolved'>('all')
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  // Fetch comments
  useEffect(() => {
    fetchComments()
  }, [projectId, phase, component])

  // Scroll to bottom when new comments added
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [comments])

  // Update parent with unresolved count
  useEffect(() => {
    const unresolvedCount = comments.filter(c => !c.resolved).length
    onCommentCountChange?.(unresolvedCount)
  }, [comments, onCommentCountChange])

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

  const filteredComments = comments.filter(c => {
    if (filter === 'open') return !c.resolved
    if (filter === 'resolved') return c.resolved
    return true
  })

  const unresolvedCount = comments.filter(c => !c.resolved).length

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-xs font-black text-indigo-500 uppercase tracking-[0.2em] flex items-center gap-2">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
            {title}
            {unresolvedCount > 0 && (
              <span className="px-1.5 py-0.5 bg-red-100 text-red-600 text-[10px] font-bold rounded-full">
                {unresolvedCount}
              </span>
            )}
          </h3>
        </div>

        {/* Filter Tabs */}
        {comments.length > 0 && (
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200">
            <button
              onClick={() => setFilter('all')}
              className={`px-3 py-1 text-[10px] rounded-md font-bold transition-all ${
                filter === 'all'
                  ? 'bg-white text-slate-700 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              All ({comments.length})
            </button>
            <button
              onClick={() => setFilter('open')}
              className={`px-3 py-1 text-[10px] rounded-md font-bold transition-all ${
                filter === 'open'
                  ? 'bg-white text-slate-700 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              Open ({unresolvedCount})
            </button>
            <button
              onClick={() => setFilter('resolved')}
              className={`px-3 py-1 text-[10px] rounded-md font-bold transition-all ${
                filter === 'resolved'
                  ? 'bg-white text-slate-700 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              Resolved ({comments.length - unresolvedCount})
            </button>
          </div>
        )}
      </div>

      {/* Chat Container */}
      <div className="bg-white rounded-[2rem] border border-slate-200 shadow-sm min-h-[600px] flex flex-col overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-indigo-400 to-purple-500" />

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4 max-h-[450px]">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <svg className="w-8 h-8 text-slate-300 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            </div>
          ) : filteredComments.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center mb-4">
                <svg className="w-8 h-8 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
              </div>
              <p className="text-sm font-bold text-slate-300 uppercase tracking-tight mb-1">
                {filter === 'all' ? 'No comments yet' : `No ${filter} comments`}
              </p>
              <p className="text-xs text-slate-300">
                {filter === 'all' ? 'Start a conversation below' : 'Try a different filter'}
              </p>
            </div>
          ) : (
            filteredComments.map((comment) => (
              <div
                key={comment.id}
                className={`rounded-xl p-4 transition-all ${
                  comment.resolved
                    ? 'bg-slate-50 border border-slate-100'
                    : 'bg-indigo-50 border border-indigo-100'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                      comment.resolved ? 'bg-slate-200' : 'bg-indigo-100'
                    }`}>
                      {comment.user?.image ? (
                        <img src={comment.user.image} alt="" className="w-8 h-8 rounded-full" />
                      ) : (
                        <span className={`text-xs font-bold ${
                          comment.resolved ? 'text-slate-500' : 'text-indigo-600'
                        }`}>
                          {comment.user?.name?.[0] || comment.user?.email?.[0] || '?'}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <span className="text-sm font-medium text-slate-700 truncate block">
                        {comment.user?.name || comment.user?.email?.split('@')[0] || 'User'}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {formatTime(comment.createdAt)}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => handleResolve(comment.id, !comment.resolved)}
                    className={`text-[10px] font-bold px-2 py-1 rounded-md transition-colors flex-shrink-0 ${
                      comment.resolved
                        ? 'text-indigo-600 hover:bg-indigo-100 bg-white'
                        : 'text-emerald-600 hover:bg-emerald-100 bg-white'
                    }`}
                  >
                    {comment.resolved ? 'Reopen' : 'Resolve'}
                  </button>
                </div>
                <p className={`mt-3 text-sm leading-relaxed ${
                  comment.resolved ? 'text-slate-500' : 'text-slate-700'
                }`}>
                  {comment.commentText}
                </p>
              </div>
            ))
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="border-t border-slate-200 p-4 bg-slate-50">
          <form onSubmit={handleSubmit} className="flex gap-3">
            <textarea
              ref={inputRef}
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Add a comment... (Enter to send)"
              rows={2}
              className="flex-1 px-4 py-3 text-sm border border-slate-200 rounded-xl resize-none focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent bg-white"
            />
            <button
              type="submit"
              disabled={!newComment.trim() || isSubmitting}
              className="px-4 py-3 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors self-end"
            >
              {isSubmitting ? (
                <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
              ) : (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                </svg>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}

export default EmbeddedChatPanel
