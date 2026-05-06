'use client'

import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'

interface CoherenceCheck {
  score: number
  aligned: string[]
  gaps: string[]
  /** uncovered items for swotCoverage */
  uncovered?: string[]
  /** covered items for swotCoverage */
  covered?: string[]
}

interface CoherenceResult {
  swotCoverage: CoherenceCheck
  foundationAlignment: CoherenceCheck
  disciplineAlignment?: CoherenceCheck
  overallScore: number
  recommendations?: string[]
}

interface PillarsCoherenceReviewProps {
  isOpen: boolean
  onClose: () => void
  projectId: string
  pillars: any[]
  competitiveDiscipline?: string
  onComplete: (score: number) => void
}

function ScoreBadge({ score }: { score: number }) {
  const color =
    score >= 80 ? 'bg-emerald-100 text-emerald-700 border-emerald-200' :
    score >= 60 ? 'bg-amber-100 text-amber-700 border-amber-200' :
    'bg-red-100 text-red-700 border-red-200'

  const label =
    score >= 80 ? 'Strong' :
    score >= 60 ? 'Moderate' :
    'Needs Work'

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-sm font-semibold border ${color}`}>
      <span className="text-base font-bold">{score}%</span>
      <span className="text-xs">{label}</span>
    </span>
  )
}

function CheckSection({
  title,
  icon,
  check,
  coveredLabel = 'aligned',
  uncoveredLabel = 'gaps',
}: {
  title: string
  icon: React.ReactNode
  check: CoherenceCheck
  coveredLabel?: string
  uncoveredLabel?: string
}) {
  const alignedItems = check.aligned || check.covered || []
  const gapItems = check.gaps || check.uncovered || []

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-slate-100 flex items-center justify-center flex-shrink-0">
            {icon}
          </div>
          <h4 className="font-semibold text-slate-900 text-sm">{title}</h4>
        </div>
        <ScoreBadge score={check.score} />
      </div>

      {alignedItems.length > 0 && (
        <div className="mb-3">
          <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 mb-1.5">{coveredLabel}</p>
          <ul className="space-y-1">
            {alignedItems.slice(0, 4).map((item, i) => (
              <li key={i} className="flex items-start gap-2 text-xs text-slate-600">
                <svg className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
                {item}
              </li>
            ))}
            {alignedItems.length > 4 && (
              <li className="text-xs text-slate-400 italic pl-5">+{alignedItems.length - 4} more...</li>
            )}
          </ul>
        </div>
      )}

      {gapItems.length > 0 && (
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-amber-600 mb-1.5">{uncoveredLabel}</p>
          <ul className="space-y-1">
            {gapItems.slice(0, 3).map((item, i) => (
              <li key={i} className="flex items-start gap-2 text-xs text-slate-600">
                <svg className="w-3.5 h-3.5 text-amber-500 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                {item}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

export function PillarsCoherenceReview({
  isOpen,
  onClose,
  projectId,
  pillars,
  competitiveDiscipline,
  onComplete,
}: PillarsCoherenceReviewProps) {
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<CoherenceResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (isOpen && !result && !loading) {
      runCoherenceCheck()
    }
    if (!isOpen) {
      // Reset so it re-runs if reopened
      setResult(null)
      setError(null)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen])

  const runCoherenceCheck = async () => {
    setLoading(true)
    setError(null)

    try {
      const response = await fetch('/api/strategies/pillars/generate-guided', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId,
          action: 'coherence',
          pillars,
          competitiveDiscipline,
          skipCache: true,
        }),
      })

      const data = await response.json()
      if (!data.success) {
        throw new Error(data.error || 'Failed to run coherence check')
      }

      setResult(data.data)
    } catch (err: any) {
      setError(err.message || 'Failed to run coherence check')
    } finally {
      setLoading(false)
    }
  }

  if (!isOpen || !mounted) return null

  const modal = (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-100 flex items-center justify-center">
              <svg className="w-5 h-5 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Coherence Review</h2>
              <p className="text-xs text-slate-500">3-point alignment check for your strategic pillars</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {loading && (
            <div className="flex flex-col items-center justify-center py-16 gap-4">
              <div className="w-12 h-12 rounded-full border-4 border-indigo-200 border-t-indigo-600 animate-spin" />
              <p className="text-sm text-slate-500 font-medium">Running coherence analysis...</p>
              <p className="text-xs text-slate-400">Checking SWOT coverage, foundation alignment, and discipline fit</p>
            </div>
          )}

          {error && (
            <div className="flex flex-col items-center gap-4 py-12 text-center">
              <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center">
                <svg className="w-6 h-6 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </div>
              <div>
                <p className="font-semibold text-slate-800">Analysis Failed</p>
                <p className="text-sm text-slate-500 mt-1">{error}</p>
              </div>
              <button
                onClick={runCoherenceCheck}
                className="px-4 py-2 bg-indigo-600 text-white text-sm font-semibold rounded-xl hover:bg-indigo-700 transition-colors"
              >
                Try Again
              </button>
            </div>
          )}

          {result && !loading && (
            <div className="space-y-4">
              {/* Overall score */}
              <div className="bg-gradient-to-r from-indigo-50 to-purple-50 border border-indigo-200/60 rounded-2xl p-5 text-center">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Overall Coherence Score</p>
                <p className="text-5xl font-black text-indigo-700 mb-1">{result.overallScore}<span className="text-2xl font-bold text-slate-400">%</span></p>
                <p className="text-sm text-slate-600">
                  {result.overallScore >= 80 ? 'Your pillars are well-aligned across all three dimensions.' :
                   result.overallScore >= 60 ? 'Good alignment with some areas to strengthen.' :
                   'Consider refining your pillars before proceeding.'}
                </p>
              </div>

              {/* 3 checks */}
              <CheckSection
                title="SWOT Coverage"
                icon={
                  <svg className="w-5 h-5 text-slate-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
                  </svg>
                }
                check={result.swotCoverage}
                coveredLabel="Covered"
                uncoveredLabel="Not addressed"
              />

              <CheckSection
                title="Foundation Alignment"
                icon={
                  <svg className="w-5 h-5 text-slate-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                  </svg>
                }
                check={result.foundationAlignment}
                coveredLabel="Aligned"
                uncoveredLabel="Gaps"
              />

              {result.disciplineAlignment && (
                <CheckSection
                  title={`Discipline Alignment${competitiveDiscipline ? ` — ${competitiveDiscipline}` : ''}`}
                  icon={
                    <svg className="w-5 h-5 text-slate-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
                    </svg>
                  }
                  check={result.disciplineAlignment}
                  coveredLabel="Reinforces discipline"
                  uncoveredLabel="Weak connection"
                />
              )}

              {/* Recommendations */}
              {result.recommendations && result.recommendations.length > 0 && (
                <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5">
                  <p className="text-xs font-bold uppercase tracking-wider text-amber-700 mb-3">Recommendations</p>
                  <ul className="space-y-2">
                    {result.recommendations.map((rec, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-amber-800">
                        <span className="w-5 h-5 rounded-full bg-amber-200 text-amber-800 text-xs font-bold flex items-center justify-center flex-shrink-0 mt-0.5">{i + 1}</span>
                        {rec}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        {!loading && (
          <div className="px-6 py-4 border-t border-slate-200 flex items-center justify-between flex-shrink-0">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
            >
              Close
            </button>
            {result && (
              <button
                onClick={() => onComplete(result.overallScore)}
                className="px-6 py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-sm font-bold rounded-xl hover:from-indigo-700 hover:to-purple-700 transition-all shadow-md shadow-indigo-200 flex items-center gap-2"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Complete Strategy
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )

  return createPortal(modal, document.body)
}
