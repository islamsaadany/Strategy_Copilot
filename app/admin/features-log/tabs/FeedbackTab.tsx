'use client'

import { useState, useEffect } from 'react'

type FeedbackType = 'BUG' | 'ENHANCEMENT' | 'IDEA'
type FeedbackStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'DECLINED'
type FeedbackPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' | null

interface Feedback {
  id: string
  type: FeedbackType
  title: string
  description: string
  page: string | null
  screenshot: string | null
  browserInfo: string | null
  status: FeedbackStatus
  priority: FeedbackPriority
  createdAt: string
  updatedAt: string
  resolvedAt: string | null
  resolutionNote: string | null
  submitter: {
    id: string
    firstName: string | null
    lastName: string | null
    email: string
  }
}

interface FeedbackTabProps {
  type: FeedbackType
}

const STATUS_OPTIONS: { value: FeedbackStatus; label: string; color: string }[] = [
  { value: 'OPEN', label: 'Open', color: 'bg-blue-100 text-blue-700' },
  { value: 'IN_PROGRESS', label: 'In Progress', color: 'bg-amber-100 text-amber-700' },
  { value: 'RESOLVED', label: 'Resolved', color: 'bg-green-100 text-green-700' },
  { value: 'DECLINED', label: 'Declined', color: 'bg-slate-100 text-slate-600' },
]

const PRIORITY_OPTIONS: { value: FeedbackPriority; label: string; color: string }[] = [
  { value: null, label: 'Not Set', color: 'bg-slate-100 text-slate-600' },
  { value: 'LOW', label: 'Low', color: 'bg-slate-100 text-slate-600' },
  { value: 'MEDIUM', label: 'Medium', color: 'bg-blue-100 text-blue-700' },
  { value: 'HIGH', label: 'High', color: 'bg-orange-100 text-orange-700' },
  { value: 'CRITICAL', label: 'Critical', color: 'bg-red-100 text-red-700' },
]

export default function FeedbackTab({ type }: FeedbackTabProps) {
  const [feedback, setFeedback] = useState<Feedback[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [statusFilter, setStatusFilter] = useState<FeedbackStatus | 'all'>(type === 'BUG' ? 'OPEN' : 'all')
  const [selectedItem, setSelectedItem] = useState<Feedback | null>(null)
  const [updating, setUpdating] = useState(false)

  const typeLabels = {
    BUG: { singular: 'Bug', plural: 'Bugs', icon: '🐛' },
    ENHANCEMENT: { singular: 'Enhancement', plural: 'Enhancements', icon: '✨' },
    IDEA: { singular: 'Idea', plural: 'Ideas', icon: '💡' },
  }

  const fetchFeedback = async () => {
    try {
      const url = `/api/feedback?type=${type}${statusFilter !== 'all' ? `&status=${statusFilter}` : ''}`
      const response = await fetch(url)
      const data = await response.json()

      if (data.success) {
        setFeedback(data.data)
      } else {
        setError(data.error || 'Failed to fetch feedback')
      }
    } catch (err) {
      setError('Failed to fetch feedback')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchFeedback()
  }, [type, statusFilter])

  const updateFeedback = async (id: string, updates: Partial<Feedback>) => {
    setUpdating(true)
    try {
      const response = await fetch(`/api/feedback/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      })

      const data = await response.json()

      if (data.success) {
        setFeedback(prev => prev.map(f => f.id === id ? data.data : f))
        if (selectedItem?.id === id) {
          setSelectedItem(data.data)
        }
      } else {
        setError(data.error || 'Failed to update')
      }
    } catch (err) {
      setError('Failed to update feedback')
    } finally {
      setUpdating(false)
    }
  }

  const deleteFeedback = async (id: string) => {
    if (!confirm('Are you sure you want to delete this item?')) return

    try {
      const response = await fetch(`/api/feedback/${id}`, {
        method: 'DELETE',
      })

      const data = await response.json()

      if (data.success) {
        setFeedback(prev => prev.filter(f => f.id !== id))
        setSelectedItem(null)
      } else {
        setError(data.error || 'Failed to delete')
      }
    } catch (err) {
      setError('Failed to delete feedback')
    }
  }

  const getStatusColor = (status: FeedbackStatus) => {
    return STATUS_OPTIONS.find(s => s.value === status)?.color || 'bg-slate-100 text-slate-600'
  }

  const getPriorityColor = (priority: FeedbackPriority) => {
    return PRIORITY_OPTIONS.find(p => p.value === priority)?.color || 'bg-slate-100 text-slate-600'
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      </div>
    )
  }

  const openCount = feedback.filter(f => f.status === 'OPEN').length
  const inProgressCount = feedback.filter(f => f.status === 'IN_PROGRESS').length

  return (
    <div>
      {/* Stats */}
      <div className="mb-6 grid grid-cols-4 gap-4">
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="text-2xl font-bold text-gray-900">{feedback.length}</div>
          <div className="text-xs text-gray-500">Total {typeLabels[type].plural}</div>
        </div>
        <div className="bg-white rounded-lg border border-blue-200 p-4">
          <div className="text-2xl font-bold text-blue-600">{openCount}</div>
          <div className="text-xs text-gray-500">Open</div>
        </div>
        <div className="bg-white rounded-lg border border-amber-200 p-4">
          <div className="text-2xl font-bold text-amber-600">{inProgressCount}</div>
          <div className="text-xs text-gray-500">In Progress</div>
        </div>
        <div className="bg-white rounded-lg border border-green-200 p-4">
          <div className="text-2xl font-bold text-green-600">
            {feedback.filter(f => f.status === 'RESOLVED').length}
          </div>
          <div className="text-xs text-gray-500">Resolved</div>
        </div>
      </div>

      {/* Status Filter */}
      <div className="mb-4 flex gap-2">
        <button
          onClick={() => setStatusFilter('all')}
          className={`px-3 py-1.5 text-xs font-medium rounded-full border transition-colors ${
            statusFilter === 'all'
              ? 'bg-indigo-50 border-indigo-200 text-indigo-700'
              : 'bg-white border-gray-200 text-gray-600 hover:border-gray-300'
          }`}
        >
          All
        </button>
        {STATUS_OPTIONS.map(option => (
          <button
            key={option.value}
            onClick={() => setStatusFilter(option.value)}
            className={`px-3 py-1.5 text-xs font-medium rounded-full border transition-colors ${
              statusFilter === option.value
                ? 'bg-indigo-50 border-indigo-200 text-indigo-700'
                : 'bg-white border-gray-200 text-gray-600 hover:border-gray-300'
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>

      {/* Error Message */}
      {error && (
        <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-2 rounded-lg text-sm">
          {error}
        </div>
      )}

      {/* Feedback List */}
      {feedback.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
          <div className="text-4xl mb-4">{typeLabels[type].icon}</div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No {typeLabels[type].plural} Yet</h3>
          <p className="text-sm text-gray-500">
            {type === 'BUG' && 'Bug reports submitted by users will appear here.'}
            {type === 'ENHANCEMENT' && 'Enhancement requests submitted by users will appear here.'}
            {type === 'IDEA' && 'New ideas submitted by users will appear here.'}
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">Title</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 w-24">Status</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 w-24">Priority</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 w-32">Submitted By</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 w-24">Date</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 w-20">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {feedback.map(item => (
                <tr key={item.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <button
                      onClick={() => setSelectedItem(item)}
                      className="text-left"
                    >
                      <div className="font-medium text-sm text-gray-900 hover:text-indigo-600">
                        {item.title}
                      </div>
                      <div className="text-xs text-gray-500 mt-0.5 line-clamp-1">
                        {item.description}
                      </div>
                      {item.page && (
                        <div className="text-[10px] text-gray-400 mt-0.5">
                          Page: {item.page}
                        </div>
                      )}
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={item.status}
                      onChange={(e) => updateFeedback(item.id, { status: e.target.value as FeedbackStatus })}
                      className={`text-xs px-2 py-1 rounded border-0 ${getStatusColor(item.status)}`}
                      disabled={updating}
                    >
                      {STATUS_OPTIONS.map(opt => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={item.priority || ''}
                      onChange={(e) => updateFeedback(item.id, { priority: e.target.value as FeedbackPriority || null })}
                      className={`text-xs px-2 py-1 rounded border-0 ${getPriorityColor(item.priority)}`}
                      disabled={updating}
                    >
                      {PRIORITY_OPTIONS.map(opt => (
                        <option key={opt.value || 'null'} value={opt.value || ''}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-xs text-gray-600">
                      {item.submitter.firstName || item.submitter.email.split('@')[0]}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-xs text-gray-600">{formatDate(item.createdAt)}</span>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => setSelectedItem(item)}
                      className="text-xs text-indigo-600 hover:text-indigo-800 mr-2"
                    >
                      View
                    </button>
                    <button
                      onClick={() => deleteFeedback(item.id)}
                      className="text-xs text-red-600 hover:text-red-800"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Detail Modal */}
      {selectedItem && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
              <div className="flex items-center gap-3">
                <span className="text-2xl">{typeLabels[selectedItem.type].icon}</span>
                <div>
                  <h2 className="text-lg font-bold text-gray-900">{selectedItem.title}</h2>
                  <p className="text-xs text-gray-500">
                    Submitted by {selectedItem.submitter.firstName || selectedItem.submitter.email} on {formatDate(selectedItem.createdAt)}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedItem(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {/* Status & Priority */}
              <div className="flex gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Status</label>
                  <select
                    value={selectedItem.status}
                    onChange={(e) => updateFeedback(selectedItem.id, { status: e.target.value as FeedbackStatus })}
                    className={`text-sm px-3 py-1.5 rounded border-0 ${getStatusColor(selectedItem.status)}`}
                    disabled={updating}
                  >
                    {STATUS_OPTIONS.map(opt => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Priority</label>
                  <select
                    value={selectedItem.priority || ''}
                    onChange={(e) => updateFeedback(selectedItem.id, { priority: e.target.value as FeedbackPriority || null })}
                    className={`text-sm px-3 py-1.5 rounded border-0 ${getPriorityColor(selectedItem.priority)}`}
                    disabled={updating}
                  >
                    {PRIORITY_OPTIONS.map(opt => (
                      <option key={opt.value || 'null'} value={opt.value || ''}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Description</label>
                <div className="text-sm text-gray-700 bg-gray-50 rounded-lg p-3 whitespace-pre-wrap">
                  {selectedItem.description}
                </div>
              </div>

              {/* Page */}
              {selectedItem.page && (
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Page</label>
                  <div className="text-sm text-gray-600">{selectedItem.page}</div>
                </div>
              )}

              {/* Screenshot */}
              {selectedItem.screenshot && (
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Screenshot</label>
                  <img
                    src={selectedItem.screenshot}
                    alt="Screenshot"
                    className="max-h-64 rounded-lg border border-gray-200"
                  />
                </div>
              )}

              {/* Resolution Note */}
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Resolution Note</label>
                <textarea
                  value={selectedItem.resolutionNote || ''}
                  onChange={(e) => updateFeedback(selectedItem.id, { resolutionNote: e.target.value })}
                  placeholder="Add resolution notes..."
                  rows={3}
                  className="w-full text-sm px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  disabled={updating}
                />
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 border-t border-gray-200 bg-gray-50 flex justify-end">
              <button
                onClick={() => setSelectedItem(null)}
                className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
