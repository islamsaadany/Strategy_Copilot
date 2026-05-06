'use client'

import { useState, useEffect, useCallback } from 'react'

// ─── Types ──────────────────────────────────────────────────────────────────

interface DirectionItem {
  id: string
  name: string
  description: string
  category: string
  recommended: boolean
  reason?: string
}

interface DirectionCase {
  directionId: string
  factorsFor: string[]
  factorsAgainst: string[]
  costOfLostOpportunity: string
}

interface DirectionRanking {
  directionId: string
  score: number
  urgency: number
  importance: number
  ease: number
  rationale: string
}

interface YearPlan {
  year1: { title: string; directions: { directionId: string; score: number; tactics: string[] }[] }
  year2: { title: string; directions: { directionId: string; score: number; tactics: string[] }[] }
  year3: { title: string; directions: { directionId: string; score: number; tactics: string[] }[] }
}

interface ThemesData {
  year1?: { theme: string; directions: { directionId: string; tactics: string[]; targets: string[] }[] }
  year2?: { theme: string; directions: { directionId: string; tactics: string[]; targets: string[] }[] }
  year3?: { theme: string; directions: { directionId: string; tactics: string[]; targets: string[] }[] }
}

type GuidedTab = 'directions' | 'scoring' | 'mapping' | 'themes'

interface DirectionalGuidedViewProps {
  projectId: string
}

// ─── Main Component ─────────────────────────────────────────────────────────

export function DirectionalGuidedView({ projectId }: DirectionalGuidedViewProps) {
  const [activeTab, setActiveTab] = useState<GuidedTab>('directions')
  const [directions, setDirections] = useState<DirectionItem[]>([])
  const [cases, setCases] = useState<DirectionCase[]>([])
  const [rankings, setRankings] = useState<DirectionRanking[]>([])
  const [yearPlan, setYearPlan] = useState<YearPlan | null>(null)
  const [themesData, setThemesData] = useState<ThemesData | null>(null)
  const [removedIds, setRemovedIds] = useState<Set<string>>(new Set())
  const [isLoading, setIsLoading] = useState(true)

  // Fetch saved data from DB on mount
  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await fetch(`/api/strategies/directional/${projectId}`)
        const data = await response.json()
        if (data.success && data.data.strategy) {
          const strategy = data.data.strategy
          if (Array.isArray(strategy.directions) && strategy.directions.length > 0) {
            setDirections(strategy.directions)
          }
          if (Array.isArray(strategy.cases) && strategy.cases.length > 0) {
            setCases(strategy.cases)
          }
          if (Array.isArray(strategy.scores) && strategy.scores.length > 0) {
            setRankings(strategy.scores)
          }
          if (strategy.yearDistribution) {
            setYearPlan(strategy.yearDistribution)
          }
          if (strategy.themes) {
            setThemesData(strategy.themes)
          }
          // Restore removed set from selectedForMapping
          if (Array.isArray(strategy.selectedForMapping) && Array.isArray(strategy.directions)) {
            const selectedSet = new Set<string>(strategy.selectedForMapping)
            const newRemoved = new Set<string>()
            strategy.directions.forEach((d: DirectionItem) => {
              if (!selectedSet.has(d.id)) newRemoved.add(d.id)
            })
            setRemovedIds(newRemoved)
          }

          // Set active tab to the most advanced completed phase
          if (strategy.themes) {
            setActiveTab('themes')
          } else if (strategy.yearDistribution) {
            setActiveTab('mapping')
          } else if (Array.isArray(strategy.scores) && strategy.scores.length > 0) {
            setActiveTab('scoring')
          }
        }
      } catch (err) {
        console.error('Failed to fetch directional data:', err)
      } finally {
        setIsLoading(false)
      }
    }
    fetchData()
  }, [projectId])

  // Listen for copilot events for real-time data updates
  const handleCopilotData = useCallback((event: Event) => {
    const detail = (event as CustomEvent).detail
    if (!detail) return

    if (detail.directions) setDirections(detail.directions)
    if (detail.cases) setCases(detail.cases)
    if (detail.rankings) setRankings(detail.rankings)
    if (detail.yearPlan) setYearPlan(detail.yearPlan)
    if (detail.themesData) setThemesData(detail.themesData)
    if (detail.activeTab) setActiveTab(detail.activeTab as GuidedTab)
    // Sync removed set with copilot's selectedDirections
    if (detail.selectedIds && detail.directions) {
      const selectedSet = new Set<string>(detail.selectedIds)
      const newRemoved = new Set<string>()
      detail.directions.forEach((d: DirectionItem) => {
        if (!selectedSet.has(d.id)) newRemoved.add(d.id)
      })
      setRemovedIds(newRemoved)
    }
  }, [])

  useEffect(() => {
    window.addEventListener('copilot:directional-update', handleCopilotData)
    return () => window.removeEventListener('copilot:directional-update', handleCopilotData)
  }, [handleCopilotData])

  // Broadcast selection changes to copilot
  const handleToggleDirection = (dirId: string) => {
    setRemovedIds(prev => {
      const next = new Set(prev)
      if (next.has(dirId)) next.delete(dirId)
      else next.add(dirId)
      // Broadcast selected IDs to copilot
      const selectedIds = directions.filter(d => !next.has(d.id)).map(d => d.id)
      window.dispatchEvent(new CustomEvent('tab:directional-selection', {
        detail: { selectedIds },
      }))
      return next
    })
  }

  // Broadcast score edits to copilot
  const handleScoreEdit = (dirId: string, field: 'urgency' | 'importance' | 'ease', value: number) => {
    setRankings(prev => {
      const updated = prev.map(r => {
        if (r.directionId !== dirId) return r
        const newR = { ...r, [field]: value }
        newR.score = Math.round(newR.urgency * newR.importance * newR.ease)
        return newR
      })
      window.dispatchEvent(new CustomEvent('tab:directional-scores', {
        detail: { rankings: updated },
      }))
      return updated
    })
  }

  // Tab locking: each tab unlocks only when the previous step has data
  const isTabUnlocked = (tab: GuidedTab): boolean => {
    switch (tab) {
      case 'directions': return true
      case 'scoring': return directions.length > 0
      case 'mapping': return rankings.length > 0
      case 'themes': return yearPlan !== null
    }
  }

  const tabs: { id: GuidedTab; label: string; count?: number; locked: boolean }[] = [
    { id: 'directions', label: 'Directions', count: directions.length, locked: false },
    { id: 'scoring', label: 'Scoring', count: rankings.length, locked: !isTabUnlocked('scoring') },
    { id: 'mapping', label: 'Years Allocation', count: yearPlan ? 1 : 0, locked: !isTabUnlocked('mapping') },
    { id: 'themes', label: 'Themes & Tactics', count: themesData ? 1 : 0, locked: !isTabUnlocked('themes') },
  ]

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Tab Navigation */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-6">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => !tab.locked && setActiveTab(tab.id)}
              disabled={tab.locked}
              className={`py-3 px-1 border-b-2 font-medium text-sm transition-colors ${
                activeTab === tab.id
                  ? 'border-indigo-500 text-indigo-600'
                  : tab.locked
                  ? 'border-transparent text-gray-300 cursor-not-allowed'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <div className="flex items-center gap-2">
                {tab.locked && (
                  <svg className="w-3.5 h-3.5 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                )}
                {tab.label}
                {!tab.locked && tab.count !== undefined && tab.count > 0 && (
                  <span className={`text-xs px-1.5 py-0.5 rounded-full ${
                    activeTab === tab.id
                      ? 'bg-indigo-100 text-indigo-600'
                      : 'bg-gray-100 text-gray-500'
                  }`}>
                    {tab.count}
                  </span>
                )}
              </div>
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === 'directions' && (
        <DirectionsTab directions={directions} cases={cases} removedIds={removedIds} onToggle={handleToggleDirection} />
      )}
      {activeTab === 'scoring' && (
        <ScoringTab directions={directions} rankings={rankings} onScoreEdit={handleScoreEdit} />
      )}
      {activeTab === 'mapping' && (
        <MappingTab directions={directions} yearPlan={yearPlan} rankings={rankings} onYearPlanChange={setYearPlan} />
      )}
      {activeTab === 'themes' && (
        <ThemesTab directions={directions} themesData={themesData} />
      )}
    </div>
  )
}

// ─── Directions Tab ─────────────────────────────────────────────────────────

function DirectionsTab({
  directions, cases, removedIds, onToggle,
}: {
  directions: DirectionItem[]; cases: DirectionCase[]; removedIds: Set<string>; onToggle: (id: string) => void
}) {
  const [expandedCases, setExpandedCases] = useState<Set<string>>(new Set())

  const toggleCase = (dirId: string) => {
    setExpandedCases(prev => {
      const next = new Set(prev)
      if (next.has(dirId)) next.delete(dirId)
      else next.add(dirId)
      return next
    })
  }

  if (directions.length === 0) {
    return (
      <EmptyState
        icon="compass"
        title="Strategic Directions"
        description="Strategic directions will appear here once the Copilot identifies them."
      />
    )
  }

  const categories = ['Growth', 'Integration', 'Defensive']
  const keptCount = directions.filter(d => !removedIds.has(d.id)).length

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Strategic Directions</h3>
          <p className="text-sm text-gray-500">
            {keptCount} of {directions.length} directions selected
          </p>
        </div>
        <span className="text-xs font-semibold px-3 py-1 bg-indigo-100 text-indigo-700 rounded-full">
          Toggle to keep/remove
        </span>
      </div>

      {categories.map(cat => {
        const catDirs = directions.filter(d => d.category === cat)
        if (catDirs.length === 0) return null

        return (
          <div key={cat}>
            <h4 className="text-sm font-bold text-gray-700 uppercase tracking-wider mb-3 flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full ${
                cat === 'Growth' ? 'bg-emerald-500' : cat === 'Integration' ? 'bg-blue-500' : 'bg-amber-500'
              }`} />
              {cat} Directions
            </h4>
            <div className="space-y-3">
              {catDirs.map(dir => {
                const dirCase = cases.find(c => c.directionId === dir.id)
                const isRemoved = removedIds.has(dir.id)
                const isCaseExpanded = expandedCases.has(dir.id)
                return (
                  <div
                    key={dir.id}
                    className={`rounded-lg border p-4 transition-all ${
                      isRemoved
                        ? 'border-gray-200 bg-gray-50 opacity-60'
                        : dir.recommended
                        ? 'border-emerald-200 bg-emerald-50/30'
                        : 'border-gray-200 bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between mb-1">
                      <div className="flex items-center gap-2 flex-1 min-w-0">
                        <h5 className={`font-semibold ${isRemoved ? 'text-gray-400 line-through' : 'text-gray-900'}`}>
                          {dir.name}
                        </h5>
                        {dir.recommended && !isRemoved && (
                          <span className="text-[10px] font-bold px-2 py-0.5 bg-emerald-100 text-emerald-700 rounded-full flex-shrink-0">
                            Recommended
                          </span>
                        )}
                      </div>
                      <button
                        onClick={() => onToggle(dir.id)}
                        className={`ml-3 px-3 py-1 text-xs font-semibold rounded-full transition-colors flex-shrink-0 ${
                          isRemoved
                            ? 'bg-gray-200 text-gray-500 hover:bg-indigo-100 hover:text-indigo-600'
                            : 'bg-emerald-100 text-emerald-700 hover:bg-red-100 hover:text-red-600'
                        }`}
                      >
                        {isRemoved ? 'Restore' : 'Keep'}
                      </button>
                    </div>
                    {!isRemoved && (
                      <>
                        <p className="text-sm text-gray-600 mb-2">{dir.description}</p>
                        {dir.reason && !dir.recommended && (
                          <p className="text-xs text-amber-600 italic mb-2">{dir.reason}</p>
                        )}
                        {/* Why? pill — collapsed case */}
                        {dirCase && (
                          <div className="mt-2">
                            <button
                              onClick={() => toggleCase(dir.id)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-full transition-colors ${
                                isCaseExpanded
                                  ? 'bg-indigo-100 text-indigo-700'
                                  : 'bg-gray-100 text-gray-500 hover:bg-indigo-50 hover:text-indigo-600'
                              }`}
                            >
                              <svg className={`w-3 h-3 transition-transform ${isCaseExpanded ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                              </svg>
                              Why?
                            </button>
                            {isCaseExpanded && (
                              <div className="mt-2 pt-2 border-t border-gray-100 grid grid-cols-1 md:grid-cols-3 gap-3">
                                {dirCase.factorsFor?.length > 0 && (
                                  <div>
                                    <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 mb-1">Factors For</p>
                                    {dirCase.factorsFor.map((f, i) => (
                                      <p key={i} className="text-xs text-emerald-800 leading-relaxed">&bull; {f}</p>
                                    ))}
                                  </div>
                                )}
                                {dirCase.factorsAgainst?.length > 0 && (
                                  <div>
                                    <p className="text-[10px] font-bold uppercase tracking-wider text-red-700 mb-1">Factors Against</p>
                                    {dirCase.factorsAgainst.map((f, i) => (
                                      <p key={i} className="text-xs text-red-800 leading-relaxed">&bull; {f}</p>
                                    ))}
                                  </div>
                                )}
                                {dirCase.costOfLostOpportunity && (
                                  <div>
                                    <p className="text-[10px] font-bold uppercase tracking-wider text-amber-700 mb-1">Cost of Lost Opportunity</p>
                                    <p className="text-xs text-amber-800 leading-relaxed">{dirCase.costOfLostOpportunity}</p>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )
      })}
    </div>
  )
}

// ─── Scoring Tab ────────────────────────────────────────────────────────────

function ScoringTab({
  directions, rankings, onScoreEdit,
}: {
  directions: DirectionItem[]; rankings: DirectionRanking[]; onScoreEdit: (dirId: string, field: 'urgency' | 'importance' | 'ease', value: number) => void
}) {
  if (rankings.length === 0) {
    return (
      <EmptyState
        icon="chart"
        title="Priority Scoring"
        description="Scoring results will appear here once the Copilot prioritizes your directions."
      />
    )
  }

  const sorted = [...rankings].sort((a, b) => b.score - a.score)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Priority Scoring</h3>
          <p className="text-sm text-gray-500">Click score badges to edit. Directions scored by Urgency, Importance, and Ease.</p>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-gray-50">
              <th className="text-left p-3 border-b font-medium text-gray-700 w-10">#</th>
              <th className="text-left p-3 border-b font-medium text-gray-700">Direction</th>
              <th className="text-center p-3 border-b font-medium text-amber-700 w-28">Urgency</th>
              <th className="text-center p-3 border-b font-medium text-blue-700 w-28">Importance</th>
              <th className="text-center p-3 border-b font-medium text-green-700 w-28">Ease</th>
              <th className="text-center p-3 border-b font-medium text-gray-700 w-20">Score</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((rank, idx) => {
              const dirName = directions.find(d => d.id === rank.directionId)?.name || rank.directionId
              const scoreColor = rank.score >= 60 ? 'text-emerald-600' : rank.score >= 30 ? 'text-amber-600' : 'text-red-500'

              return (
                <tr key={rank.directionId} className="border-b hover:bg-gray-50">
                  <td className="p-3">
                    <span className={`inline-flex items-center justify-center w-7 h-7 rounded-full text-xs font-bold ${
                      idx < 3 ? 'bg-emerald-500 text-white' : 'bg-gray-200 text-gray-600'
                    }`}>{idx + 1}</span>
                  </td>
                  <td className="p-3">
                    <div className="font-medium text-gray-900">{dirName}</div>
                    {rank.rationale && (
                      <p className="text-xs text-gray-500 mt-0.5 line-clamp-1">{rank.rationale}</p>
                    )}
                  </td>
                  <td className="p-3 text-center">
                    <EditableScoreBadge value={rank.urgency} color="amber" onChange={(v) => onScoreEdit(rank.directionId, 'urgency', v)} />
                  </td>
                  <td className="p-3 text-center">
                    <EditableScoreBadge value={rank.importance} color="blue" onChange={(v) => onScoreEdit(rank.directionId, 'importance', v)} />
                  </td>
                  <td className="p-3 text-center">
                    <EditableScoreBadge value={rank.ease} color="green" onChange={(v) => onScoreEdit(rank.directionId, 'ease', v)} />
                  </td>
                  <td className="p-3 text-center">
                    <span className={`text-lg font-bold ${scoreColor}`}>{rank.score}</span>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <p className="text-xs text-gray-400 text-center">
        Score = (Urgency &times; 35% + Importance &times; 40% + Ease &times; 25%) &times; 20
      </p>
    </div>
  )
}

function EditableScoreBadge({ value, color, onChange }: { value: number; color: 'amber' | 'blue' | 'green'; onChange: (v: number) => void }) {
  const colors = {
    amber: 'bg-amber-500',
    blue: 'bg-blue-500',
    green: 'bg-green-500',
  }
  const hoverColors = {
    amber: 'hover:bg-amber-200',
    blue: 'hover:bg-blue-200',
    green: 'hover:bg-green-200',
  }

  return (
    <div className="flex gap-0.5 justify-center">
      {[1, 2, 3, 4, 5].map(v => (
        <button
          key={v}
          onClick={() => onChange(v)}
          className={`w-5 h-5 rounded text-[9px] font-bold inline-flex items-center justify-center cursor-pointer transition-colors ${
            v <= value ? `${colors[color]} text-white` : `bg-gray-100 text-gray-400 ${hoverColors[color]}`
          }`}
        >{v}</button>
      ))}
    </div>
  )
}

// ─── Mapping Tab ────────────────────────────────────────────────────────────

function MappingTab({
  directions,
  yearPlan,
  rankings,
  onYearPlanChange,
}: {
  directions: DirectionItem[]
  yearPlan: YearPlan | null
  rankings: DirectionRanking[]
  onYearPlanChange: (yp: YearPlan) => void
}) {
  if (!yearPlan) {
    return (
      <EmptyState
        icon="calendar"
        title="Years Allocation"
        description="The year-over-year allocation will appear here once the Copilot maps your directions."
      />
    )
  }

  // Build direction → year set from yearPlan
  const allYears = [
    { data: yearPlan.year1, num: 1 },
    { data: yearPlan.year2, num: 2 },
    { data: yearPlan.year3, num: 3 },
  ]
  const dirYearMap: Record<string, Set<number>> = {}
  const dirScoreMap: Record<string, number> = {}
  const allDirIds: string[] = []
  allYears.forEach(({ data, num }) => {
    data.directions.forEach(dir => {
      if (!dirYearMap[dir.directionId]) {
        dirYearMap[dir.directionId] = new Set()
        allDirIds.push(dir.directionId)
      }
      dirYearMap[dir.directionId].add(num)
      dirScoreMap[dir.directionId] = dir.score
    })
  })

  // Also include directions from rankings that might not be in yearPlan yet
  for (const r of rankings) {
    if (!dirYearMap[r.directionId]) {
      dirYearMap[r.directionId] = new Set()
      allDirIds.push(r.directionId)
      dirScoreMap[r.directionId] = r.score
    }
  }

  // Toggle a year for a direction and broadcast
  const handleToggleYear = (dirId: string, year: number) => {
    const currentYears = dirYearMap[dirId] || new Set<number>()
    const newYears = new Set(currentYears)

    if (newYears.has(year)) {
      // Don't allow removing the last year
      if (newYears.size <= 1) return
      newYears.delete(year)
    } else {
      newYears.add(year)
    }

    // Rebuild yearPlan from the updated map
    const updatedDirYearMap = { ...dirYearMap, [dirId]: newYears }
    const updated: YearPlan = {
      year1: { title: yearPlan.year1.title, directions: [] },
      year2: { title: yearPlan.year2.title, directions: [] },
      year3: { title: yearPlan.year3.title, directions: [] },
    }

    for (const id of allDirIds) {
      const years = updatedDirYearMap[id] || new Set<number>()
      const score = dirScoreMap[id] || 0
      for (const y of [1, 2, 3]) {
        if (years.has(y)) {
          const key = `year${y}` as 'year1' | 'year2' | 'year3'
          updated[key].directions.push({ directionId: id, score, tactics: [] })
        }
      }
    }

    onYearPlanChange(updated)
    window.dispatchEvent(new CustomEvent('tab:directional-yearplan', {
      detail: { yearPlan: updated },
    }))
  }

  // Count active years per direction for summary row
  const yearCounts = [1, 2, 3].map(y => {
    let count = 0
    for (const id of allDirIds) {
      if ((dirYearMap[id] || new Set()).has(y)) count++
    }
    return count
  })

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-gray-900">3-Year Allocation</h3>
        <p className="text-sm text-gray-500">Click X marks to adjust which years each direction is active</p>
      </div>

      <div className="overflow-x-auto rounded-lg border border-gray-200">
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-gray-50">
              <th className="text-left p-3 border-b border-gray-200 font-semibold text-gray-700 text-sm">Strategic Direction</th>
              <th className="text-center p-3 border-b border-gray-200 font-semibold text-indigo-700 text-sm w-20">Year 1</th>
              <th className="text-center p-3 border-b border-gray-200 font-semibold text-violet-700 text-sm w-20">Year 2</th>
              <th className="text-center p-3 border-b border-gray-200 font-semibold text-amber-700 text-sm w-20">Year 3</th>
              <th className="text-center p-3 border-b border-gray-200 font-semibold text-gray-600 text-sm w-16">Score</th>
            </tr>
          </thead>
          <tbody>
            {allDirIds.map(dirId => {
              const dir = directions.find(d => d.id === dirId)
              const dirName = dir?.name || dirId
              const years = dirYearMap[dirId] || new Set()
              const score = dirScoreMap[dirId] || 0
              return (
                <tr key={dirId} className="border-b border-gray-100 last:border-b-0 hover:bg-gray-50/50 transition-colors">
                  <td className="p-3">
                    <span className="font-medium text-gray-900 text-sm">{dirName}</span>
                  </td>
                  {[1, 2, 3].map(y => {
                    const active = years.has(y)
                    return (
                      <td key={y} className="p-3 text-center">
                        <button
                          onClick={() => handleToggleYear(dirId, y)}
                          className={`inline-flex items-center justify-center w-8 h-8 rounded-md text-sm font-bold transition-all ${
                            active
                              ? y === 1
                                ? 'bg-indigo-100 text-indigo-700 border border-indigo-300 hover:bg-indigo-200'
                                : y === 2
                                ? 'bg-violet-100 text-violet-700 border border-violet-300 hover:bg-violet-200'
                                : 'bg-amber-100 text-amber-700 border border-amber-300 hover:bg-amber-200'
                              : 'bg-gray-50 text-gray-300 border border-gray-200 hover:bg-gray-100 hover:text-gray-400'
                          }`}
                          title={active ? `Remove from Year ${y}` : `Add to Year ${y}`}
                        >
                          {active ? 'X' : ''}
                        </button>
                      </td>
                    )
                  })}
                  <td className="p-3 text-center">
                    <span className="text-sm font-bold text-gray-700">{score}</span>
                  </td>
                </tr>
              )
            })}
          </tbody>
          <tfoot>
            <tr className="bg-gray-50">
              <td className="p-3 text-sm font-semibold text-gray-600">Total Directions</td>
              {yearCounts.map((count, i) => (
                <td key={i} className="p-3 text-center text-sm font-bold text-gray-600">{count}</td>
              ))}
              <td className="p-3"></td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  )
}

// ─── Themes Tab ─────────────────────────────────────────────────────────────

function ThemesTab({ directions, themesData }: { directions: DirectionItem[]; themesData: ThemesData | null }) {
  if (!themesData) {
    return (
      <EmptyState
        icon="star"
        title="Themes & Tactics"
        description="Yearly themes and tactics will appear here once the Copilot generates them from your roadmap."
      />
    )
  }

  const years = [
    { key: 'year1' as const, num: 1 },
    { key: 'year2' as const, num: 2 },
    { key: 'year3' as const, num: 3 },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-gray-900">Themes & Tactics</h3>
        <p className="text-sm text-gray-500">Each year has a strategic theme with specific tactics and targets for each direction</p>
      </div>

      <div className="space-y-4">
        {years.map(({ key, num }) => {
          const yearData = themesData[key]
          if (!yearData) return null

          return (
            <div key={key} className="rounded-lg border border-gray-200 overflow-hidden">
              <div className={`px-4 py-3 flex items-center gap-3 ${
                num === 1 ? 'bg-indigo-50 border-b border-indigo-100' :
                num === 2 ? 'bg-violet-50 border-b border-violet-100' :
                'bg-gray-50 border-b border-gray-100'
              }`}>
                <span className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold text-white ${
                  num === 1 ? 'bg-indigo-600' : num === 2 ? 'bg-violet-500' : 'bg-gray-400'
                }`}>{num}</span>
                <div>
                  <p className="text-sm font-bold text-gray-800">Year {num}</p>
                  {yearData.theme && (
                    <p className="text-xs text-gray-500">{yearData.theme}</p>
                  )}
                </div>
              </div>

              {yearData.directions?.length > 0 ? (
                <div className="divide-y divide-gray-100">
                  {yearData.directions.map((yd: any) => {
                    const dirName = directions.find(d => d.id === yd.directionId)?.name || yd.directionId
                    return (
                      <div key={yd.directionId} className="px-4 py-3">
                        <p className="font-medium text-gray-900 mb-2">{dirName}</p>
                        {yd.tactics?.length > 0 && (
                          <div className="mb-2">
                            <p className="text-xs font-bold text-blue-700 mb-1">Tactics</p>
                            <div className="space-y-0.5 ml-1">
                              {yd.tactics.map((t: string, i: number) => (
                                <p key={i} className="text-sm text-gray-600">&bull; {t}</p>
                              ))}
                            </div>
                          </div>
                        )}
                        {yd.targets?.length > 0 && (
                          <div>
                            <p className="text-xs font-bold text-emerald-700 mb-1">Targets</p>
                            <div className="space-y-0.5 ml-1">
                              {yd.targets.map((t: string, i: number) => (
                                <p key={i} className="text-sm text-gray-600">&bull; {t}</p>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              ) : (
                <p className="px-4 py-3 text-sm text-gray-400 italic">No directions in this year</p>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ─── Empty State ────────────────────────────────────────────────────────────

function EmptyState({ icon, title, description }: { icon: 'compass' | 'chart' | 'calendar' | 'star'; title: string; description: string }) {
  const icons = {
    compass: (
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
    ),
    chart: (
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
    ),
    calendar: (
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
    ),
    star: (
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
    ),
  }

  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center mb-4">
        <svg className="w-8 h-8 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          {icons[icon]}
        </svg>
      </div>
      <h4 className="text-base font-semibold text-gray-800 mb-1">{title}</h4>
      <p className="text-sm text-gray-500 max-w-sm">{description}</p>
    </div>
  )
}
