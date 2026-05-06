'use client'

import { useState, useRef, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { usePathname } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { MegaphoneIcon } from '@/components/icons/MegaphoneIcon'
import { isSuperUser } from '@/lib/auth/permissions'

type FeedbackType = 'BUG' | 'ENHANCEMENT' | 'IDEA'
type FeedbackPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'

const PRIORITY_OPTIONS: { value: FeedbackPriority; label: string; color: string }[] = [
  { value: 'LOW', label: 'Low', color: 'text-slate-600 border-slate-300 bg-slate-50' },
  { value: 'MEDIUM', label: 'Medium', color: 'text-blue-600 border-blue-300 bg-blue-50' },
  { value: 'HIGH', label: 'High', color: 'text-orange-600 border-orange-300 bg-orange-50' },
  { value: 'CRITICAL', label: 'Critical', color: 'text-red-600 border-red-300 bg-red-50' },
]

interface FeedbackModalProps {
  isOpen: boolean
  onClose: () => void
  onMinimize: () => void
  isMinimized: boolean
}

const FEEDBACK_TYPES: { value: FeedbackType; label: string; description: string; icon: string }[] = [
  {
    value: 'BUG',
    label: 'Bug Report',
    description: 'Something is broken or not working correctly',
    icon: '🐛',
  },
  {
    value: 'ENHANCEMENT',
    label: 'Enhancement',
    description: 'Improve an existing feature',
    icon: '✨',
  },
  {
    value: 'IDEA',
    label: 'New Idea',
    description: 'Suggest a completely new feature',
    icon: '💡',
  },
]

export default function FeedbackModal({
  isOpen,
  onClose,
  onMinimize,
  isMinimized,
}: FeedbackModalProps) {
  const pathname = usePathname()
  const { data: session } = useSession()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [type, setType] = useState<FeedbackType>('BUG')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState<FeedbackPriority | null>(null)
  const [screenshots, setScreenshots] = useState<string[]>([])
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  // Check if user is super user (can set priority)
  const userRole = (session?.user as any)?.role
  const canSetPriority = userRole && isSuperUser(userRole)

  // Auto-detect page info
  const [pageInfo] = useState(() => {
    const info = {
      page: pathname,
      browserInfo: typeof navigator !== 'undefined'
        ? `${navigator.userAgent.substring(0, 100)}`
        : 'Unknown',
    }
    return info
  })

  // Handle paste from clipboard
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      if (!isOpen || isMinimized) return

      const items = e.clipboardData?.items
      if (!items) return

      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile()
          if (file) {
            convertFileToBase64(file)
          }
          break
        }
      }
    }

    document.addEventListener('paste', handlePaste)
    return () => document.removeEventListener('paste', handlePaste)
  }, [isOpen, isMinimized])

  const convertFileToBase64 = (file: File) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      const base64 = e.target?.result as string
      setScreenshots(prev => [...prev, base64])
    }
    reader.readAsDataURL(file)
  }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files) {
      Array.from(files).forEach(file => convertFileToBase64(file))
    }
    // Reset input so same file can be selected again
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleSubmit = async () => {
    if (!title.trim()) {
      setError('Please enter a title')
      return
    }
    if (!description.trim()) {
      setError('Please enter a description')
      return
    }

    setSubmitting(true)
    setError(null)

    try {
      const response = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type,
          title: title.trim(),
          description: description.trim(),
          page: pageInfo.page,
          browserInfo: pageInfo.browserInfo,
          screenshots: screenshots.length > 0 ? screenshots : [],
          priority: canSetPriority ? priority : null,
        }),
      })

      const data = await response.json()

      if (data.success) {
        setSuccess(true)
        // Reset form after short delay
        setTimeout(() => {
          setType('BUG')
          setTitle('')
          setDescription('')
          setPriority(null)
          setScreenshots([])
          setSuccess(false)
          onClose()
        }, 2000)
      } else {
        setError(data.error || 'Failed to submit feedback')
      }
    } catch (err) {
      setError('Failed to submit feedback. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleRemoveScreenshot = (index: number) => {
    setScreenshots(prev => prev.filter((_, i) => i !== index))
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  // Don't render anything if not open
  if (!isOpen) return null

  // Use portal to render modal at document body level
  // This ensures it's not constrained by parent containers (like sidebar)
  const modalContent = (() => {
    // Minimized state - show small floating bar
    if (isMinimized) {
      return (
        <div className="fixed bottom-4 right-4 z-[9999]">
          <button
            onClick={onMinimize}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-full shadow-lg hover:bg-indigo-700 transition-colors"
          >
            <MegaphoneIcon className="w-4 h-4" />
            <span className="text-sm font-medium">Continue Feedback</span>
          </button>
        </div>
      )
    }

    // Success state
    if (success) {
      return (
        <div className="fixed inset-0 bg-black/50 z-[9999] flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-8 text-center">
            <div className="w-16 h-16 mx-auto mb-4 bg-green-100 rounded-full flex items-center justify-center">
              <svg className="w-8 h-8 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-2">Thank you!</h3>
            <p className="text-slate-600">Your feedback has been submitted successfully.</p>
          </div>
        </div>
      )
    }

    // Full modal
    return (
      <div className="fixed inset-0 bg-black/50 z-[9999] flex items-center justify-center p-4">
        <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-100 rounded-lg flex items-center justify-center">
              <MegaphoneIcon className="w-5 h-5 text-indigo-600" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Submit Feedback</h2>
              <p className="text-xs text-slate-500">Page: {pageInfo.page}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={onMinimize}
              className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg"
              title="Minimize"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
              </svg>
            </button>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Error Message */}
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2 rounded-lg text-sm">
              {error}
            </div>
          )}

          {/* Type Selection */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-3">
              What type of feedback is this?
            </label>
            <div className="grid grid-cols-3 gap-3">
              {FEEDBACK_TYPES.map((item) => (
                <button
                  key={item.value}
                  onClick={() => setType(item.value)}
                  className={`p-3 rounded-lg border-2 text-left transition-all ${
                    type === item.value
                      ? 'border-indigo-500 bg-indigo-50'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="text-2xl mb-1">{item.icon}</div>
                  <div className="text-sm font-medium text-slate-900">{item.label}</div>
                  <div className="text-xs text-slate-500">{item.description}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Title */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Title <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Brief summary of your feedback"
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Description <span className="text-red-500">*</span>
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={
                type === 'BUG'
                  ? 'Describe what happened, what you expected, and steps to reproduce...'
                  : type === 'ENHANCEMENT'
                  ? 'Describe the current behavior and how you think it could be improved...'
                  : 'Describe your idea and how it would help...'
              }
              rows={5}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
            />
          </div>

          {/* Priority - Only visible to Super Users */}
          {canSetPriority && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Priority (optional)
              </label>
              <div className="flex flex-wrap gap-2">
                {PRIORITY_OPTIONS.map((option) => (
                  <label
                    key={option.value}
                    className={`
                      flex items-center gap-2 px-3 py-2 rounded-lg border cursor-pointer transition-all
                      ${priority === option.value
                        ? `${option.color} border-2 ring-1 ring-offset-1`
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                      }
                    `}
                  >
                    <input
                      type="radio"
                      name="priority"
                      value={option.value}
                      checked={priority === option.value}
                      onChange={() => setPriority(option.value)}
                      className="sr-only"
                    />
                    <span className={`text-sm font-medium ${priority === option.value ? '' : 'text-slate-600'}`}>
                      {option.label}
                    </span>
                  </label>
                ))}
                {priority && (
                  <button
                    type="button"
                    onClick={() => setPriority(null)}
                    className="px-2 py-1 text-xs text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded"
                  >
                    Clear
                  </button>
                )}
              </div>
              <p className="mt-1.5 text-xs text-slate-500">
                Setting priority helps organize the backlog. Leave empty for auto-assignment.
              </p>
            </div>
          )}

          {/* Screenshots */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Screenshots (optional)
            </label>
            <div className="space-y-3">
              {/* Display existing screenshots */}
              {screenshots.length > 0 && (
                <div className="flex flex-wrap gap-3">
                  {screenshots.map((screenshot, index) => (
                    <div key={index} className="relative group">
                      <img
                        src={screenshot}
                        alt={`Screenshot ${index + 1}`}
                        className="h-20 w-auto rounded-lg border border-slate-200 object-cover"
                      />
                      <button
                        onClick={() => handleRemoveScreenshot(index)}
                        className="absolute -top-2 -right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600 opacity-0 group-hover:opacity-100 transition-opacity"
                        title="Remove screenshot"
                      >
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Upload controls */}
              <div className="flex items-center gap-3">
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="px-4 py-2 text-sm border border-slate-300 rounded-lg hover:bg-slate-50"
                >
                  {screenshots.length > 0 ? 'Add More' : 'Upload Image'}
                </button>
                <span className="text-sm text-slate-500">or paste from clipboard (Ctrl+V)</span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </div>
              {screenshots.length > 0 && (
                <p className="text-xs text-slate-500">{screenshots.length} screenshot{screenshots.length !== 1 ? 's' : ''} attached</p>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm text-slate-600 hover:text-slate-800"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="px-6 py-2 text-sm bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors disabled:opacity-50"
          >
            {submitting ? 'Submitting...' : 'Submit Feedback'}
          </button>
        </div>
      </div>
    </div>
    )
  })()

  // Use portal to render at document body level, escaping any parent constraints
  if (typeof document !== 'undefined') {
    return createPortal(modalContent, document.body)
  }

  // Fallback for SSR
  return modalContent
}

// Feedback button component for header
interface FeedbackButtonProps {
  variant?: 'header' | 'sidebar'
  collapsed?: boolean
}

export function FeedbackButton({ variant = 'header', collapsed = false }: FeedbackButtonProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [isMinimized, setIsMinimized] = useState(false)

  const handleOpen = () => {
    setIsOpen(true)
    setIsMinimized(false)
  }

  const handleClose = () => {
    setIsOpen(false)
    setIsMinimized(false)
  }

  const handleMinimize = () => {
    setIsMinimized(!isMinimized)
  }

  // Sidebar variant styling
  if (variant === 'sidebar') {
    return (
      <>
        <button
          onClick={handleOpen}
          title={collapsed ? 'Submit Feedback' : undefined}
          className={`
            w-full flex items-center gap-2 p-2.5 rounded-lg transition-all duration-200 text-left
            ${collapsed ? 'lg:justify-center lg:p-2' : ''}
            text-slate-400 hover:bg-slate-800 hover:text-slate-200
          `}
        >
          <span className="flex-shrink-0">
            <MegaphoneIcon className="w-4 h-4" />
          </span>
          <span className={`font-medium text-xs ${collapsed ? 'lg:hidden' : ''}`}>Feedback</span>
        </button>

        <FeedbackModal
          isOpen={isOpen}
          onClose={handleClose}
          onMinimize={handleMinimize}
          isMinimized={isMinimized}
        />
      </>
    )
  }

  // Default header variant
  return (
    <>
      <button
        onClick={handleOpen}
        className="p-2 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
        title="Submit Feedback"
      >
        <MegaphoneIcon className="w-5 h-5" />
      </button>

      <FeedbackModal
        isOpen={isOpen}
        onClose={handleClose}
        onMinimize={handleMinimize}
        isMinimized={isMinimized}
      />
    </>
  )
}
