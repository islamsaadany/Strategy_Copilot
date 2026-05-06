'use client'

import { useState, useEffect, useCallback } from 'react'

interface Pillar {
  id: string
  name: string
  scope: string
  shiftStatement: string
  orientation?: 'external' | 'internal'
  swotEvidence: {
    strengths: string[]
    weaknesses: string[]
    opportunities: string[]
    threats: string[]
  }
  foundationConnection?: string
}

interface PillarsGuidedViewProps {
  projectId: string
  /** If provided, used as the primary data source (skips API fetch on mount) */
  initialPillars?: Pillar[] | null
}

// Orientation-based colors: external = indigo, internal = amber, unknown = slate
function getOrientationColors(orientation?: 'external' | 'internal') {
  if (orientation === 'external') {
    return {
      bg: 'bg-indigo-50',
      border: 'border-indigo-200',
      leftBar: 'border-l-4 border-l-indigo-400',
    }
  }
  if (orientation === 'internal') {
    return {
      bg: 'bg-amber-50',
      border: 'border-amber-200',
      leftBar: 'border-l-4 border-l-amber-400',
    }
  }
  return {
    bg: 'bg-slate-50',
    border: 'border-slate-200',
    leftBar: 'border-l-4 border-l-slate-300',
  }
}

export function PillarsGuidedView({ projectId, initialPillars }: PillarsGuidedViewProps) {
  const [pillars, setPillars] = useState<Pillar[]>(initialPillars || [])
  const [isLoading, setIsLoading] = useState(!initialPillars)
  const [expandedId, setExpandedId] = useState<string | null>(null)

  // Sync initialPillars prop → local state (handles parent data arriving after mount)
  useEffect(() => {
    if (initialPillars && initialPillars.length > 0) {
      setPillars(initialPillars)
      setIsLoading(false)
    }
  }, [initialPillars])

  // Fetch saved data on mount only when no initialPillars provided
  useEffect(() => {
    if (initialPillars && initialPillars.length > 0) return // skip — using prop data
    const fetchSaved = async () => {
      try {
        const res = await fetch(`/api/strategies/pillars/${projectId}`)
        const json = await res.json()
        if (json.success && json.data?.latest?.pillars) {
          setPillars(json.data.latest.pillars as Pillar[])
        }
      } catch (err) {
        console.error('Failed to fetch saved pillars:', err)
      } finally {
        setIsLoading(false)
      }
    }
    fetchSaved()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId])

  // Listen for copilot updates (always — supplements prop data if needed)
  const handleCopilotData = useCallback((e: Event) => {
    const detail = (e as CustomEvent).detail
    if (detail?.pillars && Array.isArray(detail.pillars)) {
      setPillars(detail.pillars)
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    window.addEventListener('copilot:pillars-generate-update', handleCopilotData)
    return () => window.removeEventListener('copilot:pillars-generate-update', handleCopilotData)
  }, [handleCopilotData])

  // Handle edits and broadcast back to copilot
  const handleEditPillar = (pillarId: string, field: keyof Pillar, value: string) => {
    setPillars(prev => prev.map(p =>
      p.id === pillarId ? { ...p, [field]: value } : p
    ))
    window.dispatchEvent(new CustomEvent('tab:pillars-adjust', {
      detail: { action: 'edit', pillarId, field, value },
    }))
  }

  const handleRemovePillar = (pillarId: string) => {
    setPillars(prev => prev.filter(p => p.id !== pillarId))
    window.dispatchEvent(new CustomEvent('tab:pillars-adjust', {
      detail: { action: 'remove', pillarId },
    }))
  }

  const handleAddPillar = () => {
    const newPillar: Pillar = {
      id: `pillar_custom_${Date.now()}`,
      name: 'New Pillar',
      scope: '',
      shiftStatement: 'From ... to ...',
      swotEvidence: { strengths: [], weaknesses: [], opportunities: [], threats: [] },
    }
    setPillars(prev => [...prev, newPillar])
    setExpandedId(newPillar.id)
    window.dispatchEvent(new CustomEvent('tab:pillars-adjust', {
      detail: { action: 'add', pillar: newPillar },
    }))
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600 mx-auto mb-3" />
          <p className="text-sm text-slate-500">Loading strategic pillars...</p>
        </div>
      </div>
    )
  }

  if (pillars.length === 0) {
    return (
      <div className="bg-slate-50 rounded-xl border border-slate-200 p-8 text-center">
        <p className="text-slate-500">Use the copilot to generate your strategic pillars.</p>
      </div>
    )
  }

  // Sort: external first, then internal, then unknown
  const sortedPillars = [...pillars].sort((a, b) => {
    const order = { external: 0, internal: 1, undefined: 2 }
    return (order[a.orientation as keyof typeof order] ?? 2) - (order[b.orientation as keyof typeof order] ?? 2)
  })

  return (
    <div className="space-y-4">
      {/* Summary bar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <p className="text-sm font-medium text-slate-600">{pillars.length} Strategic Pillars</p>
          <div className="flex items-center gap-2">
            {pillars.some(p => p.orientation === 'external') && (
              <span className="flex items-center gap-1 text-xs font-medium text-indigo-700">
                <span className="w-2 h-2 rounded-full bg-indigo-400" />
                External
              </span>
            )}
            {pillars.some(p => p.orientation === 'internal') && (
              <span className="flex items-center gap-1 text-xs font-medium text-amber-700">
                <span className="w-2 h-2 rounded-full bg-amber-400" />
                Internal
              </span>
            )}
          </div>
        </div>
        <button
          onClick={handleAddPillar}
          className="px-3 py-1.5 text-xs font-semibold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors"
        >
          + Add Pillar
        </button>
      </div>

      {/* Pillar cards */}
      {sortedPillars.map((pillar, idx) => {
        const colors = getOrientationColors(pillar.orientation)
        const isExpanded = expandedId === pillar.id

        return (
          <div
            key={pillar.id}
            className={`${colors.bg} ${colors.border} ${colors.leftBar} border rounded-2xl overflow-hidden transition-all`}
          >
            {/* Header */}
            <button
              onClick={() => setExpandedId(isExpanded ? null : pillar.id)}
              className="w-full text-left p-5 flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <span className="w-8 h-8 rounded-lg bg-white/80 flex items-center justify-center text-sm font-bold text-slate-700 border border-slate-200">
                  {idx + 1}
                </span>
                <div>
                  <h3 className="font-bold text-slate-900">{pillar.name}</h3>
                  <p className="text-sm text-slate-600 mt-0.5">{pillar.scope || 'No scope defined'}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {pillar.orientation && (
                  <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                    pillar.orientation === 'external'
                      ? 'bg-indigo-100 text-indigo-700'
                      : 'bg-amber-100 text-amber-700'
                  }`}>
                    {pillar.orientation === 'external' ? 'External' : 'Internal'}
                  </span>
                )}
                <svg
                  className={`w-5 h-5 text-slate-400 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                  fill="none" viewBox="0 0 24 24" stroke="currentColor"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </div>
            </button>

            {/* Expanded content */}
            {isExpanded && (
              <div className="px-5 pb-5 space-y-4 border-t border-slate-200/60">
                {/* Shift Statement */}
                <div className="mt-4 bg-white/60 rounded-xl p-4">
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Shift Statement</p>
                  <p className="text-sm text-slate-800 italic">
                    &ldquo;{pillar.shiftStatement}&rdquo;
                  </p>
                </div>

                {/* Foundation Connection */}
                {pillar.foundationConnection && (
                  <div className="bg-white/60 rounded-xl p-4">
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Foundation Connection</p>
                    <p className="text-sm text-slate-700">{pillar.foundationConnection}</p>
                  </div>
                )}

                {/* SWOT Evidence Grid */}
                <div className="grid grid-cols-2 gap-3">
                  {([
                    { key: 'strengths' as const, label: 'Strengths', color: 'text-emerald-700' },
                    { key: 'weaknesses' as const, label: 'Weaknesses', color: 'text-red-700' },
                    { key: 'opportunities' as const, label: 'Opportunities', color: 'text-blue-700' },
                    { key: 'threats' as const, label: 'Threats', color: 'text-amber-700' },
                  ]).map(({ key, label, color }) => (
                    <div key={key} className="bg-white/60 rounded-xl p-3">
                      <p className={`text-xs font-semibold ${color} mb-1`}>{label} ({pillar.swotEvidence[key].length})</p>
                      {pillar.swotEvidence[key].length > 0 ? (
                        <ul className="space-y-0.5">
                          {pillar.swotEvidence[key].map((item, i) => (
                            <li key={i} className="text-xs text-slate-600 truncate">{item}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-xs text-slate-400 italic">None</p>
                      )}
                    </div>
                  ))}
                </div>

                {/* Action buttons */}
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    onClick={() => handleRemovePillar(pillar.id)}
                    className="px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                  >
                    Remove
                  </button>
                </div>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
