'use client'

import { useState, useEffect, useCallback } from 'react'
import {
  externalFactors,
  internalFactors,
  disciplineInfo,
  initializeSelections,
  cycleSelection,
  calculateTotalsFromSelections,
  getDirection,
  getGap,
  getZone,
  getZoneExplanation,
  formatDirections,
  checkAlignment,
  getAlignmentMessage,
  type Factor,
  type DisciplineKey,
  type SelectionValue,
  type SelectionsState,
  type DisciplineTotals,
} from '@/lib/strategy/competitiveStrategyConfig'

// ─── Types ──────────────────────────────────────────────────────────────────

interface CompetitiveGuidedTotals {
  btc: number
  bts: number
  bp: number
}

interface CompetitiveGuidedZone {
  label: string
  color: string
}

interface FactorSelection {
  btc: number
  bts: number
  bp: number
}

interface CompetitiveGuidedData {
  externalTotals: CompetitiveGuidedTotals
  internalTotals: CompetitiveGuidedTotals
  externalSelections?: Record<string, FactorSelection>
  internalSelections?: Record<string, FactorSelection>
  externalDirection: string[]
  internalDirection: string[]
  externalGap: number
  internalGap: number
  externalZone: CompetitiveGuidedZone
  internalZone: CompetitiveGuidedZone
  isAligned: boolean
  alignmentMessage: string
  overallRationale: string
  disciplineTitle: string
}

interface ValuePropositionPillar {
  id: string
  name: string
  description: string
  measures: string[]
  reasoning: string
}

interface CompetitiveOutcome {
  recommendedDiscipline: string
  disciplineName: string
  disciplineSubtitle: string
  reasoning: string[]
  valueProposition: ValuePropositionPillar[]
}

type ActiveTab = 'scoring' | 'results' | 'discipline'

interface CompetitiveGuidedViewProps {
  projectId: string
}

// ─── Main Component ─────────────────────────────────────────────────────────

export function CompetitiveGuidedView({ projectId }: CompetitiveGuidedViewProps) {
  const [activeTab, setActiveTab] = useState<ActiveTab>('scoring')
  const [data, setData] = useState<CompetitiveGuidedData | null>(null)
  const [outcome, setOutcome] = useState<CompetitiveOutcome | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  // Fetch from DB on mount
  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await fetch(`/api/strategies/competitive/${projectId}`)
        const result = await response.json()
        if (result.success && result.data?.strategy) {
          const s = result.data.strategy
          if (s.outcome) {
            setOutcome(s.outcome)
          }
          // Load assessment result data (totals, gaps, alignment)
          if (s.result) {
            const r = s.result
            const extGap = r.externalGap ?? 0
            const intGap = r.internalGap ?? 0
            setData((prev: CompetitiveGuidedData | null) => prev || {
              externalTotals: r.externalTotals || { btc: 0, bts: 0, bp: 0 },
              internalTotals: r.internalTotals || { btc: 0, bts: 0, bp: 0 },
              externalSelections: s.externalSelections || undefined,
              internalSelections: s.internalSelections || undefined,
              externalDirection: r.externalDirection || [],
              internalDirection: r.internalDirection || [],
              externalGap: extGap,
              internalGap: intGap,
              externalZone: getZone(extGap),
              internalZone: getZone(intGap),
              isAligned: r.isAligned ?? false,
              alignmentMessage: r.alignmentMessage ?? '',
              overallRationale: '',
              disciplineTitle: '',
            })
            // Show the most relevant tab based on what data exists
            if (s.outcome) {
              setActiveTab('discipline')
            } else {
              setActiveTab('results')
            }
          }
        }
      } catch (err) {
        console.error('Failed to fetch competitive data:', err)
      } finally {
        setIsLoading(false)
      }
    }
    fetchData()
  }, [projectId])

  // Listen for copilot events
  const handleCopilotData = useCallback((event: Event) => {
    const detail = (event as CustomEvent).detail
    if (!detail) return

    if (detail.data) setData(detail.data)
    if (detail.outcome) setOutcome(detail.outcome)
    if (detail.phase === 'discipline' || detail.phase === 'complete') {
      setActiveTab('discipline')
    }
    setIsLoading(false)
  }, [])

  useEffect(() => {
    window.addEventListener('copilot:competitive-update', handleCopilotData)
    return () => window.removeEventListener('copilot:competitive-update', handleCopilotData)
  }, [handleCopilotData])

  // Handle score edits — broadcast recalculated data to copilot
  const handleDataUpdate = useCallback((updatedData: CompetitiveGuidedData) => {
    setData(updatedData)
    window.dispatchEvent(new CustomEvent('tab:competitive-adjust', {
      detail: { data: updatedData },
    }))
  }, [])

  if (isLoading && !data && !outcome) {
    return (
      <div className="flex items-center justify-center py-16">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600"></div>
      </div>
    )
  }

  if (!data && !outcome) {
    return (
      <EmptyState
        title="Competitive Strategy"
        description="Your competitive assessment and discipline recommendation will appear here once the Strategy Copilot analyzes your position."
      />
    )
  }

  const tabs: { id: ActiveTab; label: string; available: boolean }[] = [
    { id: 'scoring', label: 'Scoring', available: !!data },
    { id: 'results', label: 'Results', available: !!data },
    { id: 'discipline', label: 'Competitive Discipline', available: !!outcome },
  ]

  return (
    <div className="space-y-6">
      {/* Tab Navigation */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-6">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => tab.available && setActiveTab(tab.id)}
              disabled={!tab.available}
              className={`py-3 px-1 border-b-2 font-medium text-sm transition-colors ${
                activeTab === tab.id
                  ? 'border-indigo-500 text-indigo-600'
                  : tab.available
                  ? 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  : 'border-transparent text-gray-300 cursor-not-allowed'
              }`}
            >
              {tab.label}
              {!tab.available && (
                <span className="ml-1.5 text-[10px] text-gray-400">(pending)</span>
              )}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === 'scoring' && data && <ScoringTab data={data} onDataUpdate={handleDataUpdate} />}
      {activeTab === 'scoring' && !data && (
        <EmptyState title="Scoring" description="Waiting for the Strategy Copilot to analyze your competitive positioning..." />
      )}
      {activeTab === 'results' && data && <ResultsTab data={data} />}
      {activeTab === 'results' && !data && (
        <EmptyState title="Results" description="Scoring data is needed to show results." />
      )}
      {activeTab === 'discipline' && outcome && <DisciplineTab outcome={outcome} />}
      {activeTab === 'discipline' && !outcome && (
        <EmptyState title="Competitive Discipline" description="Confirm the assessment step to generate your competitive discipline recommendation." />
      )}
    </div>
  )
}

// ─── Scoring Tab (Factor-by-Factor) ─────────────────────────────────────────

function ScoringTab({ data, onDataUpdate }: { data: CompetitiveGuidedData; onDataUpdate: (updated: CompetitiveGuidedData) => void }) {
  const [activeSide, setActiveSide] = useState<'external' | 'internal'>('external')

  // Initialize selections from AI data or empty
  const [externalSelections, setExternalSelections] = useState<SelectionsState>(() => {
    if (data.externalSelections) {
      const state: SelectionsState = {}
      externalFactors.forEach(f => {
        const sel = data.externalSelections![String(f.id)]
        state[f.id] = sel
          ? { btc: sel.btc as SelectionValue, bts: sel.bts as SelectionValue, bp: sel.bp as SelectionValue }
          : { btc: 0, bts: 0, bp: 0 }
      })
      return state
    }
    return initializeSelections(externalFactors)
  })

  const [internalSelections, setInternalSelections] = useState<SelectionsState>(() => {
    if (data.internalSelections) {
      const state: SelectionsState = {}
      internalFactors.forEach(f => {
        const sel = data.internalSelections![String(f.id)]
        state[f.id] = sel
          ? { btc: sel.btc as SelectionValue, bts: sel.bts as SelectionValue, bp: sel.bp as SelectionValue }
          : { btc: 0, bts: 0, bp: 0 }
      })
      return state
    }
    return initializeSelections(internalFactors)
  })

  // Reinitialize if data changes (e.g., copilot sends new data)
  useEffect(() => {
    if (data.externalSelections) {
      const state: SelectionsState = {}
      externalFactors.forEach(f => {
        const sel = data.externalSelections![String(f.id)]
        state[f.id] = sel
          ? { btc: sel.btc as SelectionValue, bts: sel.bts as SelectionValue, bp: sel.bp as SelectionValue }
          : { btc: 0, bts: 0, bp: 0 }
      })
      setExternalSelections(state)
    }
    if (data.internalSelections) {
      const state: SelectionsState = {}
      internalFactors.forEach(f => {
        const sel = data.internalSelections![String(f.id)]
        state[f.id] = sel
          ? { btc: sel.btc as SelectionValue, bts: sel.bts as SelectionValue, bp: sel.bp as SelectionValue }
          : { btc: 0, bts: 0, bp: 0 }
      })
      setInternalSelections(state)
    }
  }, [data.externalSelections, data.internalSelections])

  const factors = activeSide === 'external' ? externalFactors : internalFactors
  const selections = activeSide === 'external' ? externalSelections : internalSelections
  const setSelections = activeSide === 'external' ? setExternalSelections : setInternalSelections

  // Calculate current totals from selections
  const extTotals = calculateTotalsFromSelections(externalSelections, externalFactors)
  const intTotals = calculateTotalsFromSelections(internalSelections, internalFactors)

  // Count touched factors
  const touchedCount = Object.values(selections).filter(s => s.btc > 0 || s.bts > 0 || s.bp > 0).length

  const handleSelectionClick = (factorId: number, discipline: DisciplineKey) => {
    const newSelections = { ...selections }
    const current = newSelections[factorId]?.[discipline] || 0
    newSelections[factorId] = {
      ...newSelections[factorId],
      [discipline]: cycleSelection(current as SelectionValue),
    }
    setSelections(newSelections)

    // Recalculate and broadcast
    const newExtSel = activeSide === 'external' ? newSelections : externalSelections
    const newIntSel = activeSide === 'internal' ? newSelections : internalSelections
    const newExtTotals = calculateTotalsFromSelections(newExtSel, externalFactors)
    const newIntTotals = calculateTotalsFromSelections(newIntSel, internalFactors)
    const newExtDir = getDirection(newExtTotals)
    const newIntDir = getDirection(newIntTotals)
    const newExtGap = getGap(newExtTotals)
    const newIntGap = getGap(newIntTotals)

    // Build selections for data
    const extSelObj: Record<string, FactorSelection> = {}
    const intSelObj: Record<string, FactorSelection> = {}
    externalFactors.forEach(f => { extSelObj[String(f.id)] = newExtSel[f.id] || { btc: 0, bts: 0, bp: 0 } })
    internalFactors.forEach(f => { intSelObj[String(f.id)] = newIntSel[f.id] || { btc: 0, bts: 0, bp: 0 } })

    onDataUpdate({
      ...data,
      externalTotals: newExtTotals,
      internalTotals: newIntTotals,
      externalSelections: extSelObj,
      internalSelections: intSelObj,
      externalDirection: newExtDir,
      internalDirection: newIntDir,
      externalGap: newExtGap,
      internalGap: newIntGap,
      externalZone: getZone(newExtGap),
      internalZone: getZone(newIntGap),
      isAligned: checkAlignment(newExtDir, newIntDir),
      alignmentMessage: getAlignmentMessage(checkAlignment(newExtDir, newIntDir), newExtDir, newIntDir),
    })
  }

  const disciplineLabels: { key: DisciplineKey; label: string; shortLabel: string; color: string; bgLight: string }[] = [
    { key: 'btc', label: 'Best Total Cost', shortLabel: 'BTC', color: '#0369a1', bgLight: 'bg-blue-50' },
    { key: 'bts', label: 'Best Total Solution', shortLabel: 'BTS', color: '#047857', bgLight: 'bg-green-50' },
    { key: 'bp', label: 'Best Product', shortLabel: 'BP', color: '#7c3aed', bgLight: 'bg-purple-50' },
  ]

  const currentTotals = activeSide === 'external' ? extTotals : intTotals

  return (
    <div className="space-y-4">
      {/* Side Toggle */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => setActiveSide('external')}
          className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
            activeSide === 'external'
              ? 'bg-indigo-600 text-white'
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          }`}
        >
          External Dynamics
          <span className="ml-2 text-xs opacity-80">{Object.values(externalSelections).filter(s => s.btc > 0 || s.bts > 0 || s.bp > 0).length}/10</span>
        </button>
        <button
          onClick={() => setActiveSide('internal')}
          className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
            activeSide === 'internal'
              ? 'bg-indigo-600 text-white'
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          }`}
        >
          Internal Dynamics
          <span className="ml-2 text-xs opacity-80">{Object.values(internalSelections).filter(s => s.btc > 0 || s.bts > 0 || s.bp > 0).length}/10</span>
        </button>
      </div>

      {/* How to Assess — instruction box */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="font-semibold text-blue-800 mb-2">How to Assess</div>
        <div className="text-sm text-blue-700 mb-3">
          For each factor, read the three descriptions and click the circles to indicate how well each matches the{' '}
          {activeSide === 'external' ? 'market reality' : 'organizational capability'}.
        </div>
        <div className="flex flex-wrap gap-4 text-sm text-blue-700">
          <div className="flex items-center gap-2">
            <SelectionCircle value={0} color="#6b7280" mini />
            <span>Not Relevant (0 pts)</span>
          </div>
          <div className="flex items-center gap-2">
            <SelectionCircle value={1} color="#6b7280" mini />
            <span>Partial Match (1 pt)</span>
          </div>
          <div className="flex items-center gap-2">
            <SelectionCircle value={2} color="#6b7280" mini />
            <span>Full Match (2 pts)</span>
          </div>
        </div>
      </div>

      {/* Factor Cards */}
      <div className="space-y-4">
        {factors.map((factor, index) => (
          <FactorCard
            key={factor.id}
            factor={factor}
            index={index}
            selections={selections[factor.id] || { btc: 0, bts: 0, bp: 0 }}
            onSelectionClick={(discipline) => handleSelectionClick(factor.id, discipline)}
          />
        ))}
      </div>
    </div>
  )
}

// ─── Factor Card ────────────────────────────────────────────────────────────

function FactorCard({
  factor,
  index,
  selections,
  onSelectionClick,
}: {
  factor: Factor
  index: number
  selections: { btc: SelectionValue; bts: SelectionValue; bp: SelectionValue }
  onSelectionClick: (discipline: DisciplineKey) => void
}) {
  const isTouched = selections.btc > 0 || selections.bts > 0 || selections.bp > 0

  const getDisciplineColor = (discipline: DisciplineKey) => {
    if (discipline === 'btc') return { color: '#0369a1', bg: 'bg-blue-50', border: 'border-blue-200', ring: 'ring-blue-300' }
    if (discipline === 'bts') return { color: '#047857', bg: 'bg-green-50', border: 'border-green-200', ring: 'ring-green-300' }
    return { color: '#7c3aed', bg: 'bg-purple-50', border: 'border-purple-200', ring: 'ring-purple-300' }
  }

  return (
    <div className="bg-white rounded-xl p-5 border-2 border-gray-200 transition-all">
      {/* Header */}
      <div className="flex items-center gap-3 mb-2">
        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
          isTouched ? 'bg-green-500 text-white' : 'bg-gray-200 text-gray-500'
        }`}>
          {index + 1}
        </div>
        <div>
          <h4 className="font-semibold text-gray-900">{factor.name}</h4>
          <p className="text-sm text-gray-500">{factor.description}</p>
        </div>
      </div>

      {/* Answer cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-4">
        {(['btc', 'bts', 'bp'] as DisciplineKey[]).map(discipline => {
          const c = getDisciplineColor(discipline)
          const answer = factor[discipline]
          const selected = selections[discipline] > 0

          return (
            <div
              key={discipline}
              onClick={() => onSelectionClick(discipline)}
              className={`rounded-lg p-4 cursor-pointer transition-all ${c.bg} border ${c.border} ${
                selected ? `ring-2 ${c.ring}` : ''
              } hover:shadow-md`}
            >
              <div className="flex items-start justify-between gap-2 mb-2">
                <h5 className="text-sm font-semibold text-gray-800 leading-tight">{answer.title}</h5>
                <SelectionCircle
                  value={selections[discipline]}
                  color={c.color}
                />
              </div>
              <p className="text-xs text-gray-600 leading-relaxed">{answer.description}</p>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ─── Selection Circle ───────────────────────────────────────────────────────

function SelectionCircle({ value, color, mini }: { value: SelectionValue; color: string; mini?: boolean }) {
  const size = mini ? 'w-4 h-4' : 'w-5 h-5'

  if (value === 0) {
    return (
      <div className={`${size} rounded-full border-2 border-gray-300`} />
    )
  }

  if (value === 2) {
    return (
      <div
        className={`${size} rounded-full flex items-center justify-center`}
        style={{ backgroundColor: color }}
      >
        <svg className={mini ? 'w-2.5 h-2.5' : 'w-3 h-3'} fill="none" viewBox="0 0 24 24" stroke="white" strokeWidth={3}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
        </svg>
      </div>
    )
  }

  // value === 1: half-filled
  return (
    <div
      className={`${size} rounded-full border-2 overflow-hidden`}
      style={{ borderColor: color }}
    >
      <div className="w-1/2 h-full" style={{ backgroundColor: color }} />
    </div>
  )
}

// ─── Results Tab ─────────────────────────────────────────────────────────────

function ResultsTab({ data }: { data: CompetitiveGuidedData }) {
  // Get full zone objects with bg/border from gap values
  const extZone = getZone(data.externalGap)
  const intZone = getZone(data.internalGap)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Strategic Gap Analysis</h3>
          <p className="text-sm text-gray-500">
            Strategic alignment analysis between market demands and organizational capabilities
          </p>
        </div>
      </div>

      {/* Gap Analysis Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* External gap */}
        <div className={`p-5 rounded-lg ${extZone.bg} border ${extZone.border}`}>
          <div className="text-xs uppercase tracking-wide text-gray-500 font-semibold mb-2">
            Market Demands
          </div>
          <div className="text-xl font-bold text-gray-900 mb-3">
            {formatDirections(data.externalDirection)}
          </div>
          <div
            className="inline-block px-3 py-1 rounded-full text-sm font-semibold text-white mb-4"
            style={{ backgroundColor: data.externalZone?.color || extZone.color }}
          >
            {extZone.label} &bull; {data.externalGap.toFixed(1)}% gap
          </div>
          <div className="text-sm text-gray-600 pt-3 border-t border-gray-200">
            {getZoneExplanation(data.externalGap, 'external')}
          </div>
        </div>

        {/* Internal gap */}
        <div className={`p-5 rounded-lg ${intZone.bg} border ${intZone.border}`}>
          <div className="text-xs uppercase tracking-wide text-gray-500 font-semibold mb-2">
            Organization Built For
          </div>
          <div className="text-xl font-bold text-gray-900 mb-3">
            {formatDirections(data.internalDirection)}
          </div>
          <div
            className="inline-block px-3 py-1 rounded-full text-sm font-semibold text-white mb-4"
            style={{ backgroundColor: data.internalZone?.color || intZone.color }}
          >
            {intZone.label} &bull; {data.internalGap.toFixed(1)}% gap
          </div>
          <div className="text-sm text-gray-600 pt-3 border-t border-gray-200">
            {getZoneExplanation(data.internalGap, 'internal')}
          </div>
        </div>
      </div>

      {/* Alignment Verdict */}
      <div className={`rounded-xl p-5 border ${
        data.isAligned
          ? 'bg-green-50 border-green-200'
          : 'bg-amber-50 border-amber-200'
      }`}>
        <div className="flex items-center gap-2 mb-2">
          {data.isAligned ? (
            <svg className="w-5 h-5 text-green-600" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
          ) : (
            <svg className="w-5 h-5 text-amber-600" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
          )}
          <span className={`font-semibold ${data.isAligned ? 'text-green-800' : 'text-amber-800'}`}>
            {data.isAligned ? 'Strategic Alignment' : 'Strategic Gap Identified'}
          </span>
        </div>
        <p className={`text-sm ${data.isAligned ? 'text-green-700' : 'text-amber-700'}`}>
          {data.alignmentMessage}
        </p>
      </div>

      {/* Overall Rationale */}
      {data.overallRationale && (
        <div className="rounded-xl p-5 bg-indigo-50 border border-indigo-200">
          <p className="text-sm text-indigo-700 italic leading-relaxed">{data.overallRationale}</p>
        </div>
      )}
    </div>
  )
}

// ─── Discipline Tab ─────────────────────────────────────────────────────────

function DisciplineTab({ outcome }: { outcome: CompetitiveOutcome }) {
  const disciplineNames: Record<string, string> = {
    btc: 'Best Total Cost (Operational Excellence)',
    bts: 'Best Total Solution (Customer Intimacy)',
    bp: 'Best Product (Product Leadership)',
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Competitive Discipline</h3>
          <p className="text-sm text-gray-500">Recommended value discipline and value proposition</p>
        </div>
        <span className="text-xs font-semibold px-3 py-1 bg-indigo-100 text-indigo-700 rounded-full">
          AI Generated
        </span>
      </div>

      {/* Discipline Header */}
      <div className="rounded-xl p-6 border border-indigo-200 bg-indigo-50">
        <p className="text-xs font-bold text-indigo-500 uppercase tracking-wider mb-1">Recommended Discipline</p>
        <p className="text-2xl font-black text-indigo-800">
          {outcome.disciplineName || disciplineNames[outcome.recommendedDiscipline] || 'Unknown'}
        </p>
        {outcome.disciplineSubtitle && (
          <p className="text-sm text-indigo-600 mt-1">{outcome.disciplineSubtitle}</p>
        )}
      </div>

      {/* Reasoning */}
      {outcome.reasoning?.length > 0 && (
        <div className="bg-white rounded-lg border border-gray-200 p-5">
          <h4 className="text-sm font-bold text-gray-700 uppercase tracking-wider mb-3">Why This Discipline</h4>
          <div className="space-y-2">
            {outcome.reasoning.map((r: string, i: number) => (
              <p key={i} className="text-sm text-gray-600 leading-relaxed flex items-start gap-2">
                <span className="text-indigo-400 mt-0.5 flex-shrink-0">&bull;</span> {r}
              </p>
            ))}
          </div>
        </div>
      )}

      {/* Value Proposition Pillars */}
      {outcome.valueProposition?.length > 0 && (
        <div>
          <h4 className="text-sm font-bold text-gray-700 uppercase tracking-wider mb-3">Value Proposition Pillars</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {outcome.valueProposition.map((pillar: ValuePropositionPillar) => (
              <div key={pillar.id} className="bg-white rounded-lg border border-gray-200 p-5">
                <h5 className="text-base font-semibold text-gray-900 mb-1">{pillar.name}</h5>
                {pillar.description && (
                  <p className="text-sm text-gray-600 mb-3">{pillar.description}</p>
                )}
                {pillar.measures?.length > 0 && (
                  <div className="mb-2">
                    <p className="text-xs font-bold text-emerald-700 mb-1">Measures</p>
                    {pillar.measures.map((m: string, i: number) => (
                      <p key={i} className="text-sm text-gray-600 ml-2">&bull; {m}</p>
                    ))}
                  </div>
                )}
                {pillar.reasoning && (
                  <p className="text-xs text-gray-500 italic mt-2">{pillar.reasoning}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

// ─── Empty State ────────────────────────────────────────────────────────────

function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center mb-4">
        <svg className="w-8 h-8 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
        </svg>
      </div>
      <h4 className="text-base font-semibold text-gray-800 mb-1">{title}</h4>
      <p className="text-sm text-gray-500 max-w-sm">{description}</p>
    </div>
  )
}
