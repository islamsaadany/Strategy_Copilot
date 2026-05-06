'use client'

import { useState, useEffect, useCallback } from 'react'
import { IEMatrixGrid, IEMatrixLegend } from './IEMatrixGrid'
import {
  getZoneDisplayName,
  getZoneColor,
  defaultScoringCriteria,
  defaultMatrixCells,
  getMatrixCell,
  calculateIFE,
  calculateEFE,
} from '@/lib/strategy/corporateStrategyConfig'
import type { MatrixCell } from '@/lib/strategy/corporateStrategyConfig'

// ─── Types ──────────────────────────────────────────────────────────────────

interface ScoreItem {
  item: string
  score: number
  rationale: string
}

interface DetailedScoring {
  strengths: ScoreItem[]
  weaknesses: ScoreItem[]
  opportunities: ScoreItem[]
  threats: ScoreItem[]
}

interface CorporateGuidedData {
  ifeScore: number
  ifeLabel: string
  efeScore: number
  efeLabel: string
  keyInternalDrivers: {
    strengths: string[]
    weaknesses: string[]
  }
  keyExternalDrivers: {
    opportunities: string[]
    threats: string[]
  }
  ieMatrixPosition: string
  ieMatrixZone: string
  strategicImplication: string
  detailedScoring?: DetailedScoring
  // DB-fetched confirmed strategy fields
  selectedZone?: string
  selectedVariation?: string
  tagline?: string
  strategicMindset?: string
  focusAreas?: string[]
  strengthsAvg?: number
  weaknessesAvg?: number
  opportunitiesAvg?: number
  threatsAvg?: number
}

type CorporateTab = 'scoring' | 'results'

interface CorporateGuidedViewProps {
  projectId: string
}

// ─── Score Level Tooltips ────────────────────────────────────────────────────

const scoringLevels = defaultScoringCriteria

function getScoreLevelInfo(section: keyof typeof scoringLevels, score: number) {
  const levels = scoringLevels[section]
  return levels.find(l => l.score === score) || { label: `Score ${score}`, description: '', guidance: '' }
}

// ─── Main Component ─────────────────────────────────────────────────────────

export function CorporateGuidedView({ projectId }: CorporateGuidedViewProps) {
  const [data, setData] = useState<CorporateGuidedData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<CorporateTab>('scoring')

  // Fetch existing confirmed data from DB on mount
  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await fetch(`/api/strategies/corporate/${projectId}`)
        const result = await response.json()
        if (result.success && result.data?.strategy) {
          const s = result.data.strategy
          if (s.ifeScore && s.efeScore) {
            setData(prev => prev || {
              ifeScore: s.ifeScore,
              efeScore: s.efeScore,
              ifeLabel: s.ifeScore >= 3.0 ? 'Strong' : s.ifeScore >= 2.5 ? 'Above Average' : s.ifeScore >= 2.0 ? 'Average' : 'Weak',
              efeLabel: s.efeScore >= 3.0 ? 'Strong' : s.efeScore >= 2.5 ? 'Above Average' : s.efeScore >= 2.0 ? 'Average' : 'Weak',
              keyInternalDrivers: { strengths: [], weaknesses: [] },
              keyExternalDrivers: { opportunities: [], threats: [] },
              ieMatrixPosition: s.selectedVariation || getZoneDisplayName(s.selectedZone || ''),
              ieMatrixZone: s.selectedZone === 'grow_build' ? 'green' : s.selectedZone === 'hold_maintain' ? 'yellow' : 'red',
              strategicImplication: s.strategicMindset || '',
              selectedZone: s.selectedZone,
              selectedVariation: s.selectedVariation,
              tagline: s.tagline,
              strategicMindset: s.strategicMindset,
              focusAreas: s.focusAreas,
              strengthsAvg: s.strengthsAvg,
              weaknessesAvg: s.weaknessesAvg,
              opportunitiesAvg: s.opportunitiesAvg,
              threatsAvg: s.threatsAvg,
              detailedScoring: (s.strengthScores || s.weaknessScores || s.opportunityScores || s.threatScores)
                ? {
                    strengths: (s.strengthScores as ScoreItem[]) || [],
                    weaknesses: (s.weaknessScores as ScoreItem[]) || [],
                    opportunities: (s.opportunityScores as ScoreItem[]) || [],
                    threats: (s.threatScores as ScoreItem[]) || [],
                  }
                : undefined,
            })
            setActiveTab('results')
          }
        }
      } catch (err) {
        console.error('Failed to fetch corporate data:', err)
      } finally {
        setIsLoading(false)
      }
    }
    fetchData()
  }, [projectId])

  // Listen for copilot's one-shot data broadcast (only fires on generate/regenerate)
  const handleCopilotData = useCallback((event: Event) => {
    const detail = (event as CustomEvent).detail
    if (!detail) return
    if (detail.data) {
      setData(detail.data)
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    window.addEventListener('copilot:corporate-update', handleCopilotData)
    return () => window.removeEventListener('copilot:corporate-update', handleCopilotData)
  }, [handleCopilotData])

  // Respond to copilot's one-time score request at confirm time
  useEffect(() => {
    const handleScoreRequest = () => {
      if (!data) return
      window.dispatchEvent(new CustomEvent('tab:corporate-scores', {
        detail: {
          ifeScore: data.ifeScore,
          efeScore: data.efeScore,
          detailedScoring: data.detailedScoring,
        },
      }))
    }
    window.addEventListener('copilot:request-corporate-scores', handleScoreRequest)
    return () => window.removeEventListener('copilot:request-corporate-scores', handleScoreRequest)
  }, [data])

  // Handle score changes from the scoring tab
  const handleScoreChange = useCallback((section: keyof DetailedScoring, index: number, newScore: number) => {
    setData(prev => {
      if (!prev || !prev.detailedScoring) return prev
      const updatedScoring = { ...prev.detailedScoring }
      const updatedItems = [...updatedScoring[section]]
      updatedItems[index] = { ...updatedItems[index], score: newScore }
      updatedScoring[section] = updatedItems

      // Recalculate IFE/EFE scores
      const sAvg = updatedScoring.strengths.length > 0
        ? updatedScoring.strengths.reduce((sum, s) => sum + s.score, 0) / updatedScoring.strengths.length : 0
      const wAvg = updatedScoring.weaknesses.length > 0
        ? updatedScoring.weaknesses.reduce((sum, w) => sum + w.score, 0) / updatedScoring.weaknesses.length : 0
      const oAvg = updatedScoring.opportunities.length > 0
        ? updatedScoring.opportunities.reduce((sum, o) => sum + o.score, 0) / updatedScoring.opportunities.length : 0
      const tAvg = updatedScoring.threats.length > 0
        ? updatedScoring.threats.reduce((sum, t) => sum + t.score, 0) / updatedScoring.threats.length : 0

      const newIfe = calculateIFE(sAvg, wAvg)
      const newEfe = calculateEFE(oAvg, tAvg)

      // Recalculate IE Matrix position and zone from new scores
      const matrixCell = getMatrixCell(newIfe, newEfe, defaultMatrixCells)
      const iePos = calculateIEPosition(newIfe, newEfe)
      const zoneKey = iePos.zone === 'green' ? 'grow_build' : iePos.zone === 'yellow' ? 'hold_maintain' : 'harvest_divest'

      const updated: CorporateGuidedData = {
        ...prev,
        detailedScoring: updatedScoring,
        ifeScore: newIfe,
        efeScore: newEfe,
        strengthsAvg: sAvg,
        weaknessesAvg: wAvg,
        opportunitiesAvg: oAvg,
        threatsAvg: tAvg,
        ieMatrixPosition: matrixCell?.variation || iePos.position,
        ieMatrixZone: iePos.zone,
        selectedZone: zoneKey,
        selectedVariation: matrixCell?.variation || prev.selectedVariation,
        tagline: matrixCell?.tagline || prev.tagline,
        strategicMindset: matrixCell?.strategicMindset || prev.strategicMindset,
        focusAreas: matrixCell?.focusAreas || prev.focusAreas,
      }

      return updated
    })
  }, [])

  if (isLoading && !data) {
    return (
      <div className="flex items-center justify-center py-16">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600"></div>
      </div>
    )
  }

  if (!data) {
    return (
      <EmptyState
        title="Portfolio Strategy"
        description="Your IFE/EFE analysis and IE Matrix position will appear here once the Strategy Copilot analyzes your SWOT data."
      />
    )
  }

  const hasScoring = data.detailedScoring && (
    data.detailedScoring.strengths.length > 0 ||
    data.detailedScoring.weaknesses.length > 0
  )

  const tabs: { id: CorporateTab; label: string; disabled: boolean }[] = [
    { id: 'scoring', label: 'Scoring', disabled: !hasScoring },
    { id: 'results', label: 'Results', disabled: false },
  ]

  return (
    <div className="space-y-0">
      {/* Tab Navigation */}
      <div className="border-b border-gray-200 mb-6">
        <nav className="-mb-px flex space-x-8">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => !tab.disabled && setActiveTab(tab.id)}
              disabled={tab.disabled}
              className={`py-3 px-1 border-b-2 font-medium text-sm whitespace-nowrap transition-colors ${
                activeTab === tab.id
                  ? 'border-indigo-500 text-indigo-600'
                  : tab.disabled
                  ? 'border-transparent text-gray-300 cursor-not-allowed'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === 'scoring' && hasScoring && (
        <ScoringTab data={data} onScoreChange={handleScoreChange} />
      )}
      {activeTab === 'results' && (
        <ResultsTab data={data} />
      )}
    </div>
  )
}

// ─── Scoring Tab ────────────────────────────────────────────────────────────

function ScoringTab({ data, onScoreChange }: { data: CorporateGuidedData; onScoreChange: (section: keyof DetailedScoring, index: number, score: number) => void }) {
  const scoring = data.detailedScoring
  if (!scoring) return null

  const [expandedSections, setExpandedSections] = useState<Set<string>>(
    new Set(['strengths', 'weaknesses', 'opportunities', 'threats'])
  )
  const [activeRationale, setActiveRationale] = useState<Record<string, number | null>>({})

  const toggleSection = (section: string) => {
    setExpandedSections(prev => {
      const next = new Set(prev)
      if (next.has(section)) next.delete(section)
      else next.add(section)
      return next
    })
  }

  const toggleRationale = (sectionKey: string, index: number) => {
    setActiveRationale(prev => ({
      ...prev,
      [sectionKey]: prev[sectionKey] === index ? null : index,
    }))
  }

  const sections: { key: keyof DetailedScoring; label: string; color: string; bgColor: string; items: ScoreItem[] }[] = [
    { key: 'strengths', label: 'Strengths', color: 'text-emerald-700', bgColor: 'bg-emerald-50', items: scoring.strengths },
    { key: 'weaknesses', label: 'Weaknesses', color: 'text-amber-700', bgColor: 'bg-amber-50', items: scoring.weaknesses },
    { key: 'opportunities', label: 'Opportunities', color: 'text-blue-700', bgColor: 'bg-blue-50', items: scoring.opportunities },
    { key: 'threats', label: 'Threats', color: 'text-rose-700', bgColor: 'bg-rose-50', items: scoring.threats },
  ]

  return (
    <div className="space-y-4">
      {sections.map(section => {
        const isExpanded = expandedSections.has(section.key)
        const avg = section.items.length > 0
          ? (section.items.reduce((sum, item) => sum + item.score, 0) / section.items.length).toFixed(2)
          : '0.00'

        return (
          <div key={section.key} className="rounded-xl border border-gray-200">
            <button
              onClick={() => toggleSection(section.key)}
              className={`w-full flex items-center justify-between px-4 py-3 ${section.bgColor} ${isExpanded ? 'rounded-t-xl' : 'rounded-xl'} hover:opacity-90 transition-opacity`}
            >
              <div className="flex items-center gap-3">
                <span className={`text-sm font-bold ${section.color}`}>{section.label}</span>
                <span className="text-xs text-gray-500">{section.items.length} items</span>
              </div>
              <div className="flex items-center gap-3">
                <span className={`text-sm font-bold ${section.color}`}>Avg: {avg}</span>
                <svg
                  className={`w-4 h-4 text-gray-500 transform transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                  fill="none" viewBox="0 0 24 24" stroke="currentColor"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </div>
            </button>

            {isExpanded && (
              <div className="divide-y divide-gray-100">
                {section.items.map((item, i) => {
                  const isRationaleVisible = activeRationale[section.key] === i
                  return (
                    <div key={i} className="px-4 py-3">
                      <div className="flex items-start gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start gap-2">
                            <p className="text-sm text-gray-800 font-medium flex-1">{item.item}</p>
                            {item.rationale && (
                              <button
                                onClick={() => toggleRationale(section.key, i)}
                                className={`flex-shrink-0 p-1 rounded-full transition-colors ${
                                  isRationaleVisible
                                    ? 'bg-blue-100 text-blue-600'
                                    : 'text-gray-400 hover:text-blue-500 hover:bg-blue-50'
                                }`}
                                title="View AI reasoning"
                              >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                              </button>
                            )}
                          </div>
                          {isRationaleVisible && item.rationale && (
                            <div className="mt-2 p-2 bg-blue-50 rounded-lg border border-blue-100">
                              <p className="text-xs font-medium text-blue-700 mb-1">AI Reasoning:</p>
                              <p className="text-sm text-blue-600">{item.rationale}</p>
                            </div>
                          )}
                        </div>
                        {/* Score buttons with hover tooltips */}
                        <div className="flex items-center gap-1 flex-shrink-0">
                          {[1, 2, 3, 4].map(score => {
                            const levelInfo = getScoreLevelInfo(section.key, score)
                            return (
                              <div key={score} className="relative group">
                                <button
                                  onClick={() => onScoreChange(section.key, i, score)}
                                  className={`w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center transition-all duration-200 cursor-pointer ${
                                    item.score === score
                                      ? `${section.bgColor} ${section.color} ring-2 ring-current scale-110`
                                      : 'bg-gray-100 text-gray-400 hover:bg-gray-200 hover:scale-105'
                                  }`}
                                >
                                  {score}
                                </button>
                                {/* Tooltip on hover */}
                                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-52 p-2 bg-gray-900 text-white text-xs rounded-lg shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-[100] pointer-events-none">
                                  <p className="font-semibold mb-0.5">{levelInfo.label}</p>
                                  <p className="text-gray-300">{levelInfo.description}</p>
                                  <div className="absolute bottom-0 left-1/2 -translate-x-1/2 transform translate-y-1/2 rotate-45 w-2 h-2 bg-gray-900"></div>
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

// ─── IE Position Calculator ─────────────────────────────────────────────────

function calculateIEPosition(ife: number, efe: number): { position: string; zone: string; zoneName: string } {
  const ifeLevel = ife >= 3.0 ? 'strong' : ife >= 2.0 ? 'average' : 'weak'
  const efeLevel = efe >= 3.0 ? 'high' : efe >= 2.0 ? 'medium' : 'low'
  const positionMap: Record<string, { position: string; zone: string; zoneName: string }> = {
    'strong-high': { position: 'Zone I — Grow & Build', zone: 'green', zoneName: 'Grow & Build' },
    'average-high': { position: 'Zone II — Grow & Build', zone: 'green', zoneName: 'Grow & Build' },
    'weak-high': { position: 'Zone III — Hold & Maintain', zone: 'yellow', zoneName: 'Hold & Maintain' },
    'strong-medium': { position: 'Zone IV — Grow & Build', zone: 'green', zoneName: 'Grow & Build' },
    'average-medium': { position: 'Zone V — Hold & Maintain', zone: 'yellow', zoneName: 'Hold & Maintain' },
    'weak-medium': { position: 'Zone VI — Harvest or Divest', zone: 'red', zoneName: 'Harvest or Divest' },
    'strong-low': { position: 'Zone VII — Hold & Maintain', zone: 'yellow', zoneName: 'Hold & Maintain' },
    'average-low': { position: 'Zone VIII — Harvest or Divest', zone: 'red', zoneName: 'Harvest or Divest' },
    'weak-low': { position: 'Zone IX — Harvest or Divest', zone: 'red', zoneName: 'Harvest or Divest' },
  }
  return positionMap[`${ifeLevel}-${efeLevel}`] || { position: 'N/A', zone: 'yellow', zoneName: 'N/A' }
}

// ─── Results Tab ────────────────────────────────────────────────────────────

function ResultsTab({ data }: { data: CorporateGuidedData }) {
  const [adjustedIfe, setAdjustedIfe] = useState(data.ifeScore)
  const [adjustedEfe, setAdjustedEfe] = useState(data.efeScore)
  const [isAdjusting, setIsAdjusting] = useState(false)

  // Sync with incoming data changes
  useEffect(() => {
    setAdjustedIfe(data.ifeScore)
    setAdjustedEfe(data.efeScore)
  }, [data.ifeScore, data.efeScore])

  const ieResult = isAdjusting
    ? calculateIEPosition(adjustedIfe, adjustedEfe)
    : { position: data.ieMatrixPosition, zone: data.ieMatrixZone, zoneName: data.ieMatrixPosition }

  const displayIfe = isAdjusting ? adjustedIfe : data.ifeScore
  const displayEfe = isAdjusting ? adjustedEfe : data.efeScore

  // Single source of truth: derive zone from the actual scores via matrix cell lookup
  const currentCell = getMatrixCell(displayIfe, displayEfe, defaultMatrixCells)
  const selectedZone = currentCell?.zone || data.selectedZone || 'hold_maintain'
  const zoneColors = getZoneColor(selectedZone)

  const handleApplyAdjustment = () => {
    // Broadcast adjusted scores to copilot
    window.dispatchEvent(new CustomEvent('tab:corporate-adjust', {
      detail: { ifeScore: adjustedIfe, efeScore: adjustedEfe },
    }))
    setIsAdjusting(false)
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* IE Matrix Card */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">
              Internal-External (IE) Matrix
            </h3>
            {!isAdjusting && (
              <button
                onClick={() => setIsAdjusting(true)}
                className="text-xs font-medium text-indigo-600 hover:text-indigo-700 px-2 py-1 rounded-lg hover:bg-indigo-50 transition-colors"
              >
                Adjust scores
              </button>
            )}
          </div>

          {/* Score Cards / Sliders */}
          {isAdjusting ? (
            <div className="space-y-4 mb-6">
              <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-blue-700">Internal Factor Score (IFE)</span>
                  <span className="text-lg font-bold text-blue-700">{adjustedIfe.toFixed(1)}</span>
                </div>
                <input
                  type="range" min="1.0" max="4.0" step="0.1" value={adjustedIfe}
                  onChange={(e) => setAdjustedIfe(parseFloat(e.target.value))}
                  className="w-full h-2 bg-blue-200 rounded-full appearance-none cursor-pointer accent-blue-600"
                />
                <div className="flex justify-between mt-1">
                  <span className="text-[9px] text-gray-400">1.0 — Weak</span>
                  <span className="text-[9px] text-gray-400">4.0 — Strong</span>
                </div>
              </div>
              <div className="p-3 bg-purple-50 rounded-lg border border-purple-200">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-purple-700">External Factor Score (EFE)</span>
                  <span className="text-lg font-bold text-purple-700">{adjustedEfe.toFixed(1)}</span>
                </div>
                <input
                  type="range" min="1.0" max="4.0" step="0.1" value={adjustedEfe}
                  onChange={(e) => setAdjustedEfe(parseFloat(e.target.value))}
                  className="w-full h-2 bg-purple-200 rounded-full appearance-none cursor-pointer accent-purple-600"
                />
                <div className="flex justify-between mt-1">
                  <span className="text-[9px] text-gray-400">1.0 — Weak</span>
                  <span className="text-[9px] text-gray-400">4.0 — Strong</span>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={handleApplyAdjustment}
                  className="flex-1 px-4 py-2 bg-indigo-600 text-white text-sm font-semibold rounded-lg hover:bg-indigo-700 transition-colors"
                >
                  Apply Changes
                </button>
                <button
                  onClick={() => { setAdjustedIfe(data.ifeScore); setAdjustedEfe(data.efeScore); setIsAdjusting(false) }}
                  className="px-4 py-2 text-gray-500 text-sm font-medium rounded-lg hover:bg-gray-100 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="text-center p-4 bg-blue-50 rounded-lg border border-blue-200">
                <div className="text-xs text-blue-600 uppercase font-medium mb-1">IFE Rating (Internal)</div>
                <div className="text-3xl font-bold text-blue-700">{displayIfe.toFixed(1)}</div>
                {(data.strengthsAvg || data.weaknessesAvg) && (
                  <div className="text-xs text-gray-500 mt-1">
                    S: {(data.strengthsAvg || 0).toFixed(2)} | W: {(data.weaknessesAvg || 0).toFixed(2)}
                  </div>
                )}
              </div>
              <div className="text-center p-4 bg-purple-50 rounded-lg border border-purple-200">
                <div className="text-xs text-purple-600 uppercase font-medium mb-1">EFE Rating (External)</div>
                <div className="text-3xl font-bold text-purple-700">{displayEfe.toFixed(1)}</div>
                {(data.opportunitiesAvg || data.threatsAvg) && (
                  <div className="text-xs text-gray-500 mt-1">
                    O: {(data.opportunitiesAvg || 0).toFixed(2)} | T: {(data.threatsAvg || 0).toFixed(2)}
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="flex justify-center mb-4">
            <IEMatrixGrid
              ifeScore={displayIfe}
              efeScore={displayEfe}
              selectedZone={selectedZone}
              size="md"
            />
          </div>
          <div className="flex justify-center">
            <IEMatrixLegend />
          </div>
        </div>

        {/* Strategic Recommendation — all derived from currentCell (score-based) */}
        <div className={`rounded-xl border-2 p-6 ${zoneColors.bg} ${zoneColors.border}`}>
          <div className="text-xs uppercase font-medium text-gray-500 mb-1">Recommended Strategic Action</div>
          <div className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${zoneColors.bg} ${zoneColors.text} border ${zoneColors.border} mb-4`}>
            {getZoneDisplayName(selectedZone)}
          </div>

          {/* Current Variation Details */}
          <div className="bg-white/60 rounded-lg border border-gray-200/50 p-4 mb-4">
            <h3 className={`text-xl font-bold ${zoneColors.text} mb-1`}>
              {currentCell?.variation || data.selectedVariation || data.ieMatrixPosition}
            </h3>
            {(currentCell?.tagline || data.tagline) && (
              <p className="text-sm text-gray-500 italic mb-3">&ldquo;{currentCell?.tagline || data.tagline}&rdquo;</p>
            )}

            <div className="space-y-3">
              {(currentCell?.strategicMindset || data.strategicMindset || data.strategicImplication) && (
                <div>
                  <h4 className="text-sm font-semibold text-gray-700 mb-1">Strategic Mindset</h4>
                  <p className="text-sm text-gray-600 leading-relaxed">{currentCell?.strategicMindset || data.strategicMindset || data.strategicImplication}</p>
                </div>
              )}

              {((currentCell?.focusAreas || data.focusAreas) && (currentCell?.focusAreas || data.focusAreas)!.length > 0) && (
                <div>
                  <h4 className="text-sm font-semibold text-gray-700 mb-1">Focus Areas</h4>
                  <ul className="space-y-1.5">
                    {(currentCell?.focusAreas || data.focusAreas)!.map((area, index) => (
                      <li key={index} className="flex items-start gap-2 text-sm text-gray-600">
                        <span className={`mt-1.5 w-1.5 h-1.5 rounded-full ${zoneColors.border.replace('border-', 'bg-')} flex-shrink-0`}></span>
                        <span>{area}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>

          {/* Key Drivers */}
          {(data.keyInternalDrivers.strengths.length > 0 || data.keyExternalDrivers.opportunities.length > 0) && (
            <div className="pt-4 border-t border-gray-200/50 space-y-3">
              {data.keyInternalDrivers.strengths.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-emerald-700 mb-1">Top Strengths</p>
                  {data.keyInternalDrivers.strengths.map((s, i) => (
                    <p key={i} className="text-sm text-gray-600 flex items-start gap-1.5 mb-0.5">
                      <span className="text-emerald-500 flex-shrink-0">&#9650;</span> {s}
                    </p>
                  ))}
                </div>
              )}
              {data.keyExternalDrivers.opportunities.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-blue-700 mb-1">Top Opportunities</p>
                  {data.keyExternalDrivers.opportunities.map((o, i) => (
                    <p key={i} className="text-sm text-gray-600 flex items-start gap-1.5 mb-0.5">
                      <span className="text-blue-500 flex-shrink-0">&#9650;</span> {o}
                    </p>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── Sub-Components ─────────────────────────────────────────────────────────

function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center mb-4">
        <svg className="w-8 h-8 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
        </svg>
      </div>
      <h4 className="text-base font-semibold text-gray-800 mb-1">{title}</h4>
      <p className="text-sm text-gray-500 max-w-sm">{description}</p>
    </div>
  )
}
