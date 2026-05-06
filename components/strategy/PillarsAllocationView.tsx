'use client'

import { useState, useEffect, useCallback } from 'react'

interface PillarThemes {
  pillarId: string
  pillarName: string
  // string[] = new format (2-3 bullets); string = legacy backward compat
  themes: { year1: string | string[]; year2: string | string[]; year3: string | string[] }
}

interface AllocationData {
  pillarAllocations: PillarThemes[]
  yearSummaries?: { year1: string; year2: string; year3: string }
}

interface PillarsAllocationViewProps {
  projectId: string
  /** Lifted state from PillarsMainView — avoids event timing issues */
  initialData?: AllocationData | null
}

const YEAR_CONFIG = [
  { key: 'year1' as const, label: 'Year 1', sub: 'Establish & Build', bg: 'bg-blue-50', border: 'border-blue-200', text: 'text-blue-800', badge: 'bg-blue-100 text-blue-700', bullet: 'bg-blue-400' },
  { key: 'year2' as const, label: 'Year 2', sub: 'Scale & Grow', bg: 'bg-emerald-50', border: 'border-emerald-200', text: 'text-emerald-800', badge: 'bg-emerald-100 text-emerald-700', bullet: 'bg-emerald-400' },
  { key: 'year3' as const, label: 'Year 3', sub: 'Optimize & Lead', bg: 'bg-purple-50', border: 'border-purple-200', text: 'text-purple-800', badge: 'bg-purple-100 text-purple-700', bullet: 'bg-purple-400' },
]

/** Normalize a theme value (string or string[]) to an array of bullet strings */
function toThemeBullets(val: string | string[]): string[] {
  if (Array.isArray(val)) return val.filter(Boolean)
  if (val) return [val]
  return []
}

export function PillarsAllocationView({ projectId, initialData }: PillarsAllocationViewProps) {
  const [data, setData] = useState<AllocationData | null>(initialData || null)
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
        if (json.success && json.data?.latest) {
          const latest = json.data.latest
          // Reconstruct from pillars[].yearThemes (where data is actually saved)
          if (latest.pillars && Array.isArray(latest.pillars)) {
            const pillarsArr = latest.pillars as any[]
            const allocations = pillarsArr
              .filter((p: any) => p.yearThemes)
              .map((p: any) => ({ pillarId: p.id, pillarName: p.name, themes: p.yearThemes }))
            if (allocations.length > 0) {
              setData({ pillarAllocations: allocations })
            }
          }
        }
      } catch (err) {
        console.error('Failed to fetch saved allocation:', err)
      } finally {
        setIsLoading(false)
      }
    }
    fetchSaved()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId])

  // Listen for copilot updates (fires on load and on confirm)
  const handleCopilotData = useCallback((e: Event) => {
    const detail = (e as CustomEvent).detail
    if (detail?.pillarAllocations) {
      setData(detail as AllocationData)
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    window.addEventListener('copilot:pillars-allocation-update', handleCopilotData)
    return () => window.removeEventListener('copilot:pillars-allocation-update', handleCopilotData)
  }, [handleCopilotData])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600 mx-auto mb-3" />
          <p className="text-sm text-slate-500">Loading 3-year themes...</p>
        </div>
      </div>
    )
  }

  if (!data || data.pillarAllocations.length === 0) {
    return (
      <div className="bg-slate-50 rounded-xl border border-slate-200 p-8 text-center">
        <p className="text-slate-500">Use the copilot to set 3-year directional themes for your pillars.</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Year summary banners */}
      {data.yearSummaries && (
        <div className="grid grid-cols-3 gap-4">
          {YEAR_CONFIG.map(({ key, label, sub, bg, border, text, badge }) => (
            <div key={key} className={`${bg} ${border} border rounded-xl p-4`}>
              <div className="flex items-center gap-2 mb-1.5">
                <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${badge}`}>{label}</span>
                <span className="text-xs text-slate-500">{sub}</span>
              </div>
              <p className={`text-sm font-medium ${text} leading-snug`}>{data.yearSummaries![key]}</p>
            </div>
          ))}
        </div>
      )}

      {/* Allocation table: rows = pillars, cols = Year 1 / Year 2 / Year 3 */}
      <div className="overflow-hidden rounded-2xl border border-slate-200">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className="text-left px-5 py-3 bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600 uppercase tracking-wider w-[20%]">
                Pillar
              </th>
              {YEAR_CONFIG.map(({ key, label, sub, bg, badge }) => (
                <th key={key} className={`px-5 py-3 border-b border-l border-slate-200 text-left ${bg} w-[26.7%]`}>
                  <div className="flex items-center gap-2">
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${badge}`}>{label}</span>
                    <span className="text-xs text-slate-400">{sub}</span>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.pillarAllocations.map((pillar, idx) => (
              <tr key={pillar.pillarId} className={`${idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/60'} hover:bg-slate-50 transition-colors`}>
                {/* Pillar name */}
                <td className="px-5 py-4 border-b border-slate-100 align-top">
                  <div className="flex items-start gap-2.5">
                    <span className="w-6 h-6 rounded-lg bg-slate-200 text-slate-700 text-xs font-bold flex items-center justify-center flex-shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <p className="text-sm font-bold text-slate-900 leading-snug">{pillar.pillarName}</p>
                  </div>
                </td>
                {/* Year themes as bullet points */}
                {YEAR_CONFIG.map(({ key, text, bullet }) => {
                  const bullets = toThemeBullets(pillar.themes[key])
                  return (
                    <td key={key} className="px-5 py-4 border-b border-l border-slate-100 align-top">
                      {bullets.length > 0 ? (
                        <ul className="space-y-1.5">
                          {bullets.map((b, bi) => (
                            <li key={bi} className="flex items-start gap-2">
                              <span className={`w-1.5 h-1.5 rounded-full ${bullet} flex-shrink-0 mt-1.5`} />
                              <span className={`text-sm leading-relaxed ${text}`}>{b}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <span className="text-slate-400 text-sm">—</span>
                      )}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
