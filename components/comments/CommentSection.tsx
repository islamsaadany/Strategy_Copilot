'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/Button'
import { Textarea } from '@/components/ui/Textarea'

interface Comment {
  id: string
  projectId: string
  phase: string
  component: string | null
  commentText: string
  resolved: boolean
  createdAt: string
}

interface CommentSectionProps {
  projectId: string
  phase: string
  component?: string
  title?: string
}

export function CommentSection({
  projectId,
  phase,
  component,
  title = 'Comments',
}: CommentSectionProps) {
  const [comments, setComments] = useState<Comment[]>([])
  const [newComment, setNewComment] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isExpanded, setIsExpanded] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editText, setEditText] = useState('')

  // Fetch comments
  useEffect(() => {
    fetchComments()
  }, [projectId, phase, component])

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

  const handleSubmit = async () => {
    if (!newComment.trim()) return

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
        setComments([data.data, ...comments])
        setNewComment('')
      }
    } catch (error) {
      console.error('Failed to create comment:', error)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleResolve = async (commentId: string, resolved: boolean) => {
    try {
      const response = await fetch(`/api/comments/${commentId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resolved }),
      })

      const data = await response.json()

      if (data.success) {
        setComments(
          comments.map((c) =>
            c.id === commentId ? { ...c, resolved } : c
          )
        )
      }
    } catch (error) {
      console.error('Failed to update comment:', error)
    }
  }

  const handleEdit = async (commentId: string) => {
    if (!editText.trim()) return

    try {
      const response = await fetch(`/api/comments/${commentId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ commentText: editText.trim() }),
      })

      const data = await response.json()

      if (data.success) {
        setComments(
          comments.map((c) =>
            c.id === commentId ? { ...c, commentText: editText.trim() } : c
          )
        )
        setEditingId(null)
        setEditText('')
      }
    } catch (error) {
      console.error('Failed to edit comment:', error)
    }
  }

  const handleDelete = async (commentId: string) => {
    if (!confirm('Are you sure you want to delete this comment?')) return

    try {
      const response = await fetch(`/api/comments/${commentId}`, {
        method: 'DELETE',
      })

      const data = await response.json()

      if (data.success) {
        setComments(comments.filter((c) => c.id !== commentId))
      }
    } catch (error) {
      console.error('Failed to delete comment:', error)
    }
  }

  const unresolvedCount = comments.filter((c) => !c.resolved).length

  return (
    <div className="border border-gray-200 rounded-lg bg-white">
      {/* Header */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full px-4 py-3 flex items-center justify-between text-left hover:bg-gray-50 transition-colors"
      >
        <div className="flex items-center gap-2">
          <svg
            className="w-5 h-5 text-gray-500"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z"
            />
          </svg>
          <span className="font-medium text-gray-900">{title}</span>
          {unresolvedCount > 0 && (
            <span className="bg-blue-100 text-blue-700 text-xs font-medium px-2 py-0.5 rounded-full">
              {unresolvedCount}
            </span>
          )}
        </div>
        <svg
          className={`w-5 h-5 text-gray-400 transition-transform ${
            isExpanded ? 'rotate-180' : ''
          }`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M19 9l-7 7-7-7"
          />
        </svg>
      </button>

      {/* Content */}
      {isExpanded && (
        <div className="px-4 pb-4 border-t border-gray-200">
          {/* Add Comment Form */}
          <div className="mt-4">
            <Textarea
              placeholder="Add a comment..."
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              rows={2}
            />
            <div className="mt-2 flex justify-end">
              <Button
                size="sm"
                onClick={handleSubmit}
                disabled={!newComment.trim() || isSubmitting}
                isLoading={isSubmitting}
              >
                Add Comment
              </Button>
            </div>
          </div>

          {/* Comments List */}
          <div className="mt-4 space-y-3">
            {isLoading ? (
              <div className="text-center py-4 text-gray-500">
                Loading comments...
              </div>
            ) : comments.length === 0 ? (
              <div className="text-center py-4 text-gray-500 text-sm">
                No comments yet. Be the first to add one!
              </div>
            ) : (
              comments.map((comment) => (
                <div
                  key={comment.id}
                  className={`p-3 rounded-lg border ${
                    comment.resolved
                      ? 'bg-gray-50 border-gray-200'
                      : 'bg-white border-gray-200'
                  }`}
                >
                  {editingId === comment.id ? (
                    <div>
                      <Textarea
                        value={editText}
                        onChange={(e) => setEditText(e.target.value)}
                        rows={2}
                      />
                      <div className="mt-2 flex gap-2 justify-end">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setEditingId(null)
                            setEditText('')
                          }}
                        >
                          Cancel
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => handleEdit(comment.id)}
                        >
                          Save
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <p
                        className={`text-sm ${
                          comment.resolved
                            ? 'text-gray-500 line-through'
                            : 'text-gray-700'
                        }`}
                      >
                        {comment.commentText}
                      </p>
                      <div className="mt-2 flex items-center justify-between">
                        <span className="text-xs text-gray-400">
                          {new Date(comment.createdAt).toLocaleDateString(
                            'en-US',
                            {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            }
                          )}
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() =>
                              handleResolve(comment.id, !comment.resolved)
                            }
                            className={`text-xs ${
                              comment.resolved
                                ? 'text-gray-500 hover:text-gray-700'
                                : 'text-green-600 hover:text-green-700'
                            }`}
                          >
                            {comment.resolved ? 'Unresolve' : 'Resolve'}
                          </button>
                          <button
                            onClick={() => {
                              setEditingId(comment.id)
                              setEditText(comment.commentText)
                            }}
                            className="text-xs text-blue-600 hover:text-blue-700"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDelete(comment.id)}
                            className="text-xs text-red-600 hover:text-red-700"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}
