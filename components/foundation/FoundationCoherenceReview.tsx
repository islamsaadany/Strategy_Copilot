'use client'

import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'

interface FoundationContent {
  whoWeAre: string
  purpose: string
  winningAspiration: string
  northStar: string
  coreValues: string
}

interface CoherenceReviewResult {
  overallScore: number // 1-10
  summary: string
  alignmentStrengths: string[]
  potentialGaps: string[]
  suggestions: string[]
}

interface FoundationCoherenceReviewProps {
  isOpen: boolean
  onClose: () => void
  onComplete: () => void
  projectId: string
  content: FoundationContent
}

export function FoundationCoherenceReview({
  isOpen,
  onClose,
  onComplete,
  projectId,
  content,
}: FoundationCoherenceReviewProps) {
  const [mounted, setMounted] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [reviewResult, setReviewResult] = useState<CoherenceReviewResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [showReview, setShowReview] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  // Reset state when modal opens
  useEffect(() => {
    if (isOpen) {
      setReviewResult(null)
      setError(null)
      setShowReview(false)
    }
  }, [isOpen])

  const handleStartReview = async () => {
    setIsLoading(true)
    setError(null)
    setShowReview(true)

    try {
      const response = await fetch('/api/foundation/coherence-review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId, content }),
      })

      if (!response.ok) {
        throw new Error('Failed to start coherence review')
      }

      // Handle streaming response
      const reader = response.body?.getReader()
      if (!reader) {
        throw new Error('No response body')
      }

      const decoder = new TextDecoder()
      let buffer = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n\n')
        buffer = lines.pop() || ''

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6))
              if (data.type === 'complete') {
                setReviewResult(data.result)
              } else if (data.type === 'error') {
                throw new Error(data.error)
              }
            } catch {
              // Skip non-JSON lines
            }
          }
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to complete review')
    } finally {
      setIsLoading(false)
    }
  }

  const getScoreColor = (score: number) => {
    if (score >= 8) return 'text-emerald-600 bg-emerald-100'
    if (score >= 6) return 'text-amber-600 bg-amber-100'
    return 'text-red-600 bg-red-100'
  }

  const getScoreLabel = (score: number) => {
    if (score >= 8) return 'Strong Alignment'
    if (score >= 6) return 'Good Alignment'
    return 'Needs Improvement'
  }

  if (!isOpen || !mounted) return null

  const modalContent = (
    <div className="fixed inset-0 z-[10001] flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative bg-white rounded-2xl shadow-2xl max-w-lg w-full mx-4 max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-200">
        <div className="p-6">
        {!showReview ? (
          /* Initial choice screen */
          <div className="text-center py-6">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-100 to-purple-100 flex items-center justify-center mx-auto mb-6">
              <svg className="w-8 h-8 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
            </div>

            <h2 className="text-2xl font-bold text-slate-900 mb-3">
              Review Foundation Coherence?
            </h2>
            <p className="text-slate-500 max-w-md mx-auto mb-8">
              Before completing, Strategy Copilot can review all 5 Foundation components
              to ensure they align and tell a cohesive story.
            </p>

            <div className="space-y-3 max-w-sm mx-auto">
              <button
                onClick={handleStartReview}
                className="w-full px-6 py-4 bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-semibold rounded-xl hover:from-indigo-700 hover:to-purple-700 transition-all shadow-lg shadow-indigo-200 flex items-center justify-center gap-3"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
                Review Foundation Coherence
              </button>

              <button
                onClick={onComplete}
                className="w-full px-6 py-3 text-slate-600 font-medium hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors"
              >
                Skip Review & Complete
              </button>
            </div>

            <p className="text-xs text-slate-400 mt-6">
              This review analyzes alignment between all components
            </p>
          </div>
        ) : isLoading ? (
          /* Loading state */
          <div className="text-center py-12">
            <div className="relative w-16 h-16 mx-auto mb-6">
              <div className="w-16 h-16 rounded-full border-4 border-indigo-100 border-t-indigo-600 animate-spin" />
              <div className="absolute inset-0 w-16 h-16 rounded-full bg-indigo-100/50 blur-xl animate-pulse" />
            </div>
            <h3 className="text-lg font-bold text-slate-800 mb-2">
              Analyzing Foundation Coherence
            </h3>
            <p className="text-slate-500 text-sm">
              Reviewing all 5 components for alignment...
            </p>
          </div>
        ) : error ? (
          /* Error state */
          <div className="text-center py-8">
            <div className="w-14 h-14 rounded-full bg-red-100 flex items-center justify-center mx-auto mb-4">
              <svg className="w-7 h-7 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h3 className="text-lg font-bold text-slate-800 mb-2">Review Failed</h3>
            <p className="text-red-600 text-sm mb-6">{error}</p>
            <div className="space-y-3 max-w-xs mx-auto">
              <button
                onClick={handleStartReview}
                className="w-full px-4 py-2.5 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 transition-colors"
              >
                Try Again
              </button>
              <button
                onClick={onComplete}
                className="w-full px-4 py-2 text-slate-500 hover:text-slate-700 transition-colors"
              >
                Skip & Complete
              </button>
            </div>
          </div>
        ) : reviewResult ? (
          /* Review results */
          <div className="py-4">
            {/* Score Header */}
            <div className="text-center mb-6">
              <div className={`inline-flex items-center gap-3 px-5 py-3 rounded-2xl ${getScoreColor(reviewResult.overallScore)}`}>
                <span className="text-3xl font-black">{reviewResult.overallScore}/10</span>
                <span className="text-sm font-semibold">{getScoreLabel(reviewResult.overallScore)}</span>
              </div>
            </div>

            {/* Summary */}
            <div className="bg-slate-50 rounded-xl p-4 mb-5">
              <h4 className="text-sm font-bold text-slate-700 mb-2">Summary</h4>
              <p className="text-sm text-slate-600 leading-relaxed">{reviewResult.summary}</p>
            </div>

            {/* Strengths */}
            {reviewResult.alignmentStrengths.length > 0 && (
              <div className="mb-5">
                <h4 className="text-sm font-bold text-emerald-700 mb-2 flex items-center gap-2">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Alignment Strengths
                </h4>
                <ul className="space-y-2">
                  {reviewResult.alignmentStrengths.map((strength, idx) => (
                    <li key={idx} className="text-sm text-slate-600 flex items-start gap-2">
                      <span className="text-emerald-500 mt-0.5">•</span>
                      {strength}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Potential Gaps */}
            {reviewResult.potentialGaps.length > 0 && (
              <div className="mb-5">
                <h4 className="text-sm font-bold text-amber-700 mb-2 flex items-center gap-2">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                  Potential Gaps
                </h4>
                <ul className="space-y-2">
                  {reviewResult.potentialGaps.map((gap, idx) => (
                    <li key={idx} className="text-sm text-slate-600 flex items-start gap-2">
                      <span className="text-amber-500 mt-0.5">•</span>
                      {gap}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Suggestions */}
            {reviewResult.suggestions.length > 0 && (
              <div className="mb-6">
                <h4 className="text-sm font-bold text-indigo-700 mb-2 flex items-center gap-2">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                  </svg>
                  Suggestions for Improvement
                </h4>
                <ul className="space-y-2">
                  {reviewResult.suggestions.map((suggestion, idx) => (
                    <li key={idx} className="text-sm text-slate-600 flex items-start gap-2">
                      <span className="text-indigo-500 mt-0.5">•</span>
                      {suggestion}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex gap-3">
              <button
                onClick={onClose}
                className="flex-1 px-4 py-3 text-slate-600 font-medium bg-white border-2 border-slate-200 rounded-xl hover:border-slate-300 hover:bg-slate-50 transition-colors"
              >
                Review & Edit Foundation
              </button>
              <button
                onClick={onComplete}
                className="flex-1 px-4 py-3 text-white font-semibold bg-indigo-600 rounded-xl hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-200"
              >
                Complete Foundation
              </button>
            </div>
          </div>
        ) : null}
        </div>
      </div>
    </div>
  )

  return createPortal(modalContent, document.body)
}
