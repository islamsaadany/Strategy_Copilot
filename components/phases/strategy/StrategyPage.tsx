'use client'

import { useState, useEffect, use, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { ProjectLayout } from '@/components/layout/ProjectLayout'
import { usePhaseAccess } from '@/lib/hooks/usePhaseAccess'
import { Alert } from '@/components/ui/Alert'
import { CorporateStrategy } from '@/components/strategy/CorporateStrategy'
import { CompetitiveStrategy } from '@/components/strategy/CompetitiveStrategy'
import { DirectionalStrategy } from '@/components/strategy/DirectionalStrategy'
import { DirectionalGuidedView } from '@/components/strategy/DirectionalGuidedView'
import { CorporateGuidedView } from '@/components/strategy/CorporateGuidedView'
import { CompetitiveGuidedView } from '@/components/strategy/CompetitiveGuidedView'
import { CapabilitiesGuidedView } from '@/components/strategy/CapabilitiesGuidedView'
import { CoreCapabilities } from '@/components/strategy/CoreCapabilities'
import { ChatPanel, ChatButton } from '@/components/comments/ChatPanel'
import { StrategyLandingView } from '@/components/strategy/StrategyLandingView'
import { StrategyCopilotPanel } from '@/components/strategy/StrategyCopilotPanel'
import { StrategyCoherenceReview } from '@/components/strategy/StrategyCoherenceReview'
import { StrategyCelebration } from '@/components/strategy/StrategyCelebration'
import { StrategyExpertAssistant } from '@/components/strategy/StrategyExpertAssistant'
import { PillarsMainView } from '@/components/strategy/PillarsMainView'

// === Expert Mode Types (existing 4-tab framework) ===
type StrategyTab = 'corporate' | 'competitive' | 'directional' | 'capabilities'
type StrategyStep = 'corporate' | 'competitive' | 'directional' | 'capabilities'

// === Pillars Mode Types (new simplified flow) ===
type PillarsTab = 'competitive-simplified' | 'pillars' | 'allocation' | 'tactics'
type PillarsStep = PillarsTab

// === Unified Mode Types ===
type StrategyMode = 'pillars' | 'expert'  // Top-level: Guided (Pillars) or Expert (Full Framework)
type ExpertSubMode = 'ai' | 'manual'      // Expert sub-choice: AI-generated or manual entry

// Step status for progress banner
type StepStatus = 'completed' | 'in_progress' | 'locked' | 'pending'

// Expert mode steps (existing)
const EXPERT_STEPS: { id: StrategyTab; label: string }[] = [
  { id: 'corporate', label: 'Portfolio' },
  { id: 'competitive', label: 'Competitive' },
  { id: 'directional', label: 'Directional' },
  { id: 'capabilities', label: 'Capabilities' },
]

// Pillars mode steps (new)
const PILLARS_STEPS: { id: PillarsTab; label: string }[] = [
  { id: 'competitive-simplified', label: 'Competitive Focus' },
  { id: 'pillars', label: 'Pillars' },
  { id: 'allocation', label: 'Year Allocation' },
  { id: 'tactics', label: 'Tactics' },
]

// Backward compat: keep STRATEGY_STEPS as alias for expert mode
const STRATEGY_STEPS = EXPERT_STEPS

interface StrategySummary {
  ieMatrixPosition: string
  primaryDiscipline: string
  directionsCount: number
  year1DirectionsCount: number
  capabilitiesCount: number
  // Pillars mode stats
  pillarsCount?: number
  pillarsTacticsCount?: number
}

export function StrategyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: projectId } = use(params)
  const { checked: phaseAccessChecked } = usePhaseAccess(projectId, 'strategy')
  const router = useRouter()

  const [project, setProject] = useState<any>(null)
  const [activeTab, setActiveTab] = useState<StrategyTab>('corporate')
  const [error, setError] = useState<string | null>(null)

  // View management
  const [currentView, setCurrentView] = useState<'landing' | 'strategy'>('landing')
  const [showCopilotPanel, setShowCopilotPanel] = useState(false)
  const [copilotMode, setCopilotMode] = useState<'guided' | 'expert' | null>(null)
  const [copilotStep, setCopilotStep] = useState<StrategyStep>('corporate')

  // New mode infrastructure (Pillars vs Expert)
  const [strategyMode, setStrategyMode] = useState<StrategyMode | null>(null)
  const [expertSubMode, setExpertSubMode] = useState<ExpertSubMode | null>(null)
  const [pillarsCopilotStep, setPillarsCopilotStep] = useState<PillarsStep>('competitive-simplified')
  const [pillarsActiveTab, setPillarsActiveTab] = useState<PillarsTab>('competitive-simplified')

  // Completion tracking — expert mode (existing)
  const [completionState, setCompletionState] = useState<Record<StrategyTab, boolean>>({
    corporate: false,
    competitive: false,
    directional: false,
    capabilities: false,
  })

  // Completion tracking — pillars mode (new)
  const [pillarsCompletionState, setPillarsCompletionState] = useState<Record<PillarsTab, boolean>>({
    'competitive-simplified': false,
    pillars: false,
    allocation: false,
    tactics: false,
  })

  // Chat panel state - separate counts for each sub-phase
  const [showChatPanel, setShowChatPanel] = useState(false)
  const [commentCounts, setCommentCounts] = useState<Record<StrategyTab, number>>({
    corporate: 0,
    competitive: 0,
    directional: 0,
    capabilities: 0,
  })

  // Start Fresh confirmation dialog
  const [showStartFreshDialog, setShowStartFreshDialog] = useState(false)
  const [isResetting, setIsResetting] = useState(false)

  // Coherence and Celebration — flow: all complete → coherence → celebration
  const [showCoherence, setShowCoherence] = useState(false)
  const [showCelebration, setShowCelebration] = useState(false)
  const [coherenceScore, setCoherenceScore] = useState(0)
  const [strategySummary, setStrategySummary] = useState<StrategySummary>({
    ieMatrixPosition: '',
    primaryDiscipline: '',
    directionsCount: 0,
    year1DirectionsCount: 0,
    capabilitiesCount: 0,
  })

  // Fetch strategy data and determine completion state
  const fetchStrategyData = useCallback(async () => {
    try {
      const response = await fetch(`/api/strategies/${projectId}`)
      const data = await response.json()
      if (data.success) {
        const newCompletion: Record<StrategyTab, boolean> = {
          corporate: false,
          competitive: false,
          directional: false,
          capabilities: false,
        }

        // Extract summary stats while checking completion
        const summary: StrategySummary = {
          ieMatrixPosition: '',
          primaryDiscipline: '',
          directionsCount: 0,
          year1DirectionsCount: 0,
          capabilitiesCount: 0,
        }

        if (data.data?.corporate && data.data.corporate.length > 0) {
          newCompletion.corporate = true
          const latest = data.data.corporate[0]
          const zoneNames: Record<string, string> = {
            'grow_build': 'Grow & Build',
            'hold_maintain': 'Hold & Maintain',
            'harvest_divest': 'Harvest or Divest',
          }
          summary.ieMatrixPosition = zoneNames[latest.selectedZone] || latest.selectedZone || 'N/A'
        }
        if (data.data?.competitive && data.data.competitive.length > 0) {
          newCompletion.competitive = true
          summary.primaryDiscipline = data.data.competitive[0].disciplineTitle || 'N/A'
        }
        if (data.data?.directional && data.data.directional.length > 0) {
          newCompletion.directional = true
          const latestDir = data.data.directional[0]
          const directions = latestDir.directions || []
          summary.directionsCount = Array.isArray(directions) ? directions.length : 0
          // Extract Year 1 directions count from yearPlan or mapping
          const yearPlan = latestDir.yearPlan || latestDir.mapping
          if (yearPlan?.year1?.directions) {
            summary.year1DirectionsCount = yearPlan.year1.directions.length
          } else if (yearPlan?.years?.[0]?.directions) {
            summary.year1DirectionsCount = yearPlan.years[0].directions.length
          }
        }
        if (data.data?.capabilities && data.data.capabilities.length > 0) {
          newCompletion.capabilities = true
          const caps = data.data.capabilities[0].capabilities || []
          summary.capabilitiesCount = Array.isArray(caps) ? caps.length : 0
        }

        // Check pillars data
        if (data.data?.pillars && data.data.pillars.length > 0) {
          const latestPillars = data.data.pillars[0]
          const newPillarsCompletion: Record<PillarsTab, boolean> = {
            'competitive-simplified': !!latestPillars.competitiveResult,
            pillars: !!latestPillars.pillars,
            allocation: !!(latestPillars.pillars && Array.isArray(latestPillars.pillars) && latestPillars.pillars.some((p: any) => p.yearThemes)),
            tactics: !!(latestPillars.pillars && Array.isArray(latestPillars.pillars) && latestPillars.pillars.some((p: any) => p.year1Tactics?.length > 0)),
          }
          setPillarsCompletionState(newPillarsCompletion)

          // Competitive discipline from pillars competitive result
          if (latestPillars.competitiveResult?.recommend?.discipline) {
            summary.primaryDiscipline = latestPillars.competitiveResult.recommend.discipline
          }

          // Pillars summary stats
          const pillarsArr = latestPillars.pillars || []
          summary.pillarsCount = Array.isArray(pillarsArr) ? pillarsArr.length : 0
          const totalTactics = Array.isArray(pillarsArr) ? pillarsArr.reduce((sum: number, p: any) => {
            return sum + (Array.isArray(p.year1Tactics) ? p.year1Tactics.length : 0)
          }, 0) : 0
          summary.pillarsTacticsCount = totalTactics
        }

        setCompletionState(newCompletion)
        setStrategySummary(summary)

        return newCompletion
      }
    } catch (err) {
      console.error('Failed to fetch strategy data:', err)
    }
    return null
  }, [projectId])

  // Save strategy mode to project settings (saves both strategyMode and preferredMode)
  const saveStrategyMode = async (mode: 'guided' | 'expert' | null) => {
    try {
      await fetch(`/api/project-settings/${projectId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ strategyMode: mode, preferredMode: mode }),
      })
    } catch (err) {
      console.error('Failed to save strategy mode:', err)
    }
  }

  // Save new mode fields (strategySubMode + expertSubMode)
  const saveNewModeFields = async (subMode: StrategyMode | null, expSub: ExpertSubMode | null) => {
    try {
      await fetch(`/api/project-settings/${projectId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ strategySubMode: subMode, expertSubMode: expSub }),
      })
    } catch (err) {
      console.error('Failed to save new mode fields:', err)
    }
  }

  // Initialize page: load data + saved mode, then determine view
  useEffect(() => {
    fetchProjectData()
    fetchAllCommentCounts()

    const initialize = async () => {
      // Fetch strategy data and saved mode in parallel
      const completionPromise = fetchStrategyData()
      const modePromise = (async () => {
        try {
          const response = await fetch(`/api/project-settings/${projectId}`)
          const data = await response.json()
          if (data.success) {
            const settings = data.data?.settings
            // Read new mode fields first
            const subMode = settings?.strategySubMode as StrategyMode | null
            const expSub = settings?.expertSubMode as ExpertSubMode | null
            // Read legacy mode as fallback
            const legacyMode = (settings?.preferredMode as 'guided' | 'expert' | null)
              || (settings?.strategyMode as 'guided' | 'expert' | null)
              || null
            return { subMode, expSub, legacyMode }
          }
        } catch (err) {
          console.error('Failed to fetch strategy mode:', err)
        }
        return { subMode: null as StrategyMode | null, expSub: null as ExpertSubMode | null, legacyMode: null as 'guided' | 'expert' | null }
      })()

      const [completion, modeData] = await Promise.all([completionPromise, modePromise])
      const hasAnyData = completion ? Object.values(completion).some(Boolean) : false
      const { subMode, expSub, legacyMode } = modeData

      // Determine effective mode with backward compat
      let effectiveSubMode: StrategyMode | null = subMode
      let effectiveExpSub: ExpertSubMode | null = expSub
      let effectiveLegacyMode: 'guided' | 'expert' | null = legacyMode

      // Backward compat: map old modes to new if new fields aren't set
      if (!effectiveSubMode && effectiveLegacyMode) {
        if (effectiveLegacyMode === 'guided') {
          // Old 'guided' → new 'expert' + 'ai' (the copilot flow is now expert-ai)
          effectiveSubMode = 'expert'
          effectiveExpSub = 'ai'
        } else if (effectiveLegacyMode === 'expert') {
          // Old 'expert' → new 'expert' + 'manual'
          effectiveSubMode = 'expert'
          effectiveExpSub = 'manual'
        }
        // Persist the migration
        saveNewModeFields(effectiveSubMode, effectiveExpSub)
      }

      // Set new mode state
      setStrategyMode(effectiveSubMode)
      setExpertSubMode(effectiveExpSub)

      // Map to legacy copilotMode for existing rendering (until Phase 7 rewires)
      // Pillars mode uses 'guided' copilotMode for panel behavior
      // Expert+AI uses 'guided' copilotMode (copilot drives it)
      // Expert+Manual uses 'expert' copilotMode (no copilot panel)
      const mappedCopilotMode: 'guided' | 'expert' | null =
        effectiveSubMode === 'pillars' ? 'guided' :
        effectiveSubMode === 'expert' && effectiveExpSub === 'ai' ? 'guided' :
        effectiveSubMode === 'expert' && effectiveExpSub === 'manual' ? 'expert' :
        effectiveLegacyMode

      if (hasAnyData && mappedCopilotMode) {
        // Returning user with saved mode — restore their session
        setCopilotMode(mappedCopilotMode)
        setCurrentView('strategy')

        if (mappedCopilotMode === 'guided') {
          // Auto-open copilot on first incomplete step
          const stepOrder: StrategyTab[] = ['corporate', 'competitive', 'directional', 'capabilities']
          const firstIncomplete = stepOrder.find(s => !completion![s])
          if (firstIncomplete) {
            setActiveTab(firstIncomplete)
            setCopilotStep(firstIncomplete)
            setShowCopilotPanel(true)
          } else {
            // All complete — just show the first tab
            setActiveTab('corporate')
          }
        }
      } else if (hasAnyData && !mappedCopilotMode) {
        // Has data but mode missing (API failure or legacy) — default to guided and resume
        const fallbackMode = 'guided'
        setCopilotMode(fallbackMode)
        setCurrentView('strategy')
        saveStrategyMode(fallbackMode)

        const stepOrder: StrategyTab[] = ['corporate', 'competitive', 'directional', 'capabilities']
        const firstIncomplete = stepOrder.find(s => !completion![s])
        if (firstIncomplete) {
          setActiveTab(firstIncomplete)
          setCopilotStep(firstIncomplete)
          setShowCopilotPanel(true)
        } else {
          setActiveTab('corporate')
        }
      } else if (!hasAnyData && mappedCopilotMode) {
        // No strategy data but user has a preferred mode from earlier phases — skip landing
        setCopilotMode(mappedCopilotMode)
        setCurrentView('strategy')
        setActiveTab('corporate')
        setCopilotStep('corporate')
        if (mappedCopilotMode === 'guided') {
          setShowCopilotPanel(true)
        }
      } else {
        // No data — show landing page
        setCurrentView('landing')
      }
    }

    initialize()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId, fetchStrategyData])

  // Auto-collapse sidebar when copilot panel opens, restore when closes
  useEffect(() => {
    if (showCopilotPanel) {
      window.dispatchEvent(new CustomEvent('sidebar:collapse'))
    } else {
      window.dispatchEvent(new CustomEvent('sidebar:restore'))
    }
  }, [showCopilotPanel])

  // Expert mode: re-fetch completion state on tab change (since tab components save directly)
  useEffect(() => {
    if (copilotMode === 'expert' && currentView === 'strategy') {
      fetchStrategyData()
    }
  }, [activeTab, copilotMode, currentView, fetchStrategyData])

  // Handle mode selection from landing page
  // Supports both legacy signature (for existing code) and new mode signature
  const handleSelectMode = (mode: 'guided' | 'expert', subModeOverride?: StrategyMode, expertSubModeOverride?: ExpertSubMode) => {
    // If new mode fields provided, set them
    if (subModeOverride) {
      setStrategyMode(subModeOverride)
      setExpertSubMode(expertSubModeOverride || null)
      saveNewModeFields(subModeOverride, expertSubModeOverride || null)
    }

    setCopilotMode(mode)
    setCurrentView('strategy')

    // Resume at first incomplete step if there's existing data, otherwise start at corporate
    const stepOrder: StrategyTab[] = ['corporate', 'competitive', 'directional', 'capabilities']
    const firstIncomplete = stepOrder.find(s => !completionState[s]) || 'corporate'
    setActiveTab(firstIncomplete)
    setCopilotStep(firstIncomplete)

    if (mode === 'guided') {
      setShowCopilotPanel(true)
    } else {
      setShowCopilotPanel(false) // Expert mode: floating assistant instead
    }
    // Persist legacy mode to DB
    saveStrategyMode(mode)
  }

  // Handle copilot step changes to sync active tab
  const handleCopilotStepChange = (step: StrategyStep) => {
    setCopilotStep(step)
    setActiveTab(step)
  }

  // Handle step completion
  const handleStepComplete = (step: StrategyStep) => {
    setCompletionState(prev => ({ ...prev, [step]: true }))
    fetchStrategyData()
  }

  // Handle step regeneration (reset completion so copilot reloads fresh data)
  const handleStepRegenerate = (step: StrategyStep) => {
    setCompletionState(prev => ({ ...prev, [step]: false }))
  }

  // Handle all steps complete
  // - Pillars mode: skip coherence, go directly to celebration
  // - Expert-AI mode: coherence → celebration
  const handleAllComplete = () => {
    setShowCopilotPanel(false)
    if (strategyMode === 'pillars') {
      setShowCelebration(true)
    } else {
      setShowCoherence(true)
    }
  }

  // Coherence → Celebration flow
  const handleProceedToCelebration = (score: number) => {
    setCoherenceScore(score)
    setShowCoherence(false)
    setShowCelebration(true)
  }

  // Coherence → Go back to fix a specific step
  const handleGoBackToFix = (step: StrategyStep) => {
    setShowCoherence(false)
    // Reset this step's completion so the copilot reloads data instead of showing "confirmed"
    setCompletionState(prev => ({ ...prev, [step]: false }))
    setActiveTab(step)
    setCopilotStep(step)
    if (copilotMode === 'guided') {
      setShowCopilotPanel(true)
    }
  }

  // Celebration → Continue to Objectives & Plans
  const handleContinueToPlans = () => {
    setShowCelebration(false)
    router.push(`/projects/${projectId}/plans`)
  }

  // Celebration → Review strategies
  const handleReviewStrategies = () => {
    setShowCelebration(false)
  }

  // Fetch unresolved comment count for all sub-phases
  const fetchAllCommentCounts = async () => {
    const subPhases: StrategyTab[] = ['corporate', 'competitive', 'directional', 'capabilities']
    const counts: Record<StrategyTab, number> = { corporate: 0, competitive: 0, directional: 0, capabilities: 0 }

    for (const subPhase of subPhases) {
      try {
        const queryParams = new URLSearchParams({ projectId, phase: `strategy-${subPhase}` })
        const response = await fetch(`/api/comments?${queryParams}`)
        const data = await response.json()
        if (data.success) {
          counts[subPhase] = data.data.filter((c: { resolved: boolean }) => !c.resolved).length
        }
      } catch (err) {
        console.error(`Failed to fetch comment count for ${subPhase}:`, err)
      }
    }
    setCommentCounts(counts)
  }

  const fetchProjectData = async () => {
    try {
      const response = await fetch(`/api/projects/${projectId}`)
      const data = await response.json()
      if (data.success) {
        setProject(data.data)
      }
    } catch (err) {
      console.error('Failed to fetch project:', err)
    }
  }

  // Determine step status for progress banner
  const getStepStatus = (stepId: StrategyTab): StepStatus => {
    if (completionState[stepId]) return 'completed'

    if (copilotMode === 'guided') {
      const stepOrder: StrategyTab[] = ['corporate', 'competitive', 'directional', 'capabilities']
      const stepIndex = stepOrder.indexOf(stepId)
      const firstIncompleteIndex = stepOrder.findIndex(s => !completionState[s])
      if (stepIndex === firstIncompleteIndex) return 'in_progress'
      if (stepIndex > firstIncompleteIndex) return 'locked'
    }

    if (activeTab === stepId) return 'in_progress'
    return 'pending'
  }

  const getNextIncompleteStep = (): StrategyTab | null => {
    const stepOrder: StrategyTab[] = ['corporate', 'competitive', 'directional', 'capabilities']
    return stepOrder.find(s => !completionState[s]) || null
  }

  const isTabAccessible = (tabId: StrategyTab): boolean => {
    if (copilotMode !== 'guided') return true
    const stepOrder: StrategyTab[] = ['corporate', 'competitive', 'directional', 'capabilities']
    const tabIndex = stepOrder.indexOf(tabId)
    const firstIncompleteIndex = stepOrder.findIndex(s => !completionState[s])
    return tabIndex <= firstIncompleteIndex || firstIncompleteIndex === -1
  }

  const tabLabels: Record<StrategyTab, string> = {
    corporate: 'Portfolio Strategy',
    competitive: 'Competitive Strategy',
    directional: 'Directional Strategy',
    capabilities: 'Capabilities',
  }

  if (!project) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  const hasExistingData = Object.values(completionState).some(Boolean) || Object.values(pillarsCompletionState).some(Boolean)
  const completedCount = strategyMode === 'pillars'
    ? Object.values(pillarsCompletionState).filter(Boolean).length
    : Object.values(completionState).filter(Boolean).length
  const totalSteps = strategyMode === 'pillars' ? 4 : 4  // pillars: 4 steps (competitive, identify, allocate, define)
  const allComplete = completedCount === totalSteps

  return (
    <ProjectLayout projectId={projectId} projectName={project.name}>
      {/* Chat Panel */}
      <ChatPanel
        isOpen={showChatPanel}
        onClose={() => {
          setShowChatPanel(false)
          fetchAllCommentCounts()
        }}
        projectId={projectId}
        phase={`strategy-${activeTab}`}
        title={`${tabLabels[activeTab]} Comments`}
      />

      {/* Start Fresh Confirmation Dialog */}
      {showStartFreshDialog && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
                <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-gray-900">Start Fresh?</h3>
            </div>
            <div className="text-sm text-gray-600 space-y-2 mb-6">
              <p>This will permanently delete all strategy data for this project:</p>
              <ul className="list-disc list-inside space-y-1 text-gray-500">
                <li>Portfolio Strategy (IFE/EFE scores, IE Matrix)</li>
                <li>Competitive Strategy (assessments, discipline)</li>
                <li>Directional Strategy (directions, scoring, roadmap)</li>
                <li>Core Capabilities (capabilities, measures)</li>
              </ul>
              <p className="text-red-600 font-medium mt-3">
                This action cannot be undone.
              </p>
            </div>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setShowStartFreshDialog(false)}
                disabled={isResetting}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  setIsResetting(true)
                  try {
                    await fetch(`/api/strategies/${projectId}`, { method: 'DELETE' })
                  } catch (err) {
                    console.error('Failed to delete strategy data:', err)
                  }
                  // Reset all UI state
                  setCopilotMode(null)
                  setStrategyMode(null)
                  setExpertSubMode(null)
                  setShowCopilotPanel(false)
                  setCurrentView('landing')
                  saveStrategyMode(null)
                  saveNewModeFields(null, null)
                  setCompletionState({ corporate: false, competitive: false, directional: false, capabilities: false })
                  setPillarsCompletionState({ 'competitive-simplified': false, pillars: false, allocation: false, tactics: false })
                  setStrategySummary({ ieMatrixPosition: '', primaryDiscipline: '', directionsCount: 0, year1DirectionsCount: 0, capabilitiesCount: 0 })
                  setShowStartFreshDialog(false)
                  setIsResetting(false)
                }}
                disabled={isResetting}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors disabled:opacity-50"
              >
                {isResetting ? 'Deleting...' : 'Yes, Start Fresh'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Copilot Panel (guided/pillars mode) */}
      {copilotMode === 'guided' && (
        <StrategyCopilotPanel
          isOpen={showCopilotPanel}
          onClose={() => setShowCopilotPanel(false)}
          mode="guided"
          projectId={projectId}
          currentStep={copilotStep}
          completionState={completionState}
          onStepChange={handleCopilotStepChange}
          onStepComplete={handleStepComplete}
          onStepRegenerate={handleStepRegenerate}
          onAllComplete={handleAllComplete}
          flowMode={strategyMode === 'pillars' ? 'pillars' : 'expert-ai'}
        />
      )}

      {/* Expert Mode Floating Assistant */}
      {copilotMode === 'expert' && currentView === 'strategy' && (
        <StrategyExpertAssistant activeStep={activeTab} />
      )}

      {/* Coherence Review Modal (shown FIRST after all steps complete) */}
      <StrategyCoherenceReview
        isOpen={showCoherence}
        onClose={() => setShowCoherence(false)}
        projectId={projectId}
        onProceedToCelebration={handleProceedToCelebration}
        onGoBackToFix={handleGoBackToFix}
      />

      {/* Celebration Modal (shown AFTER coherence) */}
      <StrategyCelebration
        isOpen={showCelebration}
        onClose={() => setShowCelebration(false)}
        onContinueToPlans={handleContinueToPlans}
        onReviewStrategies={handleReviewStrategies}
        completionStats={{
          ieMatrixPosition: strategySummary.ieMatrixPosition,
          primaryDiscipline: strategySummary.primaryDiscipline,
          directionsCount: strategySummary.directionsCount,
          year1DirectionsCount: strategySummary.year1DirectionsCount,
          capabilitiesCount: strategySummary.capabilitiesCount,
          alignmentScore: coherenceScore,
        }}
      />

      {/* Landing View - Show when no strategy data exists */}
      {currentView === 'landing' && (
        <StrategyLandingView
          onSelectMode={handleSelectMode}
          hasExistingData={hasExistingData}
          onViewResults={() => setCurrentView('strategy')}
        />
      )}

      {/* Strategy View - Show when working on strategies */}
      {currentView === 'strategy' && (
        <div className={`flex flex-col transition-all duration-300 ${showCopilotPanel ? 'mr-[37%]' : ''}`}>
          {/* Sticky Header Section */}
          <div className="sticky top-0 z-20 bg-white shadow-sm">
            <div className="p-4 lg:px-8 lg:pt-4 lg:pb-3">
              <div className="max-w-7xl mx-auto">
                {/* Header */}
                <header className="flex justify-between items-center">
                  <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Strategy Selection</h1>

                  <div className="flex items-center gap-1">
                    {/* Mode Switch Icon */}
                    <button
                      onClick={() => {
                        const newMode = copilotMode === 'expert' ? 'guided' : 'expert'
                        handleSelectMode(newMode)
                      }}
                      className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                      title={copilotMode === 'expert' ? 'Switch to Guided Mode' : 'Switch to Expert Mode'}
                    >
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                      </svg>
                    </button>
                    {/* Chat Icon */}
                    <ChatButton
                      onClick={() => setShowChatPanel(true)}
                      unresolvedCount={commentCounts[activeTab]}
                    />
                    {/* Start Fresh Icon */}
                    <button
                      onClick={() => setShowStartFreshDialog(true)}
                      className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                      title="Start Fresh"
                    >
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                      </svg>
                    </button>
                  </div>
                </header>

                {/* Tab Navigation — only for Expert mode (Pillars mode manages its own tabs internally) */}
                <div className="flex flex-wrap gap-2 mt-4">
                  {strategyMode !== 'pillars' ? (
                    // Expert mode tabs (existing)
                    STRATEGY_STEPS.map((tab) => {
                      const accessible = isTabAccessible(tab.id)
                      const status = getStepStatus(tab.id)
                      const isLocked = status === 'locked'

                      return (
                        <button
                          key={tab.id}
                          onClick={() => {
                            if (accessible) {
                              setActiveTab(tab.id)
                              if (copilotMode === 'guided') {
                                setCopilotStep(tab.id)
                                setShowCopilotPanel(true)
                              }
                            }
                          }}
                          disabled={isLocked}
                          className={`
                            px-4 py-2 rounded-xl font-medium text-sm transition-all flex items-center gap-1.5
                            ${
                              activeTab === tab.id
                                ? 'bg-indigo-600 text-white shadow-md'
                                : isLocked
                                ? 'bg-slate-50 text-slate-400 cursor-not-allowed'
                                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                            }
                          `}
                        >
                          {tab.label}
                          {isLocked && (
                            <svg className="w-3.5 h-3.5 opacity-60" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                            </svg>
                          )}
                        </button>
                      )
                    })
                  ) : null /* Pillars mode: tabs managed inside PillarsMainView */}
                </div>
              </div>
            </div>

            {/* Progress Banner — inside sticky header */}
            <div className="px-4 lg:px-8 pb-2">
              <div className="max-w-7xl mx-auto">
              <div className={`rounded-xl border px-4 py-3 ${
                allComplete
                  ? 'bg-gradient-to-r from-emerald-50/80 to-teal-50/80 border-emerald-200/60'
                  : 'bg-gradient-to-r from-indigo-50/80 to-purple-50/80 border-indigo-200/60'
              }`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-lg shadow-sm flex items-center justify-center ${
                      allComplete ? 'bg-emerald-100' : 'bg-white'
                    }`}>
                      {allComplete ? (
                        <svg className="w-5 h-5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      ) : showCopilotPanel ? (
                        <div className="w-3 h-3 bg-indigo-500 rounded-full animate-pulse" />
                      ) : (
                        <svg className="w-5 h-5 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                        </svg>
                      )}
                    </div>
                    <div>
                      <p className={`text-sm font-bold ${allComplete ? 'text-emerald-800' : 'text-slate-800'}`}>
                        {allComplete
                          ? 'All Strategy Components Complete'
                          : `Strategy Selection Progress — ${completedCount} of ${totalSteps} complete`}
                      </p>
                      <div className="flex items-center gap-3 mt-1">
                        {(strategyMode === 'pillars'
                          ? PILLARS_STEPS
                          : STRATEGY_STEPS
                        ).map((step) => {
                          const isPillar = strategyMode === 'pillars'
                          const isCompleted = isPillar
                            ? pillarsCompletionState[step.id as PillarsTab]
                            : completionState[step.id as StrategyTab]
                          const isCurrentTab = isPillar
                            ? pillarsActiveTab === step.id
                            : activeTab === step.id
                          const status: StepStatus = isCompleted ? 'completed' : isCurrentTab ? 'in_progress' : 'pending'

                          return (
                            <span
                              key={step.id}
                              className={`inline-flex items-center gap-1 text-xs font-medium ${
                                status === 'completed'
                                  ? 'text-emerald-600'
                                  : status === 'in_progress'
                                  ? 'text-amber-600'
                                  : 'text-slate-400'
                              }`}
                            >
                              {status === 'completed' && (
                                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                </svg>
                              )}
                              {status === 'in_progress' && (
                                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                              )}
                              {status === 'pending' && '○'}
                              {step.label}
                            </span>
                          )
                        })}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {showCopilotPanel ? (
                      <span className="text-xs font-medium text-indigo-600 bg-indigo-100 px-3 py-1 rounded-full">
                        Copilot Active
                      </span>
                    ) : !allComplete ? (
                      <button
                        onClick={() => setShowCopilotPanel(true)}
                        className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-lg transition-colors flex items-center gap-2 shadow-md shadow-indigo-200"
                      >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        {strategyMode === 'pillars'
                          ? (() => {
                              const step = PILLARS_STEPS.find(s => !pillarsCompletionState[s.id])
                              return step ? `Continue: ${step.label}` : 'Open Copilot'
                            })()
                          : (() => {
                              const nextStep = getNextIncompleteStep()
                              const nextLabel = nextStep ? STRATEGY_STEPS.find(s => s.id === nextStep)?.label : null
                              return nextLabel ? `Continue: ${nextLabel}` : 'Continue'
                            })()
                        }
                      </button>
                    ) : (
                      <button
                        onClick={() => {
                          if (strategyMode === 'pillars') {
                            // For pillars mode: open copilot panel (which shows coherence review summary + button)
                            setShowCopilotPanel(true)
                          } else {
                            setShowCoherence(true)
                          }
                        }}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-lg transition-colors flex items-center gap-2"
                      >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        Review Alignment
                      </button>
                    )}
                  </div>
                </div>
              </div>
              </div>
            </div>
            <div className="h-px bg-slate-200" />
          </div>

          {/* Scrollable Content */}
          <div className="flex-1 px-4 py-4 lg:px-8 lg:pb-8">
            <div className="max-w-7xl mx-auto">
              {/* Alerts */}
              {error && <Alert type="error" message={error} onClose={() => setError(null)} />}

              {/* Tab Content */}
              <div className="min-h-[400px]">
                {strategyMode === 'pillars' ? (
                  // Pillars mode: 2-level tab structure managed by PillarsMainView
                  <PillarsMainView
                    projectId={projectId}
                    onActiveTabChange={(step) => setPillarsActiveTab(step as PillarsTab)}
                  />
                ) : copilotMode === 'guided' ? (
                  // Expert + AI mode: show guided views that receive data from copilot via events
                  <>
                    {activeTab === 'corporate' && <CorporateGuidedView projectId={projectId} />}
                    {activeTab === 'competitive' && <CompetitiveGuidedView projectId={projectId} />}
                    {activeTab === 'directional' && <DirectionalGuidedView projectId={projectId} />}
                    {activeTab === 'capabilities' && <CapabilitiesGuidedView projectId={projectId} />}
                  </>
                ) : (
                  // Expert + Manual mode: show full interactive components
                  <>
                    {activeTab === 'corporate' && <CorporateStrategy projectId={projectId} />}
                    {activeTab === 'competitive' && <CompetitiveStrategy projectId={projectId} />}
                    {activeTab === 'directional' && <DirectionalStrategy projectId={projectId} />}
                    {activeTab === 'capabilities' && <CoreCapabilities projectId={projectId} />}
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Floating Copilot Button — visible when panel is closed in guided mode */}
      {!showCopilotPanel && copilotMode === 'guided' && currentView === 'strategy' && (
        <button
          onClick={() => setShowCopilotPanel(true)}
          className="group fixed right-0 top-1/2 -translate-y-1/2 z-50
            bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-semibold
            rounded-l-xl shadow-lg shadow-indigo-200 hover:shadow-xl
            transition-all duration-300 ease-out flex items-center overflow-hidden"
          title="Open Strategy Copilot"
        >
          <div className="flex items-center gap-2 px-3 py-3 group-hover:px-4">
            <svg className="w-5 h-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
            </svg>
            <span className="text-sm tracking-wide whitespace-nowrap
              max-w-0 group-hover:max-w-[150px] overflow-hidden
              transition-all duration-300 ease-out opacity-0 group-hover:opacity-100">
              Strategy Copilot
            </span>
          </div>
        </button>
      )}
    </ProjectLayout>
  )
}
