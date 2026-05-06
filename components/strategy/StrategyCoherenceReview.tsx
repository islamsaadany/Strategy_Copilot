'use client'

import { useState, useEffect } from 'react'

type StrategyStep = 'corporate' | 'competitive' | 'directional' | 'capabilities'

interface StrategyCoherenceReviewProps {
  isOpen: boolean
  onClose: () => void
  projectId: string
  onProceedToCelebration: (score: number) => void
  onGoBackToFix: (step: StrategyStep) => void
}

interface CoherenceItem {
  aspect: string
  status: 'aligned' | 'partial' | 'misaligned'
  finding: string
  recommendation?: string
}

interface CoherenceResult {
  overallScore: number
  overallLabel: string
  items: CoherenceItem[]
  summary: string
}

// Map coherence aspect names to strategy steps
function getStepFromAspect(aspect: string): StrategyStep | null {
  const lower = aspect.toLowerCase()
  if (lower.includes('corporate') && lower.includes('competitive')) return 'competitive'
  if (lower.includes('corporate') && lower.includes('directional')) return 'directional'
  if (lower.includes('competitive') && lower.includes('directional')) return 'directional'
  if (lower.includes('directional') && lower.includes('capabilities')) return 'capabilities'
  if (lower.includes('corporate')) return 'corporate'
  if (lower.includes('competitive')) return 'competitive'
  if (lower.includes('directional')) return 'directional'
  if (lower.includes('capabilities')) return 'capabilities'
  return null
}

const stepLabels: Record<StrategyStep, string> = {
  corporate: 'Portfolio',
  competitive: 'Competitive',
  directional: 'Directional',
  capabilities: 'Capabilities',
}

export function StrategyCoherenceReview({
  isOpen,
  onClose,
  projectId,
  onProceedToCelebration,
  onGoBackToFix,
}: StrategyCoherenceReviewProps) {
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<CoherenceResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (isOpen && !result) {
      runCoherenceCheck()
    }
  }, [isOpen])

  const runCoherenceCheck = async () => {
    setLoading(true)
    setError(null)

    try {
      const response = await fetch('/api/strategies/coherence-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId }),
      })

      const data = await response.json()
      if (!data.success) {
        throw new Error(data.error || 'Failed to check coherence')
      }

      setResult(data.data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred')
    } finally {
      setLoading(false)
    }
  }

  if (!isOpen) return null

  const statusColors = {
    aligned: { bg: 'bg-emerald-50', border: 'border-emerald-200', text: 'text-emerald-700', icon: 'text-emerald-500' },
    partial: { bg: 'bg-amber-50', border: 'border-amber-200', text: 'text-amber-700', icon: 'text-amber-500' },
    misaligned: { bg: 'bg-red-50', border: 'border-red-200', text: 'text-red-700', icon: 'text-red-500' },
  }

  const hasIssues = result?.items.some(item => item.status !== 'aligned')

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/40">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[85vh] flex flex-col">
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-200">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Strategy Coherence Review</h2>
              <p className="text-sm text-slate-500 mt-1">Checking alignment across all strategy components</p>
            </div>
            <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-lg transition-colors">
              <svg className="w-5 h-5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {loading && (
            <div className="flex flex-col items-center justify-center py-16">
              <div className="w-16 h-16 bg-gradient-to-br from-indigo-100 to-indigo-200 rounded-2xl flex items-center justify-center shadow-md mb-6">
                <svg className="animate-spin h-8 w-8 text-indigo-600" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
              </div>
              <p className="text-sm font-semibold text-slate-700">Reviewing strategic alignment...</p>
              <p className="text-xs text-slate-500 mt-1">Analyzing alignment across all 4 components</p>
            </div>
          )}

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-center">
              <p className="text-sm font-semibold text-red-700 mb-2">Coherence check failed</p>
              <p className="text-xs text-red-500 mb-3">{error}</p>
              <button
                onClick={runCoherenceCheck}
                className="px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700"
              >
                Try Again
              </button>
            </div>
          )}

          {result && (
            <div className="space-y-5">
              {/* Overall Score */}
              <div className={`rounded-xl p-5 border ${
                result.overallScore >= 80 ? 'bg-emerald-50 border-emerald-200'
                : result.overallScore >= 60 ? 'bg-amber-50 border-amber-200'
                : 'bg-red-50 border-red-200'
              }`}>
                <div className="flex items-center gap-4">
                  <div className={`text-4xl font-black ${
                    result.overallScore >= 80 ? 'text-emerald-700'
                    : result.overallScore >= 60 ? 'text-amber-700'
                    : 'text-red-700'
                  }`}>
                    {result.overallScore}%
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-800">{result.overallLabel}</p>
                    <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{result.summary}</p>
                  </div>
                </div>
              </div>

              {/* Coherence Items */}
              {result.items.map((item, i) => {
                const c = statusColors[item.status]
                const fixStep = item.status !== 'aligned' ? getStepFromAspect(item.aspect) : null
                return (
                  <div key={i} className={`rounded-xl p-4 border ${c.bg} ${c.border}`}>
                    <div className="flex items-start gap-3">
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${
                        item.status === 'aligned' ? 'bg-emerald-100' : item.status === 'partial' ? 'bg-amber-100' : 'bg-red-100'
                      }`}>
                        {item.status === 'aligned' && (
                          <svg className={`w-3.5 h-3.5 ${c.icon}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                          </svg>
                        )}
                        {item.status === 'partial' && (
                          <svg className={`w-3.5 h-3.5 ${c.icon}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
                          </svg>
                        )}
                        {item.status === 'misaligned' && (
                          <svg className={`w-3.5 h-3.5 ${c.icon}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className={`text-sm font-semibold ${c.text}`}>{item.aspect}</p>
                        <p className="text-xs text-slate-600 mt-0.5">{item.finding}</p>
                        {item.recommendation && (
                          <p className="text-xs text-slate-500 mt-1 italic">Recommendation: {item.recommendation}</p>
                        )}
                        {fixStep && (
                          <button
                            onClick={() => onGoBackToFix(fixStep)}
                            className={`mt-2 text-xs font-semibold px-3 py-1 rounded-md transition-colors ${
                              item.status === 'misaligned'
                                ? 'bg-red-100 text-red-700 hover:bg-red-200'
                                : 'bg-amber-100 text-amber-700 hover:bg-amber-200'
                            }`}
                          >
                            Fix: Go to {stepLabels[fixStep]}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        {result && (
          <div className="px-6 py-4 border-t border-slate-200 flex items-center justify-between">
            <button
              onClick={runCoherenceCheck}
              className="text-sm text-slate-500 hover:text-slate-700 font-medium"
            >
              Re-check
            </button>
            <div className="flex gap-3">
              {hasIssues && (
                <button
                  onClick={onClose}
                  className="px-4 py-2 text-slate-600 font-medium text-sm rounded-lg hover:bg-slate-50 transition-colors"
                >
                  Close
                </button>
              )}
              <button
                onClick={() => onProceedToCelebration(result.overallScore)}
                className="px-4 py-2 bg-indigo-600 text-white font-medium text-sm rounded-lg hover:bg-indigo-700 transition-colors flex items-center gap-1.5"
              >
                {hasIssues ? 'Proceed Anyway' : 'Proceed'}
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                </svg>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
