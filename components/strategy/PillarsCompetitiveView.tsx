'use client'

import { useState, useEffect, useCallback } from 'react'

interface ReasoningPoint {
  title: string
  text: string
}

interface CompetitiveRecommend {
  discipline: string
  explanation?: string
  marketReasoning?: (ReasoningPoint | string)[]
  internalEnablers?: (ReasoningPoint | string)[]
  // Legacy support
  reasoning?: string[]
}

interface KeyDifferentiator {
  name: string
  description: string
  measures: string[]
}

interface CompetitiveValueProp {
  /** string[] from new API format; string for legacy backward compat */
  targetCustomer: string | string[]
  needs: string[]
  /** rendered as "Value Statement" in UI */
  uniqueValue: string
  keyDifferentiators: (KeyDifferentiator | string)[]
}

interface CompetitiveData {
  recommend: CompetitiveRecommend | null
  valueProp: CompetitiveValueProp | null
}

interface PillarsCompetitiveViewProps {
  projectId: string
  /** Which section to show. Defaults to 'all' for backward compat. */
  view?: 'discipline' | 'vpc' | 'all'
  /** If provided, used as the primary data source (skips API fetch on mount) */
  initialData?: CompetitiveData | null
}

// Strip markdown bold syntax (**text**) from a string
function stripMarkdownBold(text: string): string {
  return text.replace(/\*\*([^*]+)\*\*/g, '$1')
}

export function PillarsCompetitiveView({ projectId, view = 'all', initialData }: PillarsCompetitiveViewProps) {
  const [data, setData] = useState<CompetitiveData | null>(initialData || null)
  const [isLoading, setIsLoading] = useState(!initialData)

  // Sync initialData prop → state when parent updates it
  useEffect(() => {
    if (initialData) {
      setData(initialData)
      setIsLoading(false)
    }
  }, [initialData])

  // Fetch saved data on mount only when no initialData provided
  useEffect(() => {
    if (initialData) return // skip — using prop data
    const fetchSaved = async () => {
      try {
        const res = await fetch(`/api/strategies/pillars/${projectId}`)
        const json = await res.json()
        if (json.success && json.data?.latest?.competitiveResult) {
          const saved = json.data.latest.competitiveResult
          if (saved.recommend) {
            setData(saved as CompetitiveData)
          } else if (saved.discipline) {
            // Legacy flat format
            setData({
              recommend: { discipline: saved.discipline, reasoning: saved.reasoning || [] },
              valueProp: saved.valueProposition || null,
            })
          }
        }
      } catch (err) {
        console.error('Failed to fetch saved competitive result:', err)
      } finally {
        setIsLoading(false)
      }
    }
    fetchSaved()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId])

  // Listen for copilot updates (always)
  const handleCopilotData = useCallback((e: Event) => {
    const detail = (e as CustomEvent).detail
    if (detail) {
      setData(detail)
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    window.addEventListener('copilot:pillars-competitive-update', handleCopilotData)
    return () => window.removeEventListener('copilot:pillars-competitive-update', handleCopilotData)
  }, [handleCopilotData])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600 mx-auto mb-3" />
          <p className="text-sm text-slate-500">Loading competitive focus...</p>
        </div>
      </div>
    )
  }

  if (!data?.recommend) {
    return (
      <div className="bg-slate-50 rounded-xl border border-slate-200 p-8 text-center">
        <p className="text-slate-500">Use the copilot to generate your competitive focus.</p>
      </div>
    )
  }

  // If showing only VPC but no VPC data yet
  if (view === 'vpc' && !data.valueProp) {
    return (
      <div className="bg-slate-50 rounded-xl border border-slate-200 p-8 text-center">
        <p className="text-slate-500">Confirm the competitive discipline first to generate the value proposition canvas.</p>
      </div>
    )
  }

  const disciplineColors: Record<string, { bg: string; border: string; text: string; icon: string }> = {
    'Best Total Cost': { bg: 'bg-blue-50', border: 'border-blue-200', text: 'text-blue-800', icon: 'text-blue-600' },
    'Best Product': { bg: 'bg-purple-50', border: 'border-purple-200', text: 'text-purple-800', icon: 'text-purple-600' },
    'Best Total Solution': { bg: 'bg-amber-50', border: 'border-amber-200', text: 'text-amber-800', icon: 'text-amber-600' },
    // Legacy fallbacks
    'Operational Excellence': { bg: 'bg-blue-50', border: 'border-blue-200', text: 'text-blue-800', icon: 'text-blue-600' },
    'Product Leadership': { bg: 'bg-purple-50', border: 'border-purple-200', text: 'text-purple-800', icon: 'text-purple-600' },
    'Customer Intimacy': { bg: 'bg-amber-50', border: 'border-amber-200', text: 'text-amber-800', icon: 'text-amber-600' },
  }
  const colors = disciplineColors[data.recommend.discipline] || disciplineColors['Best Total Cost']

  return (
    <div className="space-y-6">
      {/* Discipline Card — shown for 'discipline' and 'all' views */}
      {(view === 'discipline' || view === 'all') && (
        <div className={`${colors.bg} ${colors.border} border rounded-2xl p-6`}>
          <div className="flex items-center gap-3 mb-4">
            <div className={`w-12 h-12 rounded-xl ${colors.bg} flex items-center justify-center`}>
              <svg className={`w-6 h-6 ${colors.icon}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
              </svg>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Recommended Discipline</p>
              <h2 className={`text-xl font-bold ${colors.text}`}>{data.recommend.discipline}</h2>
            </div>
          </div>

          {/* Explanation */}
          {data.recommend.explanation && (
            <p className="text-sm text-slate-700 mb-4">{data.recommend.explanation}</p>
          )}

          {/* Market Reasoning */}
          {(data.recommend.marketReasoning?.length ?? 0) > 0 && (
            <div className="space-y-2 mb-4">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Market Reasoning</p>
              {data.recommend.marketReasoning!.map((reason, i) => (
                <div key={i} className="flex items-start gap-2">
                  <span className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${colors.bg} ${colors.text} text-xs font-bold border ${colors.border}`}>
                    {i + 1}
                  </span>
                  <p className="text-sm text-slate-700">
                    {typeof reason === 'object' && reason !== null
                      ? <><strong>{reason.title}:</strong>{' '}{reason.text}</>
                      : reason}
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* Internal Enablers */}
          {(data.recommend.internalEnablers?.length ?? 0) > 0 && (
            <div className="space-y-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Internal Enablers</p>
              {data.recommend.internalEnablers!.map((enabler, i) => (
                <div key={i} className="flex items-start gap-2">
                  <span className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 bg-slate-100 text-slate-600 text-xs font-bold border border-slate-200">
                    {i + 1}
                  </span>
                  <p className="text-sm text-slate-600">
                    {typeof enabler === 'object' && enabler !== null
                      ? <><strong>{enabler.title}:</strong>{' '}{enabler.text}</>
                      : enabler}
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* Legacy: single reasoning array (backward compat) */}
          {!data.recommend.marketReasoning?.length && data.recommend.reasoning?.length && (
            <div className="space-y-2">
              {data.recommend.reasoning.map((reason, i) => (
                <div key={i} className="flex items-start gap-2">
                  <span className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${colors.bg} ${colors.text} text-xs font-bold border ${colors.border}`}>
                    {i + 1}
                  </span>
                  <p className="text-sm text-slate-700">{reason}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Value Proposition Canvas — shown for 'vpc' and 'all' views */}
      {(view === 'vpc' || view === 'all') && data.valueProp && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
          <h3 className="text-lg font-bold text-slate-900">Value Proposition Canvas</h3>

          {/* Row 1: Target Customer + Customer Needs side by side */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Target Customer */}
            <div className="bg-slate-50 rounded-xl p-4">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Target Customer</p>
              {Array.isArray(data.valueProp.targetCustomer) ? (
                <ul className="space-y-2">
                  {data.valueProp.targetCustomer.map((bullet, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 flex-shrink-0 mt-2" />
                      {bullet}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-slate-800 font-medium">{data.valueProp.targetCustomer as string}</p>
              )}
            </div>

            {/* Customer Needs */}
            <div className="bg-slate-50 rounded-xl p-4">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Customer Needs</p>
              <ul className="space-y-1.5">
                {data.valueProp.needs.map((need, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                    <span className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-700 text-xs font-bold flex items-center justify-center flex-shrink-0 mt-0.5">{i + 1}</span>
                    {stripMarkdownBold(need)}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Row 2: Value Statement — full width (only shown once value-statement stage confirmed) */}
          {data.valueProp.uniqueValue && (
            <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-4">
              <p className="text-xs font-semibold text-indigo-600 uppercase tracking-wider mb-2">Value Statement</p>
              <p className="text-sm text-indigo-900 font-medium leading-relaxed">{data.valueProp.uniqueValue}</p>
            </div>
          )}

          {/* Row 3: Value Proposition — table (only shown once differentiators stage confirmed) */}
          {data.valueProp.keyDifferentiators.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Value Proposition</p>
              <div className="rounded-xl border border-slate-200 overflow-hidden">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200">
                      <th className="text-left px-4 py-2.5 text-xs font-bold text-slate-600 uppercase tracking-wider w-[22%]">Value</th>
                      <th className="text-left px-4 py-2.5 text-xs font-bold text-slate-600 uppercase tracking-wider w-[48%]">Description</th>
                      <th className="text-left px-4 py-2.5 text-xs font-bold text-slate-600 uppercase tracking-wider w-[30%]">Measures</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.valueProp.keyDifferentiators.map((diff, i) => {
                      if (typeof diff === 'string') {
                        return (
                          <tr key={i} className="bg-white">
                            <td className="px-4 py-3 text-slate-800 font-medium" colSpan={3}>{stripMarkdownBold(diff)}</td>
                          </tr>
                        )
                      }
                      return (
                        <tr key={i} className="bg-white hover:bg-slate-50 transition-colors">
                          <td className="px-4 py-3 font-semibold text-slate-900 align-top">
                            {stripMarkdownBold(diff.name)}
                          </td>
                          <td className="px-4 py-3 text-slate-600 leading-relaxed align-top">
                            {stripMarkdownBold(diff.description)}
                          </td>
                          <td className="px-4 py-3 align-top">
                            {diff.measures?.length > 0 && (
                              <ul className="space-y-1">
                                {diff.measures.map((m, mi) => (
                                  <li key={mi} className="flex items-start gap-1.5 text-xs text-slate-500">
                                    <span className="text-emerald-500 mt-0.5">&#8226;</span>
                                    {stripMarkdownBold(m)}
                                  </li>
                                ))}
                              </ul>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
