'use client'

import { useState, useEffect, useCallback } from 'react'

interface TacticWithMeasure {
  title?: string
  tactic: string
  measure: string
}

interface PillarTactics {
  pillarId: string
  pillarName: string
  year1: TacticWithMeasure[]
}

interface PillarsTacticsViewProps {
  projectId: string
  /** Lifted state from PillarsMainView — avoids event timing issues */
  initialData?: PillarTactics[] | null
}

export function PillarsTacticsView({ projectId, initialData }: PillarsTacticsViewProps) {
  const [tacticsData, setTacticsData] = useState<PillarTactics[]>(initialData || [])
  const [isLoading, setIsLoading] = useState(!initialData)

  // Sync initialData prop → state when parent updates it
  useEffect(() => {
    if (initialData && initialData.length > 0) {
      setTacticsData(initialData)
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
        if (json.success && json.data?.latest?.pillars) {
          const pillarsArr = json.data.latest.pillars as any[]
          const tactics: PillarTactics[] = pillarsArr
            .filter((p: any) => p.year1Tactics?.length > 0)
            .map((p: any) => ({
              pillarId: p.id,
              pillarName: p.name,
              year1: p.year1Tactics,
            }))
          if (tactics.length > 0) {
            setTacticsData(tactics)
          }
        }
      } catch (err) {
        console.error('Failed to fetch saved tactics:', err)
      } finally {
        setIsLoading(false)
      }
    }
    fetchSaved()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId])

  // Listen for copilot updates
  const handleCopilotData = useCallback((e: Event) => {
    const detail = (e as CustomEvent).detail
    if (detail?.tactics && Array.isArray(detail.tactics)) {
      setTacticsData(detail.tactics)
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    window.addEventListener('copilot:pillars-tactics-update', handleCopilotData)
    return () => window.removeEventListener('copilot:pillars-tactics-update', handleCopilotData)
  }, [handleCopilotData])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600 mx-auto mb-3" />
          <p className="text-sm text-slate-500">Loading tactics...</p>
        </div>
      </div>
    )
  }

  if (tacticsData.length === 0) {
    return (
      <div className="bg-slate-50 rounded-xl border border-slate-200 p-8 text-center">
        <p className="text-slate-500">Use the copilot to generate Year 1 tactics for your pillars.</p>
      </div>
    )
  }

  // Flatten to rows: { pillar, tactic, measure, isFirst, rowSpan }
  const rows = tacticsData.flatMap((pillar) =>
    (pillar.year1 || []).map((item, i) => ({
      pillarId: pillar.pillarId,
      pillarName: pillar.pillarName,
      title: item.title,
      tactic: item.tactic,
      measure: item.measure,
      isFirst: i === 0,
      rowSpan: i === 0 ? (pillar.year1 || []).length : 0,
    }))
  )

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-600">
          {rows.length} Year 1 tactics across {tacticsData.length} pillars
        </p>
        <span className="text-xs font-semibold px-2 py-1 rounded-full bg-blue-100 text-blue-700">Year 1</span>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              <th className="text-left px-5 py-3 text-xs font-bold text-slate-600 uppercase tracking-wider w-[22%]">Pillar</th>
              <th className="text-left px-5 py-3 text-xs font-bold text-slate-600 uppercase tracking-wider border-l border-slate-200 w-[46%]">Tactic</th>
              <th className="text-left px-5 py-3 text-xs font-bold text-slate-600 uppercase tracking-wider border-l border-slate-200 w-[32%]">Measure</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((row, i) => (
              <tr key={`${row.pillarId}-${i}`} className="hover:bg-slate-50 transition-colors">
                {/* Pillar cell — only rendered for first tactic of each pillar */}
                {row.isFirst && (
                  <td
                    rowSpan={row.rowSpan}
                    className="px-5 py-4 align-top font-semibold text-slate-900 border-r border-slate-100 bg-slate-50/40"
                  >
                    {row.pillarName}
                  </td>
                )}
                {/* Tactic */}
                <td className="px-5 py-4 align-top border-l border-slate-100 text-slate-700 leading-relaxed">
                  {row.title && (
                    <p className="font-semibold text-slate-900 mb-0.5">{row.title}</p>
                  )}
                  <p className="text-slate-600 text-sm">{row.tactic}</p>
                </td>
                {/* Measure */}
                <td className="px-5 py-4 align-top border-l border-slate-100">
                  {row.measure ? (
                    <div className="flex items-start gap-1.5">
                      <svg className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                      </svg>
                      <span className="text-emerald-700 font-medium text-xs leading-relaxed">{row.measure}</span>
                    </div>
                  ) : (
                    <span className="text-slate-400">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
