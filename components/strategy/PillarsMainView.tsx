'use client'

import { useState, useEffect, useCallback } from 'react'
import { PillarsCompetitiveView } from './PillarsCompetitiveView'
import { PillarsGuidedView } from './PillarsGuidedView'
import { PillarsAllocationView } from './PillarsAllocationView'
import { PillarsTacticsView } from './PillarsTacticsView'

// ─── Types ──────────────────────────────────────────────────────────────────

type TopTab = 'competitive' | 'pillars'
type CompetitiveSubTab = 'discipline' | 'vpc'
type PillarsSubTab = 'identify' | 'allocate' | 'define'

interface PillarsMainViewProps {
  projectId: string
  /** Called when the active sub-tab changes, so StrategyPage can track which copilot step is "active" */
  onActiveTabChange?: (pillarsStep: string) => void
}

// Map sub-tabs to the pillars copilot step names
const COMPETITIVE_STEP = 'competitive-simplified'
const PILLARS_STEP_MAP: Record<PillarsSubTab, string> = {
  identify: 'pillars',
  allocate: 'allocation',
  define: 'tactics',
}

// ─── Component ───────────────────────────────────────────────────────────────

export function PillarsMainView({ projectId, onActiveTabChange }: PillarsMainViewProps) {
  const [activeTopTab, setActiveTopTab] = useState<TopTab>('competitive')
  const [competitiveSubTab, setCompetitiveSubTab] = useState<CompetitiveSubTab>('discipline')
  const [pillarsSubTab, setPillarsSubTab] = useState<PillarsSubTab>('identify')

  // Track what data has arrived (for sub-tab locking)
  const [hasVPC, setHasVPC] = useState(false)
  const [hasPillars, setHasPillars] = useState(false)
  const [hasAllocation, setHasAllocation] = useState(false)
  const [hasTactics, setHasTactics] = useState(false)

  // Lifted data state — child components receive this as props so they never miss an event
  const [competitiveData, setCompetitiveData] = useState<{ recommend: any; valueProp: any } | null>(null)
  const [pillarsData, setPillarsData] = useState<any[] | null>(null)
  const [allocationData, setAllocationData] = useState<{ pillarAllocations: any[]; yearSummaries?: any } | null>(null)
  const [tacticsData, setTacticsData] = useState<any[] | null>(null)

  // Notify parent of active step whenever tab changes
  const notifyTabChange = useCallback((top: TopTab, competitiveSub: CompetitiveSubTab, pillarsSub: PillarsSubTab) => {
    if (!onActiveTabChange) return
    if (top === 'competitive') {
      onActiveTabChange(COMPETITIVE_STEP)
    } else {
      onActiveTabChange(PILLARS_STEP_MAP[pillarsSub])
    }
  }, [onActiveTabChange])

  // Auto-switch tabs on copilot update events + store data in parent state
  useEffect(() => {
    const handleCompetitiveUpdate = (e: Event) => {
      const detail = (e as CustomEvent).detail
      if (!detail) return
      setCompetitiveData(detail)
      if (detail.valueProp) {
        setHasVPC(true)
        setActiveTopTab('competitive')
        setCompetitiveSubTab('vpc')
        notifyTabChange('competitive', 'vpc', pillarsSubTab)
      } else if (detail.recommend) {
        setActiveTopTab('competitive')
        setCompetitiveSubTab('discipline')
        notifyTabChange('competitive', 'discipline', pillarsSubTab)
      }
    }

    const handlePillarsUpdate = (e: Event) => {
      const detail = (e as CustomEvent).detail
      if (detail?.pillars?.length > 0) {
        setPillarsData(detail.pillars)
        setHasPillars(true)
        setActiveTopTab('pillars')
        setPillarsSubTab('identify')
        notifyTabChange('pillars', competitiveSubTab, 'identify')
      }
    }

    const handleAllocationUpdate = (e: Event) => {
      const detail = (e as CustomEvent).detail
      // Event dispatches { pillarAllocations, yearSummaries }
      if (detail?.pillarAllocations?.length > 0) {
        setAllocationData(detail)
        setHasAllocation(true)
        setActiveTopTab('pillars')
        setPillarsSubTab('allocate')
        notifyTabChange('pillars', competitiveSubTab, 'allocate')
      }
    }

    const handleTacticsUpdate = (e: Event) => {
      const detail = (e as CustomEvent).detail
      if (detail?.tactics?.length > 0) {
        setTacticsData(detail.tactics)
        setHasTactics(true)
        setActiveTopTab('pillars')
        setPillarsSubTab('define')
        notifyTabChange('pillars', competitiveSubTab, 'define')
      }
    }

    window.addEventListener('copilot:pillars-competitive-update', handleCompetitiveUpdate)
    window.addEventListener('copilot:pillars-generate-update', handlePillarsUpdate)
    window.addEventListener('copilot:pillars-allocation-update', handleAllocationUpdate)
    window.addEventListener('copilot:pillars-tactics-update', handleTacticsUpdate)

    return () => {
      window.removeEventListener('copilot:pillars-competitive-update', handleCompetitiveUpdate)
      window.removeEventListener('copilot:pillars-generate-update', handlePillarsUpdate)
      window.removeEventListener('copilot:pillars-allocation-update', handleAllocationUpdate)
      window.removeEventListener('copilot:pillars-tactics-update', handleTacticsUpdate)
    }
  }, [competitiveSubTab, pillarsSubTab, notifyTabChange])

  // On mount, check saved data to determine tab locks and pre-load data
  useEffect(() => {
    const checkSavedData = async () => {
      try {
        const res = await fetch(`/api/strategies/pillars/${projectId}`)
        const json = await res.json()
        if (!json.success || !json.data?.latest) return

        const latest = json.data.latest
        if (latest.competitiveResult) {
          setCompetitiveData(latest.competitiveResult)
          if (latest.competitiveResult.valueProp) setHasVPC(true)
        }
        if (latest.pillars?.length > 0) {
          setPillarsData(latest.pillars)
          setHasPillars(true)
          const pillarsArr = latest.pillars as any[]
          // Reconstruct allocation data from saved yearThemes
          if (pillarsArr.some((p: any) => p.yearThemes)) {
            setHasAllocation(true)
            const allocs = pillarsArr
              .filter((p: any) => p.yearThemes)
              .map((p: any) => ({ pillarId: p.id, pillarName: p.name, themes: p.yearThemes }))
            setAllocationData({ pillarAllocations: allocs })
          }
          // Reconstruct tactics data from saved year1Tactics
          if (pillarsArr.some((p: any) => p.year1Tactics?.length > 0)) {
            setHasTactics(true)
            const tactics = pillarsArr
              .filter((p: any) => p.year1Tactics?.length > 0)
              .map((p: any) => ({ pillarId: p.id, pillarName: p.name, year1: p.year1Tactics }))
            setTacticsData(tactics)
          }
        }
      } catch {
        // Fail silently — saved data unavailable
      }
    }
    checkSavedData()
  }, [projectId])

  // ─── Tab Handlers ─────────────────────────────────────────────────────────

  const handleTopTabClick = (tab: TopTab) => {
    setActiveTopTab(tab)
    notifyTabChange(tab, competitiveSubTab, pillarsSubTab)
  }

  const handleCompetitiveSubTabClick = (sub: CompetitiveSubTab) => {
    if (sub === 'vpc' && !hasVPC) return
    setCompetitiveSubTab(sub)
    notifyTabChange('competitive', sub, pillarsSubTab)
  }

  const handlePillarsSubTabClick = (sub: PillarsSubTab) => {
    if (sub === 'allocate' && !hasAllocation) return
    if (sub === 'define' && !hasTactics) return
    setPillarsSubTab(sub)
    notifyTabChange('pillars', competitiveSubTab, sub)
  }

  // Suppress unused variable warning for hasPillars (used for future locked-tab logic)
  void hasPillars

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <div className="space-y-0">
      {/* Top-level tabs */}
      <div className="flex gap-1 border-b border-slate-200 mb-0">
        {(
          [
            { id: 'competitive' as const, label: 'Competitive Focus' },
            { id: 'pillars' as const, label: 'Strategic Pillars' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            onClick={() => handleTopTabClick(tab.id)}
            className={`px-5 py-3 text-sm font-semibold border-b-2 transition-colors -mb-px ${
              activeTopTab === tab.id
                ? 'border-indigo-600 text-indigo-700'
                : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Sub-tabs + content */}
      <div className="pt-4">
        {/* ── Competitive Focus sub-tabs ── */}
        {activeTopTab === 'competitive' && (
          <div className="space-y-4">
            <div className="flex gap-2">
              {(
                [
                  { id: 'discipline' as const, label: 'Competitive Discipline' },
                  { id: 'vpc' as const, label: 'Value Proposition Canvas', locked: !hasVPC },
                ] as const
              ).map((sub) => (
                <button
                  key={sub.id}
                  onClick={() => handleCompetitiveSubTabClick(sub.id)}
                  disabled={'locked' in sub && sub.locked}
                  className={`px-4 py-2 rounded-xl font-medium text-sm transition-all flex items-center gap-1.5 ${
                    competitiveSubTab === sub.id
                      ? 'bg-indigo-600 text-white shadow-md'
                      : 'locked' in sub && sub.locked
                      ? 'bg-slate-50 text-slate-400 cursor-not-allowed'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {sub.label}
                  {'locked' in sub && sub.locked && (
                    <svg className="w-3.5 h-3.5 opacity-60" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                  )}
                </button>
              ))}
            </div>

            {competitiveSubTab === 'discipline' && (
              <PillarsCompetitiveView projectId={projectId} view="discipline" initialData={competitiveData} />
            )}
            {competitiveSubTab === 'vpc' && (
              <PillarsCompetitiveView projectId={projectId} view="vpc" initialData={competitiveData} />
            )}
          </div>
        )}

        {/* ── Strategic Pillars sub-tabs ── */}
        {activeTopTab === 'pillars' && (
          <div className="space-y-4">
            <div className="flex gap-2">
              {(
                [
                  { id: 'identify' as const, label: 'Identify', locked: false },
                  { id: 'allocate' as const, label: 'Allocate', locked: !hasAllocation },
                  { id: 'define' as const, label: 'Define', locked: !hasTactics },
                ] as const
              ).map((sub) => (
                <button
                  key={sub.id}
                  onClick={() => handlePillarsSubTabClick(sub.id)}
                  disabled={sub.locked}
                  className={`px-4 py-2 rounded-xl font-medium text-sm transition-all flex items-center gap-1.5 ${
                    pillarsSubTab === sub.id
                      ? 'bg-indigo-600 text-white shadow-md'
                      : sub.locked
                      ? 'bg-slate-50 text-slate-400 cursor-not-allowed'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {sub.label}
                  {sub.locked && (
                    <svg className="w-3.5 h-3.5 opacity-60" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                  )}
                </button>
              ))}
            </div>

            {pillarsSubTab === 'identify' && (
              <PillarsGuidedView projectId={projectId} initialPillars={pillarsData} />
            )}
            {pillarsSubTab === 'allocate' && (
              <PillarsAllocationView projectId={projectId} initialData={allocationData} />
            )}
            {pillarsSubTab === 'define' && (
              <PillarsTacticsView projectId={projectId} initialData={tacticsData} />
            )}
          </div>
        )}
      </div>
    </div>
  )
}
