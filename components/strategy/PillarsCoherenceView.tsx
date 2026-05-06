'use client'

import { useState, useEffect, useCallback } from 'react'

interface CoherenceResult {
  swotCoverage: {
    score: number
    covered: string[]
    uncovered: string[]
  }
  foundationAlignment: {
    score: number
    aligned: string[]
    gaps: string[]
  }
  overallScore: number
  recommendations?: string[]
}

interface PillarsCoherenceViewProps {
  projectId: string
}

export function PillarsCoherenceView({ projectId }: PillarsCoherenceViewProps) {
  const [data, setData] = useState<CoherenceResult | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  // Fetch saved data on mount
  useEffect(() => {
    const fetchSaved = async () => {
      try {
        const res = await fetch(`/api/strategies/pillars/${projectId}`)
        const json = await res.json()
        if (json.success && json.data?.latest?.coherenceResult) {
          setData(json.data.latest.coherenceResult as CoherenceResult)
        }
      } catch (err) {
        console.error('Failed to fetch saved coherence:', err)
      } finally {
        setIsLoading(false)
      }
    }
    fetchSaved()
  }, [projectId])

  // Listen for copilot updates
  const handleCopilotData = useCallback((e: Event) => {
    const detail = (e as CustomEvent).detail
    if (detail) {
      setData(detail)
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    window.addEventListener('copilot:pillars-coherence-update', handleCopilotData)
    return () => window.removeEventListener('copilot:pillars-coherence-update', handleCopilotData)
  }, [handleCopilotData])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600 mx-auto mb-3" />
          <p className="text-sm text-slate-500">Loading coherence review...</p>
        </div>
      </div>
    )
  }

  if (!data) {
    return (
      <div className="bg-slate-50 rounded-xl border border-slate-200 p-8 text-center">
        <p className="text-slate-500">Use the copilot to run a coherence check on your pillars.</p>
      </div>
    )
  }

  const getScoreColor = (score: number) => {
    if (score >= 80) return { text: 'text-emerald-700', bg: 'bg-emerald-50', ring: 'ring-emerald-200', bar: 'bg-emerald-500' }
    if (score >= 60) return { text: 'text-amber-700', bg: 'bg-amber-50', ring: 'ring-amber-200', bar: 'bg-amber-500' }
    return { text: 'text-red-700', bg: 'bg-red-50', ring: 'ring-red-200', bar: 'bg-red-500' }
  }

  const overallColors = getScoreColor(data.overallScore)
  const swotColors = getScoreColor(data.swotCoverage.score)
  const foundationColors = getScoreColor(data.foundationAlignment.score)

  return (
    <div className="space-y-6">
      {/* Overall Score */}
      <div className={`${overallColors.bg} rounded-2xl border ${overallColors.ring} ring-1 p-6 text-center`}>
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Overall Coherence Score</p>
        <p className={`text-5xl font-bold ${overallColors.text}`}>{data.overallScore}</p>
        <p className="text-sm text-slate-600 mt-1">
          {data.overallScore >= 80 ? 'Strong alignment — your pillars are well-grounded' :
           data.overallScore >= 60 ? 'Good alignment with some gaps to address' :
           'Needs improvement — consider revising pillars'}
        </p>
      </div>

      {/* Two checks side by side */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* SWOT Coverage */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-slate-900">SWOT Coverage</h3>
            <span className={`px-3 py-1 rounded-full text-sm font-bold ${swotColors.bg} ${swotColors.text}`}>
              {data.swotCoverage.score}%
            </span>
          </div>

          {/* Progress bar */}
          <div className="w-full h-2 bg-slate-100 rounded-full mb-4">
            <div className={`h-2 rounded-full ${swotColors.bar} transition-all`} style={{ width: `${data.swotCoverage.score}%` }} />
          </div>

          {data.swotCoverage.covered.length > 0 && (
            <div className="mb-3">
              <p className="text-xs font-semibold text-emerald-700 mb-1">Covered ({data.swotCoverage.covered.length})</p>
              <div className="flex flex-wrap gap-1">
                {data.swotCoverage.covered.slice(0, 8).map((item, i) => (
                  <span key={i} className="px-2 py-0.5 bg-emerald-50 text-emerald-700 text-xs rounded-full border border-emerald-200 truncate max-w-[200px]">
                    {item}
                  </span>
                ))}
                {data.swotCoverage.covered.length > 8 && (
                  <span className="px-2 py-0.5 bg-slate-100 text-slate-500 text-xs rounded-full">
                    +{data.swotCoverage.covered.length - 8} more
                  </span>
                )}
              </div>
            </div>
          )}

          {data.swotCoverage.uncovered.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-red-700 mb-1">Uncovered ({data.swotCoverage.uncovered.length})</p>
              <div className="flex flex-wrap gap-1">
                {data.swotCoverage.uncovered.slice(0, 5).map((item, i) => (
                  <span key={i} className="px-2 py-0.5 bg-red-50 text-red-700 text-xs rounded-full border border-red-200 truncate max-w-[200px]">
                    {item}
                  </span>
                ))}
                {data.swotCoverage.uncovered.length > 5 && (
                  <span className="px-2 py-0.5 bg-slate-100 text-slate-500 text-xs rounded-full">
                    +{data.swotCoverage.uncovered.length - 5} more
                  </span>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Foundation Alignment */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-slate-900">Foundation Alignment</h3>
            <span className={`px-3 py-1 rounded-full text-sm font-bold ${foundationColors.bg} ${foundationColors.text}`}>
              {data.foundationAlignment.score}%
            </span>
          </div>

          {/* Progress bar */}
          <div className="w-full h-2 bg-slate-100 rounded-full mb-4">
            <div className={`h-2 rounded-full ${foundationColors.bar} transition-all`} style={{ width: `${data.foundationAlignment.score}%` }} />
          </div>

          {data.foundationAlignment.aligned.length > 0 && (
            <div className="mb-3">
              <p className="text-xs font-semibold text-emerald-700 mb-1">Aligned ({data.foundationAlignment.aligned.length})</p>
              <ul className="space-y-0.5">
                {data.foundationAlignment.aligned.map((item, i) => (
                  <li key={i} className="text-xs text-slate-600 flex items-start gap-1.5">
                    <span className="text-emerald-500 mt-0.5">&#10003;</span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {data.foundationAlignment.gaps.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-red-700 mb-1">Gaps ({data.foundationAlignment.gaps.length})</p>
              <ul className="space-y-0.5">
                {data.foundationAlignment.gaps.map((item, i) => (
                  <li key={i} className="text-xs text-slate-600 flex items-start gap-1.5">
                    <span className="text-red-500 mt-0.5">&#10007;</span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Recommendations */}
      {data.recommendations && data.recommendations.length > 0 && (
        <div className="bg-indigo-50 rounded-2xl border border-indigo-200 p-5">
          <h3 className="font-bold text-indigo-900 mb-3">Recommendations</h3>
          <ul className="space-y-2">
            {data.recommendations.map((rec, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">
                  {i + 1}
                </span>
                <p className="text-sm text-indigo-800">{rec}</p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
