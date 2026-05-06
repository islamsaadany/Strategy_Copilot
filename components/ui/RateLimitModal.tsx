'use client'

import { useState, useEffect } from 'react'

interface RateLimitInfo {
  isRateLimitError: boolean
  retryAfterSeconds: number
  message: string
  currentModel: string
}

interface RateLimitModalProps {
  isOpen: boolean
  rateLimitInfo: RateLimitInfo | null
  onClose: () => void
}

export function RateLimitModal({
  isOpen,
  rateLimitInfo,
  onClose,
}: RateLimitModalProps) {
  const [countdown, setCountdown] = useState(0)

  // Reset countdown when modal opens
  useEffect(() => {
    if (isOpen && rateLimitInfo) {
      setCountdown(rateLimitInfo.retryAfterSeconds)
    }
  }, [isOpen, rateLimitInfo])

  // Countdown timer
  useEffect(() => {
    let timer: NodeJS.Timeout

    if (isOpen && countdown > 0) {
      timer = setInterval(() => {
        setCountdown(prev => Math.max(0, prev - 1))
      }, 1000)
    }

    return () => clearInterval(timer)
  }, [isOpen, countdown])

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    if (mins > 0) {
      return `${mins}m ${secs}s`
    }
    return `${secs}s`
  }

  if (!isOpen || !rateLimitInfo) return null

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="bg-amber-50 px-6 py-5 border-b border-amber-100">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-amber-100 rounded-full flex items-center justify-center">
              <svg className="w-6 h-6 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <h3 className="font-bold text-lg text-amber-900">API Rate Limit Reached</h3>
              <p className="text-sm text-amber-700">Daily quota exceeded</p>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          <p className="text-gray-600">
            You&apos;ve reached the daily API limit for the free tier. The limit resets periodically.
          </p>

          {/* Countdown Display */}
          <div className="bg-gray-50 rounded-xl p-4 text-center">
            <p className="text-sm text-gray-500 mb-2">Estimated wait time</p>
            <div className="text-3xl font-bold text-gray-900 font-mono">
              {countdown > 0 ? formatTime(countdown) : 'Ready to retry'}
            </div>
            {countdown > 0 && (
              <div className="mt-3 w-full bg-gray-200 rounded-full h-1.5 overflow-hidden">
                <div
                  className="h-full bg-amber-500 transition-all duration-1000"
                  style={{
                    width: `${((rateLimitInfo.retryAfterSeconds - countdown) / rateLimitInfo.retryAfterSeconds) * 100}%`
                  }}
                />
              </div>
            )}
          </div>

          {/* Info Box */}
          <div className="bg-blue-50 border border-blue-100 rounded-xl p-4">
            <div className="flex gap-3">
              <svg className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <div className="text-sm text-blue-800">
                <p className="font-medium mb-1">Free Tier Limits</p>
                <p className="text-blue-700">The free tier allows approximately 20 AI requests per day. Consider upgrading to a paid API plan for unlimited access.</p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-gray-50 border-t border-gray-100">
          <button
            onClick={onClose}
            className="w-full px-4 py-2.5 bg-gray-900 text-white rounded-xl text-sm font-medium hover:bg-gray-800 transition-colors"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  )
}
