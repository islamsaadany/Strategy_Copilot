'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { createPortal } from 'react-dom'
import {
  CORPORATE_STRATEGY_MESSAGES,
  DIRECTIONAL_STRATEGY_MESSAGES,
  CAPABILITIES_MESSAGES,
} from '@/lib/utils/copilotMessages'
import { usePillarsCopilotFlow, PILLARS_STEP_CONFIG, type PillarsStep as PillarsStepType } from '@/lib/hooks/usePillarsCopilotFlow'
import { PillarsCoherenceReview } from './PillarsCoherenceReview'

// ─── Type Definitions ───────────────────────────────────────────────────────

type StrategyStep = 'corporate' | 'competitive' | 'directional' | 'capabilities'
type CompetitiveSubStep = 'assessment' | 'discipline'
type DirectionalSubStep = 'identification' | 'prioritize' | 'mapping' | 'themes'
type CapabilitiesSubStep = 'suggest' | 'select' | 'measures'
type ViewState = 'ready' | 'loading' | 'presenting' | 'discussing' | 'adjusting' | 'confirmed' | 'transitioning' | 'error'

interface StrategyCopilotPanelProps {
  isOpen: boolean
  onClose: () => void
  mode: 'guided' | 'expert'
  projectId: string
  currentStep: StrategyStep
  completionState: Record<StrategyStep, boolean>
  onStepChange: (step: StrategyStep) => void
  onStepComplete: (step: StrategyStep) => void
  onStepRegenerate: (step: StrategyStep) => void
  onAllComplete: () => void
  flowMode?: 'pillars' | 'expert-ai'  // new: which flow to use in the copilot
}

// Corporate guided data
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
}

// Competitive guided data — results-based (gap analysis format)
interface CompetitiveGuidedTotals {
  btc: number
  bts: number
  bp: number
  total: number
}

interface CompetitiveGuidedZone {
  label: string
  color: string
  bg: string
  border: string
  textColor: string
}

interface CompetitiveGuidedData {
  externalTotals: CompetitiveGuidedTotals
  internalTotals: CompetitiveGuidedTotals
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

// Directional guided data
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

// Capabilities guided data
interface CapabilityItem {
  id: string
  name: string
  type: string
  category: string
  rationale: string
  keyMeasures: string[]
  keyTactics: string[]
  owner: string
  keep?: boolean
}

// ─── Step Config ────────────────────────────────────────────────────────────

const STEPS: { id: StrategyStep; label: string; shortLabel: string }[] = [
  { id: 'corporate', label: 'Portfolio Strategy', shortLabel: 'Portfolio' },
  { id: 'competitive', label: 'Competitive Strategy', shortLabel: 'Competitive' },
  { id: 'directional', label: 'Directional Strategy', shortLabel: 'Directional' },
  { id: 'capabilities', label: 'Strategic Capabilities', shortLabel: 'Capabilities' },
]

const COMPETITIVE_SUB_STEPS: { id: CompetitiveSubStep; label: string }[] = [
  { id: 'assessment', label: 'Assessment' },
  { id: 'discipline', label: 'Discipline' },
]

const DIRECTIONAL_SUB_STEPS: { id: DirectionalSubStep; label: string }[] = [
  { id: 'identification', label: 'Identify' },
  { id: 'prioritize', label: 'Score' },
  { id: 'mapping', label: 'Map' },
  { id: 'themes', label: 'Themes' },
]

const CAPABILITIES_SUB_STEPS: { id: CapabilitiesSubStep; label: string }[] = [
  { id: 'suggest', label: 'Suggest' },
  { id: 'select', label: 'Select' },
  { id: 'measures', label: 'Measures' },
]

// ─── IE Matrix Helper ──────────────────────────────────────────────────────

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

// ─── Main Component ─────────────────────────────────────────────────────────

export function StrategyCopilotPanel({
  isOpen,
  onClose,
  mode,
  projectId,
  currentStep,
  completionState,
  onStepChange,
  onStepComplete,
  onStepRegenerate,
  onAllComplete,
  flowMode = 'expert-ai',
}: StrategyCopilotPanelProps) {
  const isPillarsMode = flowMode === 'pillars'

  // Pillars flow hook (only active when flowMode === 'pillars')
  const pillarsFlow = usePillarsCopilotFlow({
    projectId,
    onStepChange: (step: string) => onStepChange(step as StrategyStep),
    onStepComplete: (step: string) => onStepComplete(step as StrategyStep),
    onAllComplete,
  })

  const panelRef = useRef<HTMLDivElement>(null)
  const abortControllerRef = useRef<AbortController | null>(null)

  // Pillars coherence review modal (managed here so it has access to pillarsFlow data)
  const [showPillarsCoherenceModal, setShowPillarsCoherenceModal] = useState(false)

  // View state
  const [viewState, setViewState] = useState<ViewState>('loading')
  const [loadingMessage, setLoadingMessage] = useState('Preparing your assessment...')
  const [loadingProgress, setLoadingProgress] = useState(0)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  // Panel size: default (35%) | expanded (55%) | maximized (full-width to sidebar)
  const [panelSize, setPanelSize] = useState<'default' | 'expanded' | 'maximized'>('default')

  // Corporate data
  const [corporateData, setCorporateData] = useState<CorporateGuidedData | null>(null)

  // Competitive data
  const [competitiveSubStep, setCompetitiveSubStep] = useState<CompetitiveSubStep>('assessment')
  const [competitiveData, setCompetitiveData] = useState<CompetitiveGuidedData | null>(null)
  const [competitiveOutcome, setCompetitiveOutcome] = useState<any>(null)

  // Corporate adjust state
  const [corporateAdjusted, setCorporateAdjusted] = useState(false)

  // Directional data
  const [directionalSubStep, setDirectionalSubStep] = useState<DirectionalSubStep>('identification')
  const [directions, setDirections] = useState<DirectionItem[]>([])
  const [selectedDirections, setSelectedDirections] = useState<Set<string>>(new Set())
  const [directionCases, setDirectionCases] = useState<DirectionCase[]>([])
  const [directionRankings, setDirectionRankings] = useState<DirectionRanking[]>([])
  const [yearPlan, setYearPlan] = useState<YearPlan | null>(null)
  const [themesData, setThemesData] = useState<any>(null)

  // Capabilities data
  const [capabilitiesSubStep, setCapabilitiesSubStep] = useState<CapabilitiesSubStep>('suggest')
  const [capabilities, setCapabilities] = useState<CapabilityItem[]>([])

  // Discussion
  const [discussionInput, setDiscussionInput] = useState('')
  const [vpcDiscussionInput, setVpcDiscussionInput] = useState('')
  const [allocationChatInput, setAllocationChatInput] = useState('')
  const [discussionMessages, setDiscussionMessages] = useState<{ role: 'user' | 'ai'; content: string }[]>([])
  const [discussionLoading, setDiscussionLoading] = useState(false)

  // Tracks sub-steps whose downstream data may be stale after a partial regeneration
  const [staleSubSteps, setStaleSubSteps] = useState<Set<string>>(new Set())

  // Explanation text from AI generation (conversational paragraph)
  const [corporateExplanation, setCorporateExplanation] = useState('')
  const [competitiveExplanation, setCompetitiveExplanation] = useState('')
  const [directionalExplanation, setDirectionalExplanation] = useState('')
  const [capabilitiesExplanation, setCapabilitiesExplanation] = useState('')

  // Mount animation
  const [mounted, setMounted] = useState(false)
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    if (isOpen) {
      setMounted(true)
      const timer = setTimeout(() => setIsVisible(true), 10)
      return () => clearTimeout(timer)
    } else {
      setIsVisible(false)
      const timer = setTimeout(() => setMounted(false), 300)
      return () => clearTimeout(timer)
    }
  }, [isOpen])

  // iOS keyboard handling
  useEffect(() => {
    if (!isOpen) return
    const vv = window.visualViewport
    if (!vv) return
    const onResize = () => {
      const panel = panelRef.current
      if (!panel) return
      panel.style.height = `${vv.height}px`
    }
    onResize()
    vv.addEventListener('resize', onResize)
    return () => {
      vv.removeEventListener('resize', onResize)
      if (panelRef.current) panelRef.current.style.height = ''
    }
  }, [isOpen])

  // When step changes or panel reopens, show appropriate state
  useEffect(() => {
    if (!isOpen || mode !== 'guided') return
    if (completionState[currentStep]) {
      setViewState('confirmed')
    } else {
      // Check if we already have generated data in component state (e.g. user closed panel and reopened)
      const hasData =
        (currentStep === 'corporate' && corporateData !== null) ||
        (currentStep === 'competitive' && competitiveData !== null) ||
        (currentStep === 'directional' && directions.length > 0) ||
        (currentStep === 'capabilities' && capabilities.length > 0)
      if (hasData) {
        setViewState('presenting')
      } else {
        setViewState('ready')
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentStep, isOpen, mode, completionState])

  // Pillars mode: no auto-load — each step shows a 'ready' intro first
  // (The hook initializes to 'ready' and transitions to 'ready' after each confirm)

  // ─── Listen for tab events (edits from guided views) ─────────────────────

  useEffect(() => {
    const handleTabAdjust = (event: Event) => {
      const { ifeScore, efeScore } = (event as CustomEvent).detail
      if (corporateData && typeof ifeScore === 'number' && typeof efeScore === 'number') {
        const ieResult = calculateIEPosition(ifeScore, efeScore)
        const updated: CorporateGuidedData = {
          ...corporateData,
          ifeScore, efeScore,
          ifeLabel: ifeScore >= 3.0 ? 'Strong' : ifeScore >= 2.0 ? 'Average' : 'Weak',
          efeLabel: efeScore >= 3.0 ? 'High' : efeScore >= 2.0 ? 'Medium' : 'Low',
          ieMatrixPosition: ieResult.position,
          ieMatrixZone: ieResult.zone,
          strategicImplication: ieResult.zoneName === 'Grow & Build'
            ? 'Your adjusted scores place you in a growth position. Focus on aggressive expansion strategies.'
            : ieResult.zoneName === 'Hold & Maintain'
            ? 'Your adjusted scores indicate a stable position. Focus on protecting current market share.'
            : 'Your adjusted scores suggest a defensive posture. Consider consolidating resources.',
        }
        setCorporateData(updated)
        setCorporateAdjusted(true)
      }
    }
    window.addEventListener('tab:corporate-adjust', handleTabAdjust)
    return () => window.removeEventListener('tab:corporate-adjust', handleTabAdjust)
  }, [corporateData])

  // Listen for directional selection changes from tab
  useEffect(() => {
    const handleTabSelection = (event: Event) => {
      const { selectedIds } = (event as CustomEvent).detail
      if (Array.isArray(selectedIds)) {
        setSelectedDirections(new Set<string>(selectedIds))
      }
    }
    window.addEventListener('tab:directional-selection', handleTabSelection)
    return () => window.removeEventListener('tab:directional-selection', handleTabSelection)
  }, [])

  // Listen for directional score edits from tab
  useEffect(() => {
    const handleTabScores = (event: Event) => {
      const { rankings } = (event as CustomEvent).detail
      if (Array.isArray(rankings)) {
        setDirectionRankings(rankings)
      }
    }
    window.addEventListener('tab:directional-scores', handleTabScores)
    return () => window.removeEventListener('tab:directional-scores', handleTabScores)
  }, [])

  // Listen for year plan edits from tab (user toggling X marks)
  useEffect(() => {
    const handleTabYearPlan = (event: Event) => {
      const { yearPlan: updated } = (event as CustomEvent).detail
      if (updated) {
        setYearPlan(updated)
      }
    }
    window.addEventListener('tab:directional-yearplan', handleTabYearPlan)
    return () => window.removeEventListener('tab:directional-yearplan', handleTabYearPlan)
  }, [])

  // Listen for capabilities selection changes from tab
  useEffect(() => {
    const handleTabCapabilities = (event: Event) => {
      const { capabilities: updatedCaps } = (event as CustomEvent).detail
      if (Array.isArray(updatedCaps)) {
        setCapabilities(updatedCaps)
      }
    }
    window.addEventListener('tab:capabilities-selection', handleTabCapabilities)
    return () => window.removeEventListener('tab:capabilities-selection', handleTabCapabilities)
  }, [])

  // Listen for competitive score edits from tab
  useEffect(() => {
    const handleTabCompetitive = (event: Event) => {
      const { data: updatedData } = (event as CustomEvent).detail
      if (updatedData) {
        setCompetitiveData(updatedData)
      }
    }
    window.addEventListener('tab:competitive-adjust', handleTabCompetitive)
    return () => window.removeEventListener('tab:competitive-adjust', handleTabCompetitive)
  }, [])

  // ─── Broadcast data to main content area (guided views) ──────────────────

  // Corporate broadcast is one-shot — fired inside loadCorporateData(), not reactively

  // Competitive broadcast
  useEffect(() => {
    if (currentStep !== 'competitive' || mode !== 'guided') return
    if (!competitiveData && !competitiveOutcome) return
    window.dispatchEvent(new CustomEvent('copilot:competitive-update', {
      detail: {
        data: competitiveData,
        outcome: competitiveOutcome,
        phase: competitiveSubStep,
      },
    }))
  }, [currentStep, mode, competitiveData, competitiveOutcome, competitiveSubStep])

  // Directional broadcast
  useEffect(() => {
    if (currentStep !== 'directional' || mode !== 'guided') return
    const tabMap: Record<DirectionalSubStep, string> = { identification: 'directions', prioritize: 'scoring', mapping: 'mapping', themes: 'themes' }
    window.dispatchEvent(new CustomEvent('copilot:directional-update', {
      detail: {
        directions,
        selectedIds: Array.from(selectedDirections),
        cases: directionCases,
        rankings: directionRankings,
        yearPlan,
        themesData,
        activeTab: tabMap[directionalSubStep] || 'directions',
      },
    }))
  }, [currentStep, mode, directions, selectedDirections, directionCases, directionRankings, yearPlan, themesData, directionalSubStep])

  // Capabilities broadcast
  useEffect(() => {
    if (currentStep !== 'capabilities' || mode !== 'guided') return
    if (capabilities.length === 0) return
    window.dispatchEvent(new CustomEvent('copilot:capabilities-update', {
      detail: { capabilities, subStep: capabilitiesSubStep },
    }))
  }, [currentStep, mode, capabilities, capabilitiesSubStep])

  // ─── Data Loading ──────────────────────────────────────────────────────────

  const handleCancelLoading = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
      abortControllerRef.current = null
    }
    setViewState('ready')
    setLoadingProgress(0)
  }, [])

  // Cycle panel size: default → expanded → default (must be before early return to keep hook count stable)
  const toggleExpanded = useCallback(() => {
    setPanelSize(prev => {
      const next = prev === 'default' ? 'expanded' : 'default'
      window.dispatchEvent(new CustomEvent('copilot:resize', { detail: { expanded: next !== 'default' } }))
      return next
    })
  }, [])

  // Maximize panel to full width (sidebar edge)
  const toggleMaximized = useCallback(() => {
    setPanelSize(prev => {
      const next = prev === 'maximized' ? 'default' : 'maximized'
      window.dispatchEvent(new CustomEvent('copilot:resize', { detail: { expanded: next !== 'default' } }))
      return next
    })
  }, [])

  const loadStepData = async (step: StrategyStep, skipCache = false) => {
    // Abort any previous in-flight request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
    }
    const controller = new AbortController()
    abortControllerRef.current = controller

    setViewState('loading')
    setErrorMessage(null)

    try {
      switch (step) {
        case 'corporate':
          await loadCorporateData(controller.signal, skipCache)
          break
        case 'competitive':
          setCompetitiveSubStep('assessment')
          await loadCompetitiveData(controller.signal, skipCache)
          break
        case 'directional': {
          setDirectionalSubStep('identification')
          // Load directions (cases are now inline with identification)
          await loadDirectionalData('identification', controller.signal, skipCache)
          break
        }
        case 'capabilities':
          setCapabilitiesSubStep('suggest')
          await loadCapabilitiesData(controller.signal, skipCache)
          break
      }
    } catch (err) {
      // Don't show error if user cancelled
      if (err instanceof DOMException && err.name === 'AbortError') return
      console.error(`Failed to load ${step} data:`, err)
      setErrorMessage(err instanceof Error ? err.message : 'An unexpected error occurred')
      setViewState('error')
    }
  }

  const loadCorporateData = async (signal?: AbortSignal, skipCache = false) => {
    setLoadingMessage(CORPORATE_STRATEGY_MESSAGES.INIT)
    setLoadingProgress(20)

    const response = await fetch('/api/strategies/corporate/generate-guided', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ projectId, skipCache }),
      signal,
    })

    setLoadingProgress(80)
    const data = await response.json()

    if (!data.success) {
      throw new Error(data.error || 'Failed to generate corporate strategy')
    }

    setCorporateData(data.data)
    setCorporateExplanation(data.data.explanation || '')
    setLoadingProgress(100)
    setViewState('presenting')

    // One-shot broadcast to tab (only on generate/regenerate, never reactively)
    window.dispatchEvent(new CustomEvent('copilot:corporate-update', {
      detail: { data: data.data },
    }))
  }

  const loadCompetitiveData = async (signal?: AbortSignal, skipCache = false) => {
    setLoadingMessage('Analyzing your competitive landscape...')
    setLoadingProgress(20)

    const response = await fetch('/api/strategies/competitive/generate-guided', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ projectId, skipCache }),
      signal,
    })

    setLoadingProgress(80)
    const data = await response.json()

    if (!data.success) {
      throw new Error(data.error || 'Failed to generate competitive strategy')
    }

    setCompetitiveData(data.data)
    setCompetitiveExplanation(data.data.explanation || '')
    setLoadingProgress(100)
    setViewState('presenting')
  }

  const loadDirectionalData = async (subStep: DirectionalSubStep, signal?: AbortSignal, skipCache = false) => {
    setLoadingMessage(
      subStep === 'identification' ? DIRECTIONAL_STRATEGY_MESSAGES.IDENTIFY_INIT
      : subStep === 'prioritize' ? DIRECTIONAL_STRATEGY_MESSAGES.SCORE_INIT
      : DIRECTIONAL_STRATEGY_MESSAGES.MAP_INIT
    )
    setLoadingProgress(20)

    const actionMap: Record<string, string> = { 'identification': 'identify', 'prioritize': 'score', 'mapping': 'map' }
    const body: any = { projectId, action: actionMap[subStep], skipCache }

    if (subStep === 'prioritize' || subStep === 'mapping') {
      let selectedDirs = directions.filter(d => selectedDirections.has(d.id))

      // For prioritize: merge case data INTO direction objects (API reads d.case)
      if (subStep === 'prioritize') {
        selectedDirs = selectedDirs.map(d => {
          const dirCase = directionCases.find(c => c.directionId === d.id)
          return dirCase ? { ...d, case: dirCase } : d
        })
      }

      // For mapping: merge ranking data INTO direction objects (API reads d.score, d.urgency, etc.)
      if (subStep === 'mapping') {
        selectedDirs = selectedDirs.map(d => {
          const ranking = directionRankings.find(r => r.directionId === d.id)
          return ranking ? { ...d, score: ranking.score, urgency: ranking.urgency, importance: ranking.importance, ease: ranking.ease } : d
        })
      }

      body.directions = selectedDirs
    }

    const response = await fetch('/api/strategies/directional/generate-guided', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal,
    })

    setLoadingProgress(80)

    if (!response.ok) {
      let errMsg = `Server error (${response.status})`
      try {
        const errData = await response.json()
        errMsg = errData.error || errMsg
      } catch {
        // Response body is empty or not JSON (e.g. timeout)
        if (response.status === 504) errMsg = 'Request timed out. The AI is taking too long — please try again.'
      }
      throw new Error(errMsg)
    }

    let data: any
    try {
      data = await response.json()
    } catch {
      throw new Error('Invalid response from server. Please try again.')
    }

    if (!data.success) {
      throw new Error(data.error || 'Failed to generate directional strategy')
    }

    if (subStep === 'identification') {
      const dirs = data.data.directions || []
      if (dirs.length === 0) {
        throw new Error('No strategic directions were generated. Please try again.')
      }
      setDirections(dirs)
      setDirectionalExplanation(data.data.explanation || '')
      const recommended = new Set<string>(dirs.filter((d: DirectionItem) => d.recommended).map((d: DirectionItem) => d.id))
      setSelectedDirections(recommended)

      // Extract inline case data (merged with identification in Phase C)
      const inlineCases = dirs
        .filter((d: any) => d.factorsFor || d.factorsAgainst || d.costOfLostOpportunity)
        .map((d: any) => ({
          directionId: d.id,
          factorsFor: d.factorsFor || [],
          factorsAgainst: d.factorsAgainst || [],
          costOfLostOpportunity: d.costOfLostOpportunity || '',
        }))
      if (inlineCases.length > 0) {
        setDirectionCases(inlineCases)
      }

      setLoadingProgress(90)
      setViewState('presenting')
      return dirs
    } else if (subStep === 'prioritize') {
      setDirectionRankings(data.data.rankings || [])
      setDirectionalExplanation(data.data.explanation || '')
    } else if (subStep === 'mapping') {
      setYearPlan(data.data.yearPlan || null)
      setDirectionalExplanation(data.data.explanation || '')
    }

    setLoadingProgress(100)
    setViewState('presenting')
  }

  const loadCapabilitiesData = async (signal?: AbortSignal, skipCache = false) => {
    setLoadingMessage(CAPABILITIES_MESSAGES.INIT)
    setLoadingProgress(20)

    const response = await fetch('/api/strategies/capabilities/generate-guided', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ projectId, skipCache }),
      signal,
    })

    setLoadingProgress(80)
    const data = await response.json()

    if (!data.success) {
      throw new Error(data.error || 'Failed to generate capabilities')
    }

    const caps = (data.data.capabilities || []).map((c: CapabilityItem) => ({ ...c, keep: true }))
    setCapabilities(caps)
    setCapabilitiesExplanation(data.data.explanation || '')
    setLoadingProgress(100)
    setViewState('presenting')
  }

  // ─── Confirm/Advance Handlers ─────────────────────────────────────────────

  const handleConfirmCorporate = async () => {
    // Request latest scores from the tab (user may have edited them)
    try {
      const latestScores = await new Promise<{ ifeScore: number; efeScore: number; detailedScoring?: any } | null>((resolve) => {
        const timeout = setTimeout(() => resolve(null), 500)
        const handler = (e: Event) => {
          clearTimeout(timeout)
          window.removeEventListener('tab:corporate-scores', handler)
          resolve((e as CustomEvent).detail)
        }
        window.addEventListener('tab:corporate-scores', handler)
        window.dispatchEvent(new CustomEvent('copilot:request-corporate-scores'))
      })

      if (latestScores && corporateData) {
        const hasChanges = latestScores.ifeScore !== corporateData.ifeScore || latestScores.efeScore !== corporateData.efeScore
        if (hasChanges) {
          // Update copilot state with latest scores from tab
          const ieResult = calculateIEPosition(latestScores.ifeScore, latestScores.efeScore)
          setCorporateData(prev => prev ? { ...prev, ifeScore: latestScores.ifeScore, efeScore: latestScores.efeScore, ieMatrixPosition: ieResult.position, ieMatrixZone: ieResult.zone } : prev)
          // Persist to DB
          await fetch('/api/strategies/corporate/adjust', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              projectId,
              ifeScore: latestScores.ifeScore,
              efeScore: latestScores.efeScore,
            }),
          })
        }
      }
    } catch (err) {
      console.error('Failed to sync/persist corporate scores:', err)
    }
    setCorporateAdjusted(false)
    setViewState('confirmed')
    onStepComplete('corporate')
    // Auto-advance to next step
    setTimeout(() => {
      setViewState('transitioning')
      setTimeout(() => {
        onStepChange('competitive')
      }, 500)
    }, 800)
  }

  const handleConfirmCompetitive = async () => {
    if (competitiveSubStep === 'assessment') {
      // Step 1 → Step 2: Generate discipline/outcome
      setCompetitiveSubStep('discipline')
      setViewState('loading')
      setLoadingMessage('Generating competitive discipline...')
      setLoadingProgress(20)

      // Abort any previous in-flight request
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
      }
      const controller = new AbortController()
      abortControllerRef.current = controller

      try {
        await loadCompetitiveDiscipline(controller.signal)
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return
        console.error('[Copilot] Failed to load competitive discipline:', err)
        setErrorMessage(err instanceof Error ? err.message : 'Failed to generate discipline. Please try again.')
        setViewState('error')
      }
    } else {
      // Step 2 → Directional: Discipline confirmed, advance
      setViewState('confirmed')
      onStepComplete('competitive')

      // Broadcast final competitive data including outcome
      window.dispatchEvent(new CustomEvent('copilot:competitive-update', {
        detail: {
          data: competitiveData,
          outcome: competitiveOutcome,
          phase: 'complete',
        },
      }))

      setTimeout(() => {
        setViewState('transitioning')
        setTimeout(() => {
          onStepChange('directional')
        }, 500)
      }, 800)
    }
  }

  const loadCompetitiveDiscipline = async (signal?: AbortSignal, skipCache?: boolean) => {
    if (!competitiveData) {
      throw new Error('No competitive data available')
    }

    setLoadingMessage('Generating competitive discipline...')
    setLoadingProgress(30)

    // Determine the recommended discipline key
    const extDirection = competitiveData.externalDirection?.[0]?.toLowerCase() as 'btc' | 'bts' | 'bp' | undefined
    const recommendedDiscipline = extDirection || 'btc'

    const response = await fetch('/api/strategies/competitive/outcome/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        projectId,
        recommendedDiscipline,
        externalTotals: competitiveData.externalTotals,
        internalTotals: competitiveData.internalTotals,
        externalDirection: competitiveData.externalDirection,
        internalDirection: competitiveData.internalDirection,
        skipCache,
      }),
      signal,
    })

    setLoadingProgress(80)
    const data = await response.json()

    if (!data.success) {
      throw new Error(data.error || 'Failed to generate competitive discipline')
    }

    const outcome = data.data.outcome
    setCompetitiveOutcome(outcome)
    setCompetitiveExplanation(data.data.explanation || '')
    setLoadingProgress(100)

    // Broadcast discipline data to CompetitiveStrategy tab
    window.dispatchEvent(new CustomEvent('copilot:competitive-update', {
      detail: {
        data: competitiveData,
        outcome,
        phase: 'discipline',
      },
    }))

    setViewState('presenting')
  }

  const handleConfirmDirectionalSubStep = async () => {
    const subStepOrder: DirectionalSubStep[] = ['identification', 'prioritize', 'mapping', 'themes']
    const currentIdx = subStepOrder.indexOf(directionalSubStep)

    if (currentIdx < subStepOrder.length - 1) {
      const nextSubStep = subStepOrder[currentIdx + 1]
      setDirectionalSubStep(nextSubStep)
      setViewState('loading')

      // Abort any previous in-flight request
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
      }
      const controller = new AbortController()
      abortControllerRef.current = controller

      try {
        if (nextSubStep === 'themes') {
          await loadDirectionalThemes(controller.signal)
        } else {
          await loadDirectionalData(nextSubStep, controller.signal)
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return
        console.error(`[Copilot] Failed to load directional sub-step "${nextSubStep}":`, err)
        setErrorMessage(err instanceof Error ? err.message : 'Failed to load data. Please try again.')
        setViewState('error')
      }
    } else {
      // All sub-steps done
      setViewState('confirmed')
      onStepComplete('directional')
      setTimeout(() => {
        setViewState('transitioning')
        setTimeout(() => {
          onStepChange('capabilities')
        }, 500)
      }, 800)
    }
  }

  const loadDirectionalThemes = async (signal?: AbortSignal) => {
    if (!yearPlan) {
      throw new Error('Year plan is required. Please complete the mapping step first.')
    }

    setLoadingMessage('Generating themes and tactics...')
    setLoadingProgress(30)

    const selectedDirs = directions.filter(d => selectedDirections.has(d.id))

    const response = await fetch('/api/strategies/directional/generate-guided', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        projectId,
        action: 'themes',
        directions: selectedDirs,
        yearPlan,
      }),
      signal,
    })

    setLoadingProgress(80)
    const data = await response.json()

    if (!data.success) {
      throw new Error(data.error || 'Failed to generate themes')
    }

    setThemesData(data.data.themes)
    setDirectionalExplanation(data.data.explanation || '')
    setLoadingProgress(100)
    setViewState('presenting')
  }

  const handleConfirmCapabilities = async () => {
    if (capabilitiesSubStep === 'suggest') {
      // Step 1 → Step 2: Move to selection view
      setCapabilitiesSubStep('select')
      setViewState('presenting')
    } else if (capabilitiesSubStep === 'select') {
      // Step 2 → Step 3: Generate measures for selected capabilities
      setCapabilitiesSubStep('measures')
      setViewState('loading')
      setLoadingMessage('Generating measures and tactics...')
      setLoadingProgress(20)

      // Abort any previous in-flight request
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
      }
      const controller = new AbortController()
      abortControllerRef.current = controller

      try {
        await loadCapabilitiesMeasures(controller.signal)
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return
        console.error('[Copilot] Failed to generate measures:', err)
        setErrorMessage(err instanceof Error ? err.message : 'Failed to generate measures. Please try again.')
        setViewState('error')
      }
    } else {
      // Step 3 → Finalize: All done
      setViewState('confirmed')
      onStepComplete('capabilities')
      const allDone = Object.values({ ...completionState, capabilities: true }).every(Boolean)
      if (allDone) {
        setTimeout(() => onAllComplete(), 1000)
      }
    }
  }

  const loadCapabilitiesMeasures = async (signal?: AbortSignal) => {
    // Filter to only kept capabilities
    const keptCapabilities = capabilities.filter(c => c.keep !== false)
    if (keptCapabilities.length === 0) {
      throw new Error('No capabilities selected. Please keep at least one capability.')
    }

    setLoadingMessage('Generating detailed measures...')
    setLoadingProgress(40)

    const response = await fetch('/api/strategies/capabilities/generate-measures', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        projectId,
        capabilities: keptCapabilities.map(c => ({
          id: c.id,
          name: c.name,
          type: c.type,
          category: c.category,
          rationale: c.rationale,
        })),
      }),
      signal,
    })

    setLoadingProgress(80)
    const data = await response.json()

    if (!data.success) {
      throw new Error(data.error || 'Failed to generate measures')
    }

    // Merge measures back into capabilities
    const measuresMap = new Map<string, any>()
    if (data.data.measures && Array.isArray(data.data.measures)) {
      for (const m of data.data.measures) {
        measuresMap.set(m.capabilityId, m)
      }
    }

    setCapabilities(prev => prev.map(cap => {
      const m = measuresMap.get(cap.id)
      if (m) {
        return {
          ...cap,
          keyMeasures: m.keyMeasures || cap.keyMeasures,
          keyTactics: m.keyTactics || cap.keyTactics,
        }
      }
      return cap
    }))

    setCapabilitiesExplanation(data.data.explanation || '')
    setLoadingProgress(100)
    setViewState('presenting')
  }

  // ─── Render: Loading State ────────────────────────────────────────────────

  const renderLoading = () => (
    <div className="flex-1 flex flex-col items-center justify-center px-6 py-12">
      <div className="w-16 h-16 bg-gradient-to-br from-indigo-100 to-indigo-200 rounded-2xl flex items-center justify-center shadow-md mb-6">
        <svg className="animate-spin h-8 w-8 text-indigo-600" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
        </svg>
      </div>
      <p className="text-sm font-semibold text-slate-700 mb-2">{loadingMessage}</p>
      <div className="w-48 h-1.5 bg-slate-200 rounded-full overflow-hidden">
        <div
          className="h-full bg-indigo-500 rounded-full transition-all duration-500"
          style={{ width: `${loadingProgress}%` }}
        />
      </div>
      <button
        onClick={handleCancelLoading}
        className="mt-6 px-4 py-2 text-sm text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
      >
        Cancel
      </button>
    </div>
  )

  // ─── Render: Error State ──────────────────────────────────────────────────

  const renderError = () => (
    <div className="flex-1 flex flex-col items-center justify-center px-6 py-12">
      <div className="w-16 h-16 bg-red-100 rounded-2xl flex items-center justify-center mb-6">
        <svg className="w-8 h-8 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
        </svg>
      </div>
      <p className="text-sm font-semibold text-red-700 mb-2">Something went wrong</p>
      <p className="text-xs text-red-500 text-center mb-4 max-w-xs">{errorMessage}</p>
      <button
        onClick={() => {
          if (currentStep === 'directional' && directionalSubStep !== 'identification') {
            // Retry just the current sub-step instead of restarting from identification
            setViewState('loading')
            setErrorMessage(null)
            const controller = new AbortController()
            abortControllerRef.current = controller
            const retryFn = directionalSubStep === 'themes'
              ? loadDirectionalThemes(controller.signal)
              : loadDirectionalData(directionalSubStep, controller.signal, true)
            retryFn.catch(err => {
              if (err instanceof DOMException && err.name === 'AbortError') return
              setErrorMessage(err instanceof Error ? err.message : 'Failed to load data. Please try again.')
              setViewState('error')
            })
          } else {
            loadStepData(currentStep, true)
          }
        }}
        className="px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition-colors"
      >
        Try Again
      </button>
    </div>
  )

  // ─── Render: Ready State (intro before generation) ──────────────────────

  const STEP_INTROS: Record<StrategyStep, { icon: string; title: string; description: string; buttonLabel: string }> = {
    corporate: {
      icon: '📊',
      title: 'Portfolio Strategy Analysis',
      description: 'I\'ll analyze your SWOT and Foundation data to determine your strategic position using the IFE/EFE framework and IE Matrix. You\'ll be able to review, adjust, and confirm the results.',
      buttonLabel: 'Analyze My Position',
    },
    competitive: {
      icon: '🎯',
      title: 'Competitive Strategy Analysis',
      description: 'Based on your IE Matrix position, I\'ll recommend a competitive focus across the three value disciplines: Best Total Cost, Best Total Solution, and Best Product.',
      buttonLabel: 'Analyze Competitive Focus',
    },
    directional: {
      icon: '🧭',
      title: 'Directional Strategy Analysis',
      description: 'I\'ll identify strategic directions based on your position and competitive focus. You\'ll select, evaluate, score, and map them across a 3-year timeline.',
      buttonLabel: 'Identify Directions',
    },
    capabilities: {
      icon: '⚙️',
      title: 'Strategic Capabilities Analysis',
      description: 'I\'ll recommend the capabilities needed to execute your chosen strategies — including Core Capabilities, Internal Pillars, and Cross-Cutting Enablers.',
      buttonLabel: 'Define Capabilities',
    },
  }

  const renderReady = () => {
    const intro = STEP_INTROS[currentStep]
    return (
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-12">
        <div className="w-16 h-16 bg-gradient-to-br from-indigo-50 to-purple-50 rounded-2xl flex items-center justify-center shadow-sm border border-indigo-100 mb-6">
          <span className="text-3xl">{intro.icon}</span>
        </div>
        <h3 className="text-base font-bold text-slate-900 mb-2 text-center">{intro.title}</h3>
        <p className="text-sm text-slate-500 text-center leading-relaxed max-w-xs mb-8">
          {intro.description}
        </p>
        <button
          onClick={() => loadStepData(currentStep)}
          className="px-6 py-3 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 transition-colors text-sm flex items-center gap-2 shadow-md shadow-indigo-200"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
          </svg>
          {intro.buttonLabel}
        </button>
      </div>
    )
  }

  // ─── Render: Confirmed State ──────────────────────────────────────────────

  const handleRegenerate = () => {
    // Clear step data from component state
    switch (currentStep) {
      case 'corporate':
        setCorporateData(null); setCorporateExplanation('')
        // Cascade: directional + capabilities depend on portfolio (business logic dependency)
        // Competitive is NOT reset — it's independent in business logic, only dependent in flow
        setDirections([]); setSelectedDirections(new Set()); setDirectionCases([]); setDirectionRankings([]); setYearPlan(null); setThemesData(null); setDirectionalSubStep('identification'); setDirectionalExplanation('')
        setCapabilities([]); setCapabilitiesExplanation(''); setCapabilitiesSubStep('suggest')
        break
      case 'competitive':
        setCompetitiveData(null); setCompetitiveOutcome(null); setCompetitiveExplanation(''); setCompetitiveSubStep('assessment')
        break
      case 'directional':
        setDirections([]); setSelectedDirections(new Set()); setDirectionCases([]); setDirectionRankings([]); setYearPlan(null); setThemesData(null); setDirectionalSubStep('identification'); setDirectionalExplanation('')
        // Cascade: capabilities depend on directional
        setCapabilities([]); setCapabilitiesExplanation(''); setCapabilitiesSubStep('suggest')
        break
      case 'capabilities':
        setCapabilities([]); setCapabilitiesExplanation(''); setCapabilitiesSubStep('suggest')
        break
    }
    // Reset completion for this step + dependents in parent
    onStepRegenerate(currentStep)
    if (currentStep === 'corporate') {
      // Cascade reset dependents (not competitive — independent in business logic)
      onStepRegenerate('directional')
      onStepRegenerate('capabilities')
    } else if (currentStep === 'directional') {
      onStepRegenerate('capabilities')
    }
    // Re-generate with skipCache to get fresh AI results
    loadStepData(currentStep, true)
  }

  // Downstream dependency map for stale warnings
  const DOWNSTREAM: Record<string, string[]> = {
    // Competitive
    'competitive:assessment': ['competitive:discipline'],
    'competitive:discipline': [],
    // Directional
    'directional:identification': ['directional:prioritize', 'directional:mapping', 'directional:themes'],
    'directional:prioritize': ['directional:mapping', 'directional:themes'],
    'directional:mapping': ['directional:themes'],
    'directional:themes': [],
    // Capabilities
    'capabilities:suggest': ['capabilities:select', 'capabilities:measures'],
    'capabilities:select': ['capabilities:measures'],
    'capabilities:measures': [],
  }

  // Restore prerequisite data from DB, returning the data directly (setState is async
  // so we can't rely on state being updated before the next line in the same function).
  const fetchCompetitiveFromDB = async (): Promise<CompetitiveGuidedData | null> => {
    if (competitiveData) return competitiveData
    try {
      const res = await fetch(`/api/strategies/competitive/${projectId}`)
      const json = await res.json()
      if (json.data?.strategy?.result) {
        setCompetitiveData(json.data.strategy.result)
        if (json.data.strategy.outcome) setCompetitiveOutcome(json.data.strategy.outcome)
        return json.data.strategy.result
      }
    } catch (err) {
      console.error('[Copilot] Failed to restore competitive data from DB:', err)
    }
    return null
  }

  interface DirectionalDBSnapshot {
    dirs: DirectionItem[]
    selIds: Set<string>
    cases: DirectionCase[]
    scores: DirectionRanking[]
    yp: any
    th: any
  }

  const fetchDirectionalFromDB = async (): Promise<DirectionalDBSnapshot | null> => {
    if (directions.length > 0) {
      return { dirs: directions, selIds: selectedDirections, cases: directionCases, scores: directionRankings, yp: yearPlan, th: themesData }
    }
    try {
      const res = await fetch(`/api/strategies/directional/${projectId}`)
      const json = await res.json()
      const s = json.data?.strategy
      if (!s || !Array.isArray(s.directions) || s.directions.length === 0) return null

      const dirs = s.directions
      setDirections(dirs)

      const selIds = Array.isArray(s.selectedForMapping) && s.selectedForMapping.length > 0
        ? new Set<string>(s.selectedForMapping.map((d: any) => d.id || d))
        : new Set<string>(dirs.map((d: any) => d.id))
      setSelectedDirections(selIds)

      // Restore cases
      let cases: DirectionCase[] = []
      const inlineCases = dirs
        .filter((d: any) => d.factorsFor || d.factorsAgainst || d.costOfLostOpportunity)
        .map((d: any) => ({
          directionId: d.id,
          factorsFor: d.factorsFor || [],
          factorsAgainst: d.factorsAgainst || [],
          costOfLostOpportunity: d.costOfLostOpportunity || '',
        }))
      if (inlineCases.length > 0) cases = inlineCases
      if (Array.isArray(s.cases) && s.cases.length > 0) cases = s.cases
      setDirectionCases(cases)

      // Restore scores
      const scores: DirectionRanking[] = Array.isArray(s.scores) ? s.scores : []
      if (scores.length > 0) setDirectionRankings(scores)

      // Restore year plan & themes
      const yp = s.yearDistribution || null
      if (yp) setYearPlan(yp)
      const th = s.themes || null
      if (th) setThemesData(th)

      return { dirs, selIds, cases, scores, yp, th }
    } catch (err) {
      console.error('[Copilot] Failed to restore directional data from DB:', err)
    }
    return null
  }

  const fetchCapabilitiesFromDB = async (): Promise<CapabilityItem[] | null> => {
    if (capabilities.length > 0) return capabilities
    try {
      const res = await fetch(`/api/strategies/capabilities/${projectId}`)
      const json = await res.json()
      const rawCaps = json.data?.latestIteration?.capabilities
      if (Array.isArray(rawCaps) && rawCaps.length > 0) {
        const caps = rawCaps.map((c: CapabilityItem) => ({ ...c, keep: c.keep !== false }))
        setCapabilities(caps)
        return caps
      }
    } catch (err) {
      console.error('[Copilot] Failed to restore capabilities data from DB:', err)
    }
    return null
  }

  const handlePartialRegenerate = async (step: StrategyStep, subStep: string) => {
    // Mark downstream sub-steps as stale
    const key = `${step}:${subStep}`
    const downstream = DOWNSTREAM[key] || []
    if (downstream.length > 0) {
      setStaleSubSteps(prev => {
        const next = new Set(prev)
        downstream.forEach(d => next.add(d))
        return next
      })
    }
    // Clear stale flag for the sub-step being regenerated
    setStaleSubSteps(prev => {
      const next = new Set(prev)
      next.delete(key)
      return next
    })

    // Abort any previous in-flight request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
    }
    const controller = new AbortController()
    abortControllerRef.current = controller

    setViewState('loading')
    setErrorMessage(null)

    try {
      if (step === 'competitive') {
        if (subStep === 'assessment') {
          setCompetitiveSubStep('assessment')
          await loadCompetitiveData(controller.signal, true)
        } else if (subStep === 'discipline') {
          // Restore competitive data from DB if not in memory, then call discipline generation
          const cData = await fetchCompetitiveFromDB()
          if (!cData) throw new Error('Could not load competitive assessment data. Please regenerate the assessment first.')
          setCompetitiveSubStep('discipline')
          setLoadingMessage('Generating competitive discipline...')
          setLoadingProgress(30)
          const extDirection = cData.externalDirection?.[0]?.toLowerCase() as 'btc' | 'bts' | 'bp' | undefined
          const response = await fetch('/api/strategies/competitive/outcome/generate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              projectId,
              recommendedDiscipline: extDirection || 'btc',
              externalTotals: cData.externalTotals,
              internalTotals: cData.internalTotals,
              externalDirection: cData.externalDirection,
              internalDirection: cData.internalDirection,
              skipCache: true,
            }),
            signal: controller.signal,
          })
          setLoadingProgress(80)
          const data = await response.json()
          if (!data.success) throw new Error(data.error || 'Failed to generate competitive discipline')
          const outcome = data.data.outcome
          setCompetitiveOutcome(outcome)
          setCompetitiveExplanation(data.data.explanation || '')
          setLoadingProgress(100)
          window.dispatchEvent(new CustomEvent('copilot:competitive-update', {
            detail: { data: cData, outcome, phase: 'discipline' },
          }))
          setViewState('presenting')
        }
      } else if (step === 'directional') {
        if (subStep === 'identification') {
          setDirectionalSubStep('identification')
          await loadDirectionalData('identification', controller.signal, true)
        } else if (subStep === 'prioritize') {
          // Restore directions + cases from DB if not in memory
          const snapshot = await fetchDirectionalFromDB()
          if (!snapshot) throw new Error('Could not load directions data. Please regenerate the directions first.')
          setDirectionalSubStep('prioritize')
          setLoadingMessage(DIRECTIONAL_STRATEGY_MESSAGES.SCORE_INIT)
          setLoadingProgress(20)
          const selectedDirs = snapshot.dirs.filter(d => snapshot.selIds.has(d.id)).map(d => {
            const dirCase = snapshot.cases.find(c => c.directionId === d.id)
            return dirCase ? { ...d, case: dirCase } : d
          })
          const response = await fetch('/api/strategies/directional/generate-guided', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ projectId, action: 'score', skipCache: true, directions: selectedDirs }),
            signal: controller.signal,
          })
          setLoadingProgress(80)
          if (!response.ok) {
            let errMsg = `Server error (${response.status})`
            try { const errData = await response.json(); errMsg = errData.error || errMsg } catch { /* empty */ }
            throw new Error(errMsg)
          }
          const data = await response.json()
          if (!data.success) throw new Error(data.error || 'Failed to generate scoring')
          setDirectionRankings(data.data.rankings || [])
          setDirectionalExplanation(data.data.explanation || '')
          setLoadingProgress(100)
          setViewState('presenting')
        } else if (subStep === 'mapping') {
          // Restore directions + rankings from DB if not in memory
          const snapshot = await fetchDirectionalFromDB()
          if (!snapshot) throw new Error('Could not load directions data. Please regenerate the directions first.')
          setDirectionalSubStep('mapping')
          setLoadingMessage(DIRECTIONAL_STRATEGY_MESSAGES.MAP_INIT)
          setLoadingProgress(20)
          const selectedDirs = snapshot.dirs.filter(d => snapshot.selIds.has(d.id)).map(d => {
            const ranking = snapshot.scores.find(r => r.directionId === d.id)
            return ranking ? { ...d, score: ranking.score, urgency: ranking.urgency, importance: ranking.importance, ease: ranking.ease } : d
          })
          const response = await fetch('/api/strategies/directional/generate-guided', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ projectId, action: 'map', skipCache: true, directions: selectedDirs }),
            signal: controller.signal,
          })
          setLoadingProgress(80)
          if (!response.ok) {
            let errMsg = `Server error (${response.status})`
            try { const errData = await response.json(); errMsg = errData.error || errMsg } catch { /* empty */ }
            throw new Error(errMsg)
          }
          const data = await response.json()
          if (!data.success) throw new Error(data.error || 'Failed to generate year allocation')
          setYearPlan(data.data.yearPlan || null)
          setDirectionalExplanation(data.data.explanation || '')
          setLoadingProgress(100)
          setViewState('presenting')
        } else if (subStep === 'themes') {
          // Restore directions + yearPlan from DB if not in memory
          const snapshot = await fetchDirectionalFromDB()
          if (!snapshot) throw new Error('Could not load directions data. Please regenerate the directions first.')
          if (!snapshot.yp) throw new Error('Year plan is required. Please regenerate year allocation first.')
          setDirectionalSubStep('themes')
          setLoadingMessage('Generating themes and tactics...')
          setLoadingProgress(30)
          const selectedDirs = snapshot.dirs.filter(d => snapshot.selIds.has(d.id))
          const response = await fetch('/api/strategies/directional/generate-guided', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ projectId, action: 'themes', directions: selectedDirs, yearPlan: snapshot.yp }),
            signal: controller.signal,
          })
          setLoadingProgress(80)
          const data = await response.json()
          if (!data.success) throw new Error(data.error || 'Failed to generate themes')
          setThemesData(data.data.themes)
          setDirectionalExplanation(data.data.explanation || '')
          setLoadingProgress(100)
          setViewState('presenting')
        }
      } else if (step === 'capabilities') {
        if (subStep === 'suggest') {
          setCapabilitiesSubStep('suggest')
          await loadCapabilitiesData(controller.signal, true)
        } else if (subStep === 'measures') {
          // Restore capabilities from DB if not in memory
          const caps = await fetchCapabilitiesFromDB()
          if (!caps || caps.length === 0) throw new Error('Could not load capabilities data. Please regenerate the suggestions first.')
          setCapabilitiesSubStep('measures')
          setLoadingMessage('Regenerating measures and tactics...')
          setLoadingProgress(20)
          const keptCaps = caps.filter(c => c.keep !== false)
          const response = await fetch('/api/strategies/capabilities/generate-measures', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ projectId, capabilities: keptCaps, skipCache: true }),
            signal: controller.signal,
          })
          setLoadingProgress(80)
          const data = await response.json()
          if (!data.success) throw new Error(data.error || 'Failed to regenerate measures')
          const updatedCaps = (data.data.capabilities || []).map((c: CapabilityItem) => ({ ...c, keep: true }))
          setCapabilities(updatedCaps)
          setCapabilitiesExplanation(data.data.explanation || '')
          setLoadingProgress(100)
          setViewState('presenting')
        }
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return
      console.error(`[Copilot] Partial regenerate failed (${step}:${subStep}):`, err)
      setErrorMessage(err instanceof Error ? err.message : 'Failed to regenerate. Please try again.')
      setViewState('error')
    }
  }

  // Sub-step configs for partial regeneration buttons
  const REGEN_SUBSTEPS: Record<string, { key: string; label: string }[]> = {
    corporate: [],
    competitive: [
      { key: 'assessment', label: 'Assessment' },
      { key: 'discipline', label: 'Discipline' },
    ],
    directional: [
      { key: 'identification', label: 'Directions' },
      { key: 'prioritize', label: 'Scoring' },
      { key: 'mapping', label: 'Year Allocation' },
      { key: 'themes', label: 'Themes' },
    ],
    capabilities: [
      { key: 'suggest', label: 'Suggestions' },
      { key: 'measures', label: 'Measures' },
    ],
  }

  const regenIcon = (
    <svg className="w-3.5 h-3.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
    </svg>
  )

  const renderConfirmed = () => {
    const subSteps = REGEN_SUBSTEPS[currentStep] || []

    return (
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-8">
        <div className="w-14 h-14 bg-emerald-100 rounded-2xl flex items-center justify-center mb-5">
          <svg className="w-7 h-7 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <p className="text-sm font-bold text-emerald-700 mb-1">
          {STEPS.find(s => s.id === currentStep)?.label} — Confirmed
        </p>
        <p className="text-xs text-slate-500 text-center max-w-[220px] mb-5">
          Your results are saved. Review them in the tab behind this panel.
        </p>

        {/* Full regenerate */}
        <button
          onClick={handleRegenerate}
          className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors flex items-center gap-2"
        >
          {regenIcon}
          Regenerate everything
        </button>

        {/* Partial regenerate buttons */}
        {subSteps.length > 0 && (
          <div className="mt-5 w-full max-w-[260px]">
            <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-2 text-center">Or regenerate individually</p>
            <div className="space-y-1.5">
              {subSteps.map(({ key, label }) => (
                <button
                  key={key}
                  onClick={() => handlePartialRegenerate(currentStep, key)}
                  className="w-full px-3 py-2 text-xs font-medium text-slate-600 hover:text-indigo-700 bg-white border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50 rounded-lg transition-colors flex items-center gap-2"
                >
                  {regenIcon}
                  Regenerate {label}
                  {(DOWNSTREAM[`${currentStep}:${key}`] || []).length > 0 && (
                    <span className="ml-auto text-[9px] text-amber-500 font-semibold">warns downstream</span>
                  )}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    )
  }

  // ─── Render: Transitioning ────────────────────────────────────────────────

  // Reusable stale warning banner
  const renderStaleWarning = (stepKey: string) => {
    if (!staleSubSteps.has(stepKey)) return null
    return (
      <div className="rounded-lg p-3 bg-amber-50 border border-amber-200 flex items-start gap-2">
        <svg className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
        </svg>
        <p className="text-xs text-amber-700">This data may be outdated because an earlier step was regenerated. Consider regenerating this step too.</p>
      </div>
    )
  }

  // Reusable regenerate button for sub-steps
  const renderRegenButton = (step: StrategyStep, subStep: string, label: string) => (
    <button
      onClick={() => handlePartialRegenerate(step, subStep)}
      className="w-full px-4 py-2 text-slate-500 font-medium rounded-xl hover:bg-slate-50 transition-colors text-sm flex items-center justify-center gap-2"
    >
      {regenIcon}
      Regenerate {label}
    </button>
  )

  const renderTransitioning = () => (
    <div className="flex-1 flex flex-col items-center justify-center px-6 py-12">
      <div className="w-3 h-3 bg-indigo-500 rounded-full animate-pulse" />
    </div>
  )

  // ─── Render: Corporate Presenting ─────────────────────────────────────────

  const renderCorporatePresenting = () => {
    if (!corporateData) return null

    return (
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
        {/* Explanation */}
        {corporateExplanation ? (
          <div className="rounded-xl p-4 bg-slate-50 border border-slate-200">
            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">{corporateExplanation}</p>
          </div>
        ) : (
          <p className="text-sm text-slate-600 leading-relaxed">
            Your portfolio strategy has been analyzed. Review the results in the main panel and confirm when ready.
          </p>
        )}

        {/* Brief summary line */}
        <div className="flex items-center gap-3 text-xs text-slate-500">
          <span>IFE: <span className="font-bold text-indigo-700">{corporateData.ifeScore.toFixed(1)}</span></span>
          <span>EFE: <span className="font-bold text-purple-700">{corporateData.efeScore.toFixed(1)}</span></span>
          <span className={`font-bold ${
            corporateData.ieMatrixZone === 'green' ? 'text-emerald-700'
            : corporateData.ieMatrixZone === 'yellow' ? 'text-amber-700'
            : 'text-red-700'
          }`}>{corporateData.ieMatrixPosition}</span>
        </div>

        {/* Action Buttons */}
        <div className="space-y-2 pt-2">
          <button
            onClick={handleConfirmCorporate}
            className="w-full px-4 py-3 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 transition-colors text-sm"
          >
            Confirm and proceed to Competitive
          </button>
          <button
            onClick={() => loadStepData('corporate', true)}
            className="w-full px-4 py-2 text-slate-500 font-medium rounded-xl hover:bg-slate-50 transition-colors text-sm flex items-center justify-center gap-2"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Regenerate this step
          </button>
          <button
            onClick={() => {
              const d = corporateData!
              const explanationText = corporateExplanation || `Your position is based on your SWOT analysis:\n\n• IFE Score: ${d.ifeScore.toFixed(1)} (${d.ifeLabel}) — reflects your internal strengths vs weaknesses\n• EFE Score: ${d.efeScore.toFixed(1)} (${d.efeLabel}) — reflects your external opportunities vs threats\n\nThis places you in the "${d.ieMatrixPosition}" zone.\n\n${d.strategicImplication}`
              setDiscussionMessages([{
                role: 'ai',
                content: explanationText + '\n\nWhat would you like to know more about?',
              }])
              setViewState('discussing')
            }}
            className="w-full px-4 py-2 text-indigo-600 font-medium rounded-xl hover:bg-indigo-50 transition-colors text-sm"
          >
            Explain more
          </button>
        </div>
      </div>
    )
  }

  // ─── Render: Corporate Adjusting ────────────────────────────────────────────

  // ─── Render: Competitive Presenting ───────────────────────────────────────

  const renderCompetitivePresenting = () => {
    if (!competitiveData) return null

    // Route to the correct sub-step render
    if (competitiveSubStep === 'discipline') {
      return renderCompetitiveDiscipline()
    }
    return renderCompetitiveAssessment()
  }

  const renderCompetitiveAssessment = () => {
    if (!competitiveData) return null

    return (
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
        {renderStaleWarning('competitive:assessment')}
        {/* Explanation */}
        {competitiveExplanation ? (
          <div className="rounded-xl p-4 bg-slate-50 border border-slate-200">
            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">{competitiveExplanation}</p>
          </div>
        ) : (
          <p className="text-sm text-slate-600 leading-relaxed">
            Your competitive assessment is ready. Review the results in the main panel and confirm when ready.
          </p>
        )}

        {/* Brief summary */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-slate-500">Market: <span className="font-bold text-slate-700">{competitiveData.externalDirection?.join(' & ') || '—'}</span></span>
          <span className="text-slate-300">|</span>
          <span className="text-slate-500">Organization: <span className="font-bold text-slate-700">{competitiveData.internalDirection?.join(' & ') || '—'}</span></span>
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
            competitiveData.isAligned ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'
          }`}>
            {competitiveData.isAligned ? 'Aligned' : 'Gap'}
          </span>
        </div>

        {/* Action Buttons */}
        <div className="space-y-2 pt-2">
          <button
            onClick={handleConfirmCompetitive}
            className="w-full px-4 py-3 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 transition-colors text-sm"
          >
            Confirm and proceed to Competitive Discipline
          </button>
          {renderRegenButton('competitive', 'assessment', 'Assessment')}
          <button
            onClick={() => {
              const explanationText = competitiveExplanation || `Your competitive analysis shows the market demands ${competitiveData!.externalDirection?.join(' & ') || 'Incomplete'} while your organization is built for ${competitiveData!.internalDirection?.join(' & ') || 'Incomplete'}.\n\n${competitiveData!.overallRationale || ''}`
              setDiscussionMessages([{
                role: 'ai',
                content: explanationText + '\n\nWhat would you like to know more about?',
              }])
              setViewState('discussing')
            }}
            className="w-full px-4 py-2 text-indigo-600 font-medium rounded-xl hover:bg-indigo-50 transition-colors text-sm"
          >
            Explain more
          </button>
        </div>
      </div>
    )
  }

  const renderCompetitiveDiscipline = () => {
    const outcome = competitiveOutcome
    if (!outcome) return renderLoading()

    return (
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
        {renderStaleWarning('competitive:discipline')}
        {/* Explanation */}
        {competitiveExplanation ? (
          <div className="rounded-xl p-4 bg-slate-50 border border-slate-200">
            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">{competitiveExplanation}</p>
          </div>
        ) : (
          <p className="text-sm text-slate-600 leading-relaxed">
            Your competitive discipline has been generated. Review the recommendation in the main panel and confirm when ready.
          </p>
        )}

        {/* Brief summary */}
        <div className="text-xs text-slate-500">
          Discipline: <span className="font-bold text-indigo-700">{outcome.disciplineName || outcome.recommendedDiscipline}</span>
          {outcome.valueProposition?.length > 0 && (
            <span> &mdash; {outcome.valueProposition.length} value proposition pillars</span>
          )}
        </div>

        {/* Action Buttons */}
        <div className="space-y-2 pt-2">
          <button
            onClick={handleConfirmCompetitive}
            className="w-full px-4 py-3 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 transition-colors text-sm"
          >
            Confirm and proceed to Directional
          </button>
          {renderRegenButton('competitive', 'discipline', 'Discipline')}
          <button
            onClick={() => {
              const explanationText = competitiveExplanation || `The ${outcome.disciplineName || 'recommended'} discipline was selected based on your competitive assessment results.`
              setDiscussionMessages([{
                role: 'ai',
                content: explanationText + '\n\nWhat would you like to know about this discipline?',
              }])
              setViewState('discussing')
            }}
            className="w-full px-4 py-2 text-indigo-600 font-medium rounded-xl hover:bg-indigo-50 transition-colors text-sm"
          >
            Explain more
          </button>
        </div>
      </div>
    )
  }

  // ─── Render: Competitive (adjusting view removed — results-based now) ─────

  const renderCompetitiveAdjusting = () => {
    // No longer needed — competitive guided mode is results-only (confirm or discuss)
    // Fallback to presenting view if somehow reached
    return renderCompetitivePresenting()
  }

  // ─── Render: Directional Presenting ───────────────────────────────────────

  const renderDirectionalPresenting = () => {
    switch (directionalSubStep) {
      case 'identification':
        return renderDirectionalIdentification()
      case 'prioritize':
        return renderDirectionalScoring()
      case 'mapping':
        return renderDirectionalMapping()
      case 'themes':
        return renderDirectionalThemes()
      default:
        return null
    }
  }

  // Custom direction form state
  const [showAddDirection, setShowAddDirection] = useState(false)
  const [customDirName, setCustomDirName] = useState('')
  const [customDirDescription, setCustomDirDescription] = useState('')
  const [customDirCategory, setCustomDirCategory] = useState<'Growth' | 'Integration' | 'Defensive'>('Growth')

  const handleAddCustomDirection = () => {
    if (!customDirName.trim()) return
    const id = `custom-${customDirName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${Date.now()}`
    const newDir: DirectionItem = {
      id,
      name: customDirName.trim(),
      description: customDirDescription.trim() || 'User-added strategic direction',
      category: customDirCategory,
      recommended: true,
      reason: 'Added by user',
    }
    setDirections(prev => [...prev, newDir])
    setSelectedDirections(prev => {
      const next = new Set<string>(prev)
      next.add(id)
      return next
    })
    // Reset form
    setCustomDirName('')
    setCustomDirDescription('')
    setCustomDirCategory('Growth')
    setShowAddDirection(false)
  }

  const renderDirectionalIdentification = () => (
    <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
      {/* Explanation */}
      {directionalExplanation ? (
        <div className="rounded-xl p-4 bg-slate-50 border border-slate-200">
          <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">{directionalExplanation}</p>
        </div>
      ) : (
        <p className="text-sm text-slate-600 leading-relaxed">
          Strategic directions have been identified. Use the Directions tab in the main panel to keep or remove directions, then confirm when ready.
        </p>
      )}

      {/* Brief status */}
      <div className="text-xs text-slate-500">
        {selectedDirections.size} of {directions.length} directions selected &mdash; use the main panel to toggle
      </div>

      {/* Add Custom Direction */}
      {!showAddDirection ? (
        <button
          onClick={() => setShowAddDirection(true)}
          className="w-full px-3 py-2 border-2 border-dashed border-slate-300 rounded-lg text-xs text-slate-500 hover:border-indigo-400 hover:text-indigo-600 hover:bg-indigo-50/50 transition-colors flex items-center justify-center gap-1.5"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          Add custom direction
        </button>
      ) : (
        <div className="rounded-lg border border-indigo-200 bg-indigo-50/30 p-3 space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-bold text-indigo-700 uppercase tracking-wider">Add Direction</p>
            <button onClick={() => { setShowAddDirection(false); setCustomDirName(''); setCustomDirDescription('') }} className="text-slate-400 hover:text-slate-600 p-0.5">
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>
          <input type="text" placeholder="Direction name" value={customDirName} onChange={e => setCustomDirName(e.target.value)}
            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs focus:border-indigo-400 focus:ring-1 focus:ring-indigo-400 bg-white" autoFocus />
          <textarea placeholder="Description (optional)" value={customDirDescription} onChange={e => setCustomDirDescription(e.target.value)} rows={2}
            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs focus:border-indigo-400 focus:ring-1 focus:ring-indigo-400 bg-white resize-none" />
          <div className="flex items-center gap-1.5">
            {(['Growth', 'Integration', 'Defensive'] as const).map(cat => (
              <button key={cat} onClick={() => setCustomDirCategory(cat)}
                className={`text-[10px] px-2 py-0.5 rounded transition-colors ${customDirCategory === cat ? 'bg-indigo-600 text-white' : 'bg-white border border-slate-300 text-slate-600'}`}>{cat}</button>
            ))}
          </div>
          <button onClick={handleAddCustomDirection} disabled={!customDirName.trim()}
            className="w-full px-3 py-1.5 bg-indigo-600 text-white font-semibold rounded-lg text-xs disabled:opacity-50 disabled:cursor-not-allowed">Add</button>
        </div>
      )}

      <div className="space-y-2">
        <button
          onClick={handleConfirmDirectionalSubStep}
          disabled={selectedDirections.size === 0}
          className="w-full px-4 py-3 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 transition-colors text-sm disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Confirm and proceed to Scoring
        </button>
        <button
          onClick={() => {
            // Clear directional data and reload fresh
            setDirections([]); setSelectedDirections(new Set()); setDirectionCases([]); setDirectionRankings([]); setYearPlan(null); setThemesData(null); setDirectionalExplanation('')
            onStepRegenerate('directional')
            loadStepData('directional', true)
          }}
          className="w-full px-4 py-2 text-slate-500 font-medium rounded-xl hover:bg-slate-50 transition-colors text-sm flex items-center justify-center gap-2"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          Regenerate directions
        </button>
        <button
          onClick={() => {
            const explanationText = directionalExplanation || `Based on your strategic position, I've identified ${directions.length} potential strategic directions.`
            setDiscussionMessages([{ role: 'ai', content: explanationText + '\n\nWhat would you like to know more about these directions?' }])
            setViewState('discussing')
          }}
          className="w-full px-4 py-2 text-indigo-600 font-medium rounded-xl hover:bg-indigo-50 transition-colors text-sm"
        >
          Explain more
        </button>
      </div>
    </div>
  )

  const renderDirectionalScoring = () => {
    const sorted = [...directionRankings].sort((a, b) => b.score - a.score)

    return (
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
        {renderStaleWarning('directional:prioritize')}
        {/* Explanation */}
        {directionalExplanation ? (
          <div className="rounded-xl p-4 bg-slate-50 border border-slate-200">
            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">{directionalExplanation}</p>
          </div>
        ) : (
          <p className="text-sm text-slate-600 leading-relaxed">
            Directions have been scored. Review the scoring details in the main panel.
          </p>
        )}

        {/* Brief summary */}
        <div className="text-xs text-slate-500">
          {sorted.length} directions scored &mdash; Top: <span className="font-bold text-slate-700">{sorted[0] ? directions.find(d => d.id === sorted[0].directionId)?.name || '—' : '—'}</span>
          {sorted[0] && <span className="text-emerald-600 font-bold ml-1">({sorted[0].score})</span>}
        </div>

        {/* Action Buttons */}
        <div className="space-y-2 pt-2">
          <button
            onClick={handleConfirmDirectionalSubStep}
            className="w-full px-4 py-3 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 transition-colors text-sm"
          >
            Confirm and proceed to Mapping
          </button>
          {renderRegenButton('directional', 'prioritize', 'Scoring')}
          <button
            onClick={() => {
              const explanationText = directionalExplanation || `The directions have been scored based on Urgency, Importance, and Ease.`
              setDiscussionMessages([{ role: 'ai', content: explanationText + '\n\nWhat would you like to know about the scoring?' }])
              setViewState('discussing')
            }}
            className="w-full px-4 py-2 text-indigo-600 font-medium rounded-xl hover:bg-indigo-50 transition-colors text-sm"
          >
            Explain more
          </button>
        </div>
      </div>
    )
  }

  const renderDirectionalMapping = () => {
    if (!yearPlan) return renderLoading()

    return (
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
        {renderStaleWarning('directional:mapping')}
        {/* Explanation */}
        {directionalExplanation ? (
          <div className="rounded-xl p-4 bg-slate-50 border border-slate-200">
            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">{directionalExplanation}</p>
          </div>
        ) : (
          <p className="text-sm text-slate-600 leading-relaxed">
            The 3-year roadmap has been generated. Review the direction distribution in the main panel.
          </p>
        )}

        {/* Brief summary */}
        <div className="text-xs text-slate-500">
          Y1: {yearPlan.year1?.directions?.length || 0} directions &bull;
          Y2: {yearPlan.year2?.directions?.length || 0} directions &bull;
          Y3: {yearPlan.year3?.directions?.length || 0} directions
        </div>

        {/* Action Buttons */}
        <div className="space-y-2 pt-2">
          <button
            onClick={handleConfirmDirectionalSubStep}
            className="w-full px-4 py-3 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 transition-colors text-sm"
          >
            Confirm and proceed to Themes
          </button>
          {renderRegenButton('directional', 'mapping', 'Year Allocation')}
          <button
            onClick={() => {
              const explanationText = directionalExplanation || `The 3-year roadmap distributes your strategic directions across implementation years.`
              setDiscussionMessages([{ role: 'ai', content: explanationText + '\n\nWhat would you like to know about the year allocation?' }])
              setViewState('discussing')
            }}
            className="w-full px-4 py-2 text-indigo-600 font-medium rounded-xl hover:bg-indigo-50 transition-colors text-sm"
          >
            Explain more
          </button>
        </div>
      </div>
    )
  }

  const renderDirectionalThemes = () => {
    if (!themesData) return renderLoading()

    return (
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
        {renderStaleWarning('directional:themes')}
        {/* Explanation */}
        {directionalExplanation ? (
          <div className="rounded-xl p-4 bg-slate-50 border border-slate-200">
            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">{directionalExplanation}</p>
          </div>
        ) : (
          <p className="text-sm text-slate-600 leading-relaxed">
            Themes and tactics have been generated. Review the details in the main panel.
          </p>
        )}

        {/* Action Buttons */}
        <div className="space-y-2 pt-2">
          <button
            onClick={handleConfirmDirectionalSubStep}
            className="w-full px-4 py-3 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 transition-colors text-sm"
          >
            Confirm and proceed to Capabilities
          </button>
          {renderRegenButton('directional', 'themes', 'Themes')}
          <button
            onClick={() => {
              const explanationText = directionalExplanation || `The themes and tactics outline your implementation plan across 3 years.`
              setDiscussionMessages([{ role: 'ai', content: explanationText + '\n\nWhat would you like to know about the themes and tactics?' }])
              setViewState('discussing')
            }}
            className="w-full px-4 py-2 text-indigo-600 font-medium rounded-xl hover:bg-indigo-50 transition-colors text-sm"
          >
            Explain more
          </button>
        </div>
      </div>
    )
  }

  // ─── Render: Capabilities Presenting ──────────────────────────────────────

  const renderCapabilitiesPresenting = () => {
    switch (capabilitiesSubStep) {
      case 'suggest':
        return renderCapabilitiesSuggest()
      case 'select':
        return renderCapabilitiesSelect()
      case 'measures':
        return renderCapabilitiesMeasures()
      default:
        return null
    }
  }

  // Sub-step 1: Show explanation + buttons for AI-suggested capabilities
  const renderCapabilitiesSuggest = () => {
    return (
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
        {renderStaleWarning('capabilities:suggest')}
        {/* Explanation */}
        {capabilitiesExplanation ? (
          <div className="rounded-xl p-4 bg-slate-50 border border-slate-200">
            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">{capabilitiesExplanation}</p>
          </div>
        ) : (
          <p className="text-sm text-slate-600 leading-relaxed">
            Capabilities have been generated. Review the suggestions in the main panel and confirm when ready.
          </p>
        )}

        {/* Brief summary */}
        <div className="text-xs text-slate-500">
          {capabilities.length} capabilities suggested &mdash;
          {capabilities.filter(c => c.type === 'core').length} core,
          {' '}{capabilities.filter(c => c.type === 'internal_pillar' || c.type === 'pillar').length} pillars,
          {' '}{capabilities.filter(c => c.type === 'cross_cutting' || c.type === 'cross-cutting' || c.type === 'enabler').length} enablers
        </div>

        {/* Action Buttons */}
        <div className="space-y-2 pt-2">
          <button
            onClick={handleConfirmCapabilities}
            className="w-full px-4 py-3 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 transition-colors text-sm"
          >
            Confirm and proceed to Selection
          </button>
          {renderRegenButton('capabilities', 'suggest', 'Suggestions')}
          <button
            onClick={() => {
              const explanationText = capabilitiesExplanation || `These capabilities represent the organizational abilities needed to execute your strategic directions.`
              setDiscussionMessages([{ role: 'ai', content: explanationText + '\n\nWhat would you like to know about these capabilities?' }])
              setViewState('discussing')
            }}
            className="w-full px-4 py-2 text-indigo-600 font-medium rounded-xl hover:bg-indigo-50 transition-colors text-sm"
          >
            Explain more
          </button>
        </div>
      </div>
    )
  }

  // Sub-step 2: Advisor view — keep/remove is in the tab
  const renderCapabilitiesSelect = () => {
    const keptCount = capabilities.filter(c => c.keep !== false).length

    return (
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
        {renderStaleWarning('capabilities:select')}
        <p className="text-sm text-slate-600 leading-relaxed">
          Use the main panel to keep or remove capabilities. The details for each capability are displayed there. Confirm when you&apos;re satisfied with the selection.
        </p>

        {/* Brief status */}
        <div className="text-xs text-slate-500">
          {keptCount} of {capabilities.length} capabilities kept &mdash; use the main panel to toggle
        </div>

        <div className="space-y-2">
          <button
            onClick={handleConfirmCapabilities}
            disabled={keptCount === 0}
            className="w-full px-4 py-3 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 transition-colors text-sm disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Confirm and generate Measures
          </button>
          <button
            onClick={() => {
              const explanationText = capabilitiesExplanation || `Review your capabilities in the main panel and toggle the ones you want to keep.`
              setDiscussionMessages([{ role: 'ai', content: explanationText + '\n\nWhat would you like to know about these capabilities?' }])
              setViewState('discussing')
            }}
            className="w-full px-4 py-2 text-indigo-600 font-medium rounded-xl hover:bg-indigo-50 transition-colors text-sm"
          >
            Explain more
          </button>
        </div>
      </div>
    )
  }

  // Sub-step 3: Final measures — explanation + buttons only
  const renderCapabilitiesMeasures = () => {
    const keptCount = capabilities.filter(c => c.keep !== false).length

    return (
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
        {renderStaleWarning('capabilities:measures')}
        {/* Explanation */}
        {capabilitiesExplanation ? (
          <div className="rounded-xl p-4 bg-slate-50 border border-slate-200">
            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">{capabilitiesExplanation}</p>
          </div>
        ) : (
          <p className="text-sm text-slate-600 leading-relaxed">
            Measures and tactics have been generated. Review the details in the main panel.
          </p>
        )}

        {/* Brief summary */}
        <div className="text-xs text-slate-500">
          {keptCount} capabilities with measures and tactics
        </div>

        {/* Action Buttons */}
        <div className="space-y-2 pt-2">
          <button
            onClick={handleConfirmCapabilities}
            className="w-full px-4 py-3 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 transition-colors text-sm"
          >
            Confirm and finalize Strategy
          </button>
          {renderRegenButton('capabilities', 'measures', 'Measures')}
          <button
            onClick={() => {
              const explanationText = capabilitiesExplanation || `Your finalized capabilities include measures and tactics for building these organizational abilities.`
              setDiscussionMessages([{ role: 'ai', content: explanationText + '\n\nWhat would you like to know about these measures?' }])
              setViewState('discussing')
            }}
            className="w-full px-4 py-2 text-indigo-600 font-medium rounded-xl hover:bg-indigo-50 transition-colors text-sm"
          >
            Explain more
          </button>
        </div>
      </div>
    )
  }

  // ─── Discussion API Call ─────────────────────────────────────────────────

  const sendDiscussionMessage = async (userMessage: string) => {
    setDiscussionLoading(true)

    // Build context object based on current step
    let context: Record<string, any> = {}
    let subStep: string | undefined

    switch (currentStep) {
      case 'corporate':
        context = corporateData || {}
        break
      case 'competitive':
        subStep = competitiveSubStep
        context = { ...(competitiveData || {}), outcome: competitiveOutcome }
        break
      case 'directional':
        subStep = directionalSubStep
        context = {
          directions,
          selectedCount: selectedDirections.size,
          cases: directionCases,
          rankings: directionRankings,
          yearPlan,
        }
        break
      case 'capabilities':
        subStep = capabilitiesSubStep
        context = { capabilities }
        break
    }

    try {
      const response = await fetch('/api/strategies/copilot/discuss', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId,
          phase: currentStep,
          subStep,
          context,
          messages: [...discussionMessages, { role: 'user', content: userMessage }],
        }),
      })

      const data = await response.json()

      if (data.success) {
        setDiscussionMessages(prev => [...prev, { role: 'ai', content: data.data.response }])
      } else {
        setDiscussionMessages(prev => [...prev, { role: 'ai', content: `I encountered an issue: ${data.error || 'Please try again.'}` }])
      }
    } catch (err) {
      setDiscussionMessages(prev => [...prev, { role: 'ai', content: 'Sorry, I couldn\'t process your question. Please try again.' }])
    } finally {
      setDiscussionLoading(false)
    }
  }

  // ─── Render: Discussion ───────────────────────────────────────────────────

  const discussionEndRef = useRef<HTMLDivElement>(null)
  const pillarsDiscussionEndRef = useRef<HTMLDivElement>(null)

  // Auto-scroll discussion to bottom when new messages arrive
  useEffect(() => {
    if (viewState === 'discussing' && discussionEndRef.current) {
      discussionEndRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [discussionMessages, viewState])

  // Auto-scroll pillars competitive discussion (happens in 'presenting' state)
  useEffect(() => {
    if (pillarsDiscussionEndRef.current) {
      pillarsDiscussionEndRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [pillarsFlow.discussionMessages, pillarsFlow.discussionLoading])

  // Auto-expand panel when presenting large data sets
  useEffect(() => {
    if (!isPillarsMode || pillarsFlow.viewState !== 'presenting') return

    // Pillars step → expand to 55%
    if (pillarsFlow.currentPillarsStep === 'pillars' && pillarsFlow.pillarsData && pillarsFlow.pillarsData.length > 0) {
      setPanelSize(prev => prev === 'default' ? 'expanded' : prev)
    }

    // Allocation step → maximize (table needs full width)
    if (pillarsFlow.currentPillarsStep === 'allocation' && pillarsFlow.allocationData && pillarsFlow.allocationData.pillarAllocations.length > 0) {
      setPanelSize('maximized')
    }

    // Tactics step → maximize (table layout needs full width, same as allocation)
    if (pillarsFlow.currentPillarsStep === 'tactics' && pillarsFlow.tacticsData && pillarsFlow.tacticsData.length > 0) {
      setPanelSize('maximized')
    }
  }, [isPillarsMode, pillarsFlow.currentPillarsStep, pillarsFlow.viewState, pillarsFlow.pillarsData, pillarsFlow.allocationData, pillarsFlow.tacticsData])

  const renderDiscussing = () => (
    <div className="flex-1 flex flex-col">
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
        {discussionMessages.map((msg, i) => (
          <div key={i} className={`text-sm rounded-lg p-3 whitespace-pre-wrap ${
            msg.role === 'user' ? 'bg-indigo-50 text-indigo-800 ml-8' : 'bg-slate-50 text-slate-700 mr-8'
          }`}>
            {msg.content}
          </div>
        ))}
        {discussionLoading && (
          <div className="bg-slate-50 text-slate-500 mr-8 rounded-lg p-3 flex items-center gap-2">
            <div className="flex gap-1">
              <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
              <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
              <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
            <span className="text-xs">Thinking...</span>
          </div>
        )}
        <div ref={discussionEndRef} />
      </div>
      <div className="px-5 py-3 border-t border-slate-200 space-y-2">
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={discussionInput}
            onChange={(e) => setDiscussionInput(e.target.value)}
            placeholder="Ask about this recommendation..."
            className="flex-1 px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            disabled={discussionLoading}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && discussionInput.trim() && !discussionLoading) {
                const msg = discussionInput.trim()
                setDiscussionMessages(prev => [...prev, { role: 'user', content: msg }])
                setDiscussionInput('')
                sendDiscussionMessage(msg)
              }
            }}
          />
          <button
            onClick={() => {
              if (discussionInput.trim() && !discussionLoading) {
                const msg = discussionInput.trim()
                setDiscussionMessages(prev => [...prev, { role: 'user', content: msg }])
                setDiscussionInput('')
                sendDiscussionMessage(msg)
              }
            }}
            disabled={!discussionInput.trim() || discussionLoading}
            className="p-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" />
            </svg>
          </button>
        </div>
        <button
          onClick={() => setViewState('presenting')}
          className="w-full text-xs font-medium text-indigo-600 hover:text-indigo-700 py-1"
        >
          Back to results
        </button>
      </div>
    </div>
  )

  // ─── Render: Expert Mode ──────────────────────────────────────────────────

  const renderExpertContent = () => {
    const stepInfo = STEPS.find(s => s.id === currentStep)
    const tips: Record<StrategyStep, { description: string; tips: string[] }> = {
      corporate: {
        description: 'Evaluate your internal and external factors using IFE/EFE scoring to determine your portfolio position.',
        tips: ['Weights should sum to 1.0', 'Rate 1-4 (1=weak, 4=strong)', 'Focus on factors from your SWOT'],
      },
      competitive: {
        description: 'Determine your competitive focus across value disciplines.',
        tips: ['Choose one primary discipline', 'Allocations should sum to 100%', 'Consider your IE Matrix position'],
      },
      directional: {
        description: 'Identify, evaluate, and prioritize strategic directions.',
        tips: ['Build the case for and against each direction', 'Score using Urgency, Importance, and Ease', 'Distribute across 3 years'],
      },
      capabilities: {
        description: 'Define the capabilities needed to execute your strategies.',
        tips: ['Derive from SWOT weaknesses and hindering factors', 'Include measures and tactics for Year 1', 'Assign owners for accountability'],
      },
    }

    const info = tips[currentStep]

    return (
      <div className="flex-1 overflow-y-auto px-5 py-4">
        <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 mb-4">
          <p className="text-xs font-bold text-slate-700 mb-1">{stepInfo?.label}</p>
          <p className="text-xs text-slate-600 mb-3">{info.description}</p>
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">Tips:</p>
          {info.tips.map((tip, i) => (
            <p key={i} className="text-xs text-slate-600 ml-2 mb-0.5">• {tip}</p>
          ))}
        </div>
        <div className="px-4 py-3 border-t border-slate-100">
          <input
            type="text"
            placeholder="Ask me anything..."
            value={discussionInput}
            onChange={(e) => setDiscussionInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && discussionInput.trim()) {
                setDiscussionMessages(prev => [...prev, { role: 'user', content: discussionInput.trim() }])
                setDiscussionInput('')
              }
            }}
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </div>
    )
  }

  // ─── Pillars Content Renderer ─────────────────────────────────────────────

  // ─── Pillars Step Intro ───────────────────────────────────────────────────

  const PILLARS_STEP_INTROS: Record<string, { icon: string; title: string; description: string; buttonLabel: string }> = {
    'competitive-simplified': {
      icon: '🎯',
      title: 'Define Competitive Focus',
      description: 'I\'ll analyze your SWOT and Foundation data to recommend the right value discipline — Best Product, Best Total Cost, or Best Total Solution. This shapes the direction of your entire pillars strategy.',
      buttonLabel: 'Begin Analysis',
    },
    'pillars': {
      icon: '🏛️',
      title: 'Identify Strategic Pillars',
      description: 'I\'ll cluster your SWOT items into 4-7 strategic pillars — the major transformation areas of your strategy. External pillars (Market, Customer, Innovation) come first, followed by internal pillars.',
      buttonLabel: 'Identify Pillars',
    },
    'allocation': {
      icon: '📅',
      title: 'Allocate Across 3 Years',
      description: 'I\'ll sequence each pillar across a 3-year roadmap based on urgency, dependencies, and strategic logic — Year 1 for foundations, Year 2 for growth, Year 3 for optimization.',
      buttonLabel: 'Allocate Pillars',
    },
    'tactics': {
      icon: '⚡',
      title: 'Define Tactics',
      description: 'I\'ll generate concrete action tactics for each pillar, organized by year. These are the specific moves your organization will take to execute the strategy.',
      buttonLabel: 'Define Tactics',
    },
  }

  const renderPillarsStepIntro = () => {
    const step = pillarsFlow.currentPillarsStep

    // Normal intro for all steps
    const intro = PILLARS_STEP_INTROS[step] || PILLARS_STEP_INTROS['competitive-simplified']
    return (
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-12">
        <div className="w-16 h-16 bg-gradient-to-br from-indigo-50 to-purple-50 rounded-2xl flex items-center justify-center shadow-sm border border-indigo-100 mb-6">
          <span className="text-3xl">{intro.icon}</span>
        </div>
        <h3 className="text-base font-bold text-slate-900 mb-2 text-center">{intro.title}</h3>
        <p className="text-sm text-slate-500 text-center leading-relaxed max-w-xs mb-8">
          {intro.description}
        </p>
        <button
          onClick={() => pillarsFlow.loadStepData(step)}
          className="px-6 py-3 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 transition-colors text-sm flex items-center gap-2 shadow-md shadow-indigo-200"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
          </svg>
          {intro.buttonLabel}
        </button>
      </div>
    )
  }

  const renderPillarsContent = () => {
    const { viewState: pViewState, loadingMessage: pLoadingMsg, loadingProgress: pProgress, errorMessage: pError } = pillarsFlow

    switch (pViewState) {
      case 'ready':
        return renderPillarsStepIntro()
      case 'loading':
        return (
          <div className="flex-1 flex flex-col items-center justify-center px-6 py-12">
            <div className="w-16 h-16 bg-gradient-to-br from-indigo-100 to-indigo-200 rounded-2xl flex items-center justify-center shadow-md mb-6">
              <svg className="animate-spin h-8 w-8 text-indigo-600" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
            </div>
            <p className="text-sm font-semibold text-slate-700 mb-2">{pLoadingMsg}</p>
            <div className="w-48 h-1.5 bg-slate-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-indigo-500 rounded-full transition-all duration-500"
                style={{ width: `${pProgress}%` }}
              />
            </div>
          </div>
        )
      case 'error':
        return (
          <div className="flex-1 flex flex-col items-center justify-center p-6 gap-4">
            <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center">
              <svg className="w-6 h-6 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <p className="text-sm text-red-600 text-center">{pError}</p>
            <button onClick={pillarsFlow.handleRetry} className="px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition-colors">
              Try Again
            </button>
          </div>
        )
      case 'confirmed':
        return (
          <div className="flex-1 flex flex-col items-center justify-center p-6 gap-3">
            <div className="w-14 h-14 rounded-full bg-emerald-100 flex items-center justify-center">
              <svg className="w-7 h-7 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <p className="text-sm font-semibold text-emerald-800">Step confirmed!</p>
            <p className="text-xs text-slate-500">Moving to next step...</p>
          </div>
        )
      case 'transitioning':
        return (
          <div className="flex-1 flex flex-col items-center justify-center p-6">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" />
          </div>
        )
      case 'presenting':
        return (
          <>
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {/* Step-specific summary in copilot panel */}
            <div className="bg-slate-50 rounded-xl p-4">
              <h3 className="text-sm font-bold text-slate-800 mb-1">{pillarsFlow.getStepTitle()}</h3>
              <p className="text-xs text-slate-600">{pillarsFlow.getStepDescription()}</p>
            </div>

            {/* Competitive step: recommend → discuss → confirm → value prop */}
            {pillarsFlow.currentPillarsStep === 'competitive-simplified' && pillarsFlow.competitiveRecommendData && !pillarsFlow.disciplineConfirmed && (
              <div className="space-y-3">
                <div className="bg-indigo-50 rounded-xl p-4 border border-indigo-200">
                  <p className="text-xs font-semibold text-indigo-600 uppercase tracking-wider mb-1">Recommended Discipline</p>
                  <p className="text-lg font-bold text-indigo-900">{pillarsFlow.competitiveRecommendData.discipline}</p>
                  {pillarsFlow.competitiveRecommendData.explanation && (
                    <p className="text-sm text-indigo-700 mt-1">{pillarsFlow.competitiveRecommendData.explanation}</p>
                  )}
                </div>
                {/* Market Reasoning */}
                {(pillarsFlow.competitiveRecommendData.marketReasoning?.length ?? 0) > 0 && (
                  <div className="text-xs text-slate-600 space-y-1.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Market Reasoning</p>
                    {pillarsFlow.competitiveRecommendData.marketReasoning!.map((r, i) => (
                      <p key={i}>•{' '}
                        {typeof r === 'object' && r !== null
                          ? <><strong className="text-slate-700">{r.title}:</strong>{' '}{r.text}</>
                          : r}
                      </p>
                    ))}
                  </div>
                )}
                {/* Internal Enablers */}
                {(pillarsFlow.competitiveRecommendData.internalEnablers?.length ?? 0) > 0 && (
                  <div className="text-xs text-slate-600 space-y-1.5 mt-2">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Internal Enablers</p>
                    {pillarsFlow.competitiveRecommendData.internalEnablers!.map((r, i) => (
                      <p key={i} className="text-slate-500">•{' '}
                        {typeof r === 'object' && r !== null
                          ? <><strong className="text-slate-600">{r.title}:</strong>{' '}{r.text}</>
                          : r}
                      </p>
                    ))}
                  </div>
                )}
                {/* Legacy fallback */}
                {!pillarsFlow.competitiveRecommendData.marketReasoning?.length && pillarsFlow.competitiveRecommendData.reasoning?.length && (
                  <div className="text-xs text-slate-600 space-y-1.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Why this discipline?</p>
                    {pillarsFlow.competitiveRecommendData.reasoning.map((r, i) => (
                      <p key={i}>• {r}</p>
                    ))}
                  </div>
                )}

                {/* Discussion messages */}
                {pillarsFlow.discussionMessages.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-slate-100">
                    {pillarsFlow.discussionMessages.map((msg, i) => (
                      <div key={i} className={`text-sm rounded-lg p-3 whitespace-pre-wrap ${
                        msg.role === 'user' ? 'bg-indigo-50 text-indigo-800 ml-6' : 'bg-slate-50 text-slate-700 mr-6'
                      }`}>
                        {msg.content}
                      </div>
                    ))}
                    {pillarsFlow.discussionLoading && (
                      <div className="bg-slate-50 text-slate-500 mr-6 rounded-lg p-3 flex items-center gap-2">
                        <div className="flex gap-1">
                          <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                          <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                          <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                        </div>
                        <span className="text-xs">Thinking...</span>
                      </div>
                    )}
                    <div ref={pillarsDiscussionEndRef} />
                  </div>
                )}
              </div>
            )}

            {/* After discipline confirmed + value prop generated — 3-sub-stage interactive review */}
            {pillarsFlow.currentPillarsStep === 'competitive-simplified' && pillarsFlow.disciplineConfirmed && pillarsFlow.competitiveValuePropData && (
              <div className="space-y-3">
                {/* Confirmed discipline banner */}
                <div className="bg-emerald-50 rounded-xl px-4 py-3 border border-emerald-200 flex items-center gap-2">
                  <svg className="w-4 h-4 text-emerald-600 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  <div>
                    <p className="text-[10px] font-semibold text-emerald-600 uppercase tracking-wider">Confirmed Discipline</p>
                    <p className="text-sm font-bold text-emerald-900">{pillarsFlow.competitiveRecommendData?.discipline}</p>
                  </div>
                </div>

                {/* Sub-stage 1: Target Segment & Needs */}
                {pillarsFlow.vpcSubStage === 'segment' && (
                  <>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-500">Step 1 of 3 — Review Target Segment &amp; Needs</p>

                    <div className="bg-white rounded-xl border border-slate-200 p-4">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">Target Customer</p>
                      {Array.isArray(pillarsFlow.competitiveValuePropData.targetCustomer) ? (
                        <ul className="space-y-1.5">
                          {(pillarsFlow.competitiveValuePropData.targetCustomer as string[]).map((bullet, i) => (
                            <li key={i} className="flex items-start gap-2 text-xs text-slate-700">
                              <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 flex-shrink-0 mt-1.5" />
                              {bullet}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-xs text-slate-700">{pillarsFlow.competitiveValuePropData.targetCustomer as string}</p>
                      )}
                    </div>

                    <div className="bg-white rounded-xl border border-slate-200 p-4">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">Customer Needs</p>
                      <ul className="space-y-1.5">
                        {pillarsFlow.competitiveValuePropData.needs.map((need, i) => (
                          <li key={i} className="flex items-start gap-2 text-xs text-slate-700">
                            <span className="w-4 h-4 rounded-full bg-indigo-100 text-indigo-700 text-[10px] font-bold flex items-center justify-center flex-shrink-0 mt-0.5">{i + 1}</span>
                            {need}
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* VPC discussion thread for segment stage */}
                    {pillarsFlow.vpcDiscussionMessages.length > 0 && (
                      <div className="space-y-2 pt-2 border-t border-slate-100">
                        {pillarsFlow.vpcDiscussionMessages.map((msg, i) => (
                          <div key={i} className={`text-xs rounded-lg p-3 whitespace-pre-wrap ${
                            msg.role === 'user' ? 'bg-indigo-50 text-indigo-800 ml-6' : 'bg-slate-50 text-slate-700 mr-6'
                          }`}>
                            {msg.content}
                          </div>
                        ))}
                        {pillarsFlow.vpcDiscussionLoading && (
                          <div className="bg-slate-50 text-slate-500 mr-6 rounded-lg p-3 flex items-center gap-2">
                            <div className="flex gap-1">
                              <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                              <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                              <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                            </div>
                            <span className="text-xs">Thinking...</span>
                          </div>
                        )}
                      </div>
                    )}
                  </>
                )}

                {/* Sub-stage 2: Value Statement */}
                {pillarsFlow.vpcSubStage === 'value-statement' && (
                  <>
                    <div className="bg-slate-50 rounded-lg px-3 py-1.5 border border-slate-200 flex items-center gap-1.5">
                      <svg className="w-3 h-3 text-emerald-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                      </svg>
                      <p className="text-xs text-slate-500">Segment &amp; Needs confirmed</p>
                    </div>

                    <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-500">Step 2 of 3 — Review Value Statement</p>

                    <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-4">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 mb-2">Value Statement</p>
                      <p className="text-sm text-indigo-900 leading-relaxed">{pillarsFlow.competitiveValuePropData.uniqueValue}</p>
                    </div>

                    {pillarsFlow.vpcDiscussionMessages.length > 0 && (
                      <div className="space-y-2 pt-2 border-t border-slate-100">
                        {pillarsFlow.vpcDiscussionMessages.map((msg, i) => (
                          <div key={i} className={`text-xs rounded-lg p-3 whitespace-pre-wrap ${
                            msg.role === 'user' ? 'bg-indigo-50 text-indigo-800 ml-6' : 'bg-slate-50 text-slate-700 mr-6'
                          }`}>
                            {msg.content}
                          </div>
                        ))}
                        {pillarsFlow.vpcDiscussionLoading && (
                          <div className="bg-slate-50 text-slate-500 mr-6 rounded-lg p-3 flex items-center gap-2">
                            <div className="flex gap-1">
                              <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                              <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                              <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                            </div>
                            <span className="text-xs">Thinking...</span>
                          </div>
                        )}
                      </div>
                    )}
                  </>
                )}

                {/* Sub-stage 3: Value Proposition table */}
                {pillarsFlow.vpcSubStage === 'differentiators' && (
                  <>
                    <div className="space-y-1">
                      {(['Segment & Needs confirmed', 'Value Statement confirmed'] as const).map((label, i) => (
                        <div key={i} className="bg-slate-50 rounded-lg px-3 py-1.5 border border-slate-200 flex items-center gap-1.5">
                          <svg className="w-3 h-3 text-emerald-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                          </svg>
                          <p className="text-xs text-slate-500">{label}</p>
                        </div>
                      ))}
                    </div>

                    <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-500">Step 3 of 3 — Review Value Proposition</p>

                    <div className="rounded-xl border border-slate-200 overflow-hidden">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200">
                            <th className="text-left px-3 py-2 font-bold text-slate-600 uppercase tracking-wider w-[28%]">Value</th>
                            <th className="text-left px-3 py-2 font-bold text-slate-600 uppercase tracking-wider w-[45%]">Description</th>
                            <th className="text-left px-3 py-2 font-bold text-slate-600 uppercase tracking-wider w-[27%]">Measures</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 bg-white">
                          {pillarsFlow.competitiveValuePropData.keyDifferentiators.map((diff, i) => {
                            if (typeof diff === 'string') {
                              return (
                                <tr key={i}>
                                  <td className="px-3 py-2 text-slate-700" colSpan={3}>{diff}</td>
                                </tr>
                              )
                            }
                            return (
                              <tr key={i}>
                                <td className="px-3 py-2 font-semibold text-slate-900 align-top">{diff.name}</td>
                                <td className="px-3 py-2 text-slate-600 align-top leading-relaxed">{diff.description}</td>
                                <td className="px-3 py-2 align-top">
                                  <ul className="space-y-0.5">
                                    {diff.measures?.map((m, mi) => (
                                      <li key={mi} className="text-slate-500 flex items-start gap-1">
                                        <span className="text-emerald-500 mt-0.5">•</span>{m}
                                      </li>
                                    ))}
                                  </ul>
                                </td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    </div>

                    {pillarsFlow.vpcDiscussionMessages.length > 0 && (
                      <div className="space-y-2 pt-2 border-t border-slate-100">
                        {pillarsFlow.vpcDiscussionMessages.map((msg, i) => (
                          <div key={i} className={`text-xs rounded-lg p-3 whitespace-pre-wrap ${
                            msg.role === 'user' ? 'bg-indigo-50 text-indigo-800 ml-6' : 'bg-slate-50 text-slate-700 mr-6'
                          }`}>
                            {msg.content}
                          </div>
                        ))}
                        {pillarsFlow.vpcDiscussionLoading && (
                          <div className="bg-slate-50 text-slate-500 mr-6 rounded-lg p-3 flex items-center gap-2">
                            <div className="flex gap-1">
                              <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                              <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                              <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                            </div>
                            <span className="text-xs">Thinking...</span>
                          </div>
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {pillarsFlow.currentPillarsStep === 'pillars' && pillarsFlow.pillarsData && (
              <div className="space-y-2">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 px-1">
                  {pillarsFlow.pillarsData.length} Strategic Pillars — Review, remove, or add before confirming
                </p>
                {pillarsFlow.pillarsData.map((p, i) => (
                  <div
                    key={p.id}
                    className={`rounded-xl border p-3 ${
                      p.orientation === 'external'
                        ? 'bg-indigo-50 border-indigo-200 border-l-4 border-l-indigo-400'
                        : p.orientation === 'internal'
                        ? 'bg-amber-50 border-amber-200 border-l-4 border-l-amber-400'
                        : 'bg-white border-slate-200'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      <span className="w-6 h-6 rounded bg-white/80 flex items-center justify-center text-xs font-bold text-slate-700 border border-slate-200 flex-shrink-0 mt-0.5">
                        {i + 1}
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap mb-0.5">
                          <p className="text-sm font-bold text-slate-900">{p.name}</p>
                          {p.orientation && (
                            <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-semibold flex-shrink-0 ${
                              p.orientation === 'external'
                                ? 'bg-indigo-100 text-indigo-700'
                                : 'bg-amber-100 text-amber-700'
                            }`}>
                              {p.orientation === 'external' ? 'External' : 'Internal'}
                            </span>
                          )}
                        </div>
                        {p.scope && <p className="text-xs text-slate-500 truncate">{p.scope}</p>}
                      </div>
                      <button
                        onClick={() => pillarsFlow.handleRemovePillar(p.id)}
                        className="p-1 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded transition-colors flex-shrink-0"
                        title="Remove pillar"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  </div>
                ))}
                <button
                  onClick={pillarsFlow.handleAddPillar}
                  className="w-full py-2 text-xs font-semibold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors border border-dashed border-indigo-300"
                >
                  + Add Pillar
                </button>
              </div>
            )}

            {pillarsFlow.currentPillarsStep === 'allocation' && pillarsFlow.allocationData && (() => {
              const ALLOC_YEARS = [
                { key: 'year1' as const, label: 'Year 1', sub: 'Establish & Build', bg: 'bg-blue-50', text: 'text-blue-700', bullet: 'bg-blue-400' },
                { key: 'year2' as const, label: 'Year 2', sub: 'Scale & Grow', bg: 'bg-emerald-50', text: 'text-emerald-700', bullet: 'bg-emerald-400' },
                { key: 'year3' as const, label: 'Year 3', sub: 'Optimize & Lead', bg: 'bg-purple-50', text: 'text-purple-700', bullet: 'bg-purple-400' },
              ]
              const toAllocBullets = (val: string | string[]): string[] =>
                Array.isArray(val) ? val.filter(Boolean) : val ? [val] : []
              return (
                <div className="space-y-4">
                  {/* Allocation table */}
                  <div className="overflow-x-auto rounded-xl border border-slate-200">
                    <table className="w-full text-xs border-collapse">
                      <thead>
                        <tr>
                          <th className="text-left px-3 py-2.5 bg-slate-50 border-b border-slate-200 font-bold text-slate-600 w-[20%]">Pillar</th>
                          {ALLOC_YEARS.map(y => (
                            <th key={y.key} className={`px-3 py-2.5 border-b border-slate-200 border-l ${y.bg} text-left w-[26.7%]`}>
                              <span className={`font-bold ${y.text}`}>{y.label}</span>
                              <span className="block text-[9px] text-slate-400 font-normal mt-0.5">{y.sub}</span>
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {pillarsFlow.allocationData.pillarAllocations.map((a, idx) => (
                          <tr key={a.pillarId} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'}>
                            <td className="px-3 py-2.5 font-semibold text-slate-800 border-b border-slate-100 align-top">{a.pillarName}</td>
                            {ALLOC_YEARS.map(y => {
                              const bullets = toAllocBullets(a.themes[y.key])
                              return (
                                <td key={y.key} className={`px-3 py-2.5 border-b border-slate-100 border-l align-top`}>
                                  {bullets.length > 0 ? (
                                    <ul className="space-y-1">
                                      {bullets.map((b, bi) => (
                                        <li key={bi} className="flex items-start gap-1.5">
                                          <span className={`w-1 h-1 rounded-full ${y.bullet} flex-shrink-0 mt-1.5`} />
                                          <span className={`leading-relaxed ${y.text}`}>{b}</span>
                                        </li>
                                      ))}
                                    </ul>
                                  ) : <span className="text-slate-400">—</span>}
                                </td>
                              )
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Allocation discussion chat */}
                  <div className="bg-slate-50 rounded-xl border border-slate-200 p-3 space-y-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Discuss or Refine</p>
                    {pillarsFlow.allocationDiscussionMessages.length > 0 && (
                      <div className="space-y-2 max-h-48 overflow-y-auto">
                        {pillarsFlow.allocationDiscussionMessages.map((msg, i) => (
                          <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                            <div className={`max-w-[85%] rounded-lg px-3 py-2 text-xs leading-relaxed ${
                              msg.role === 'user'
                                ? 'bg-indigo-600 text-white'
                                : 'bg-white border border-slate-200 text-slate-700'
                            }`}>
                              {msg.content}
                            </div>
                          </div>
                        ))}
                        {pillarsFlow.allocationDiscussionLoading && (
                          <div className="flex justify-start">
                            <div className="bg-white border border-slate-200 rounded-lg px-3 py-2 flex items-center gap-1">
                              <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                              <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                              <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                    <div className="flex gap-2">
                      <textarea
                        value={allocationChatInput}
                        onChange={e => setAllocationChatInput(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === 'Enter' && !e.shiftKey && allocationChatInput.trim() && !pillarsFlow.allocationDiscussionLoading) {
                            e.preventDefault()
                            const msg = allocationChatInput.trim()
                            setAllocationChatInput('')
                            pillarsFlow.sendAllocationDiscussionMessage(msg)
                          }
                        }}
                        placeholder="Ask about or refine the 3-year themes..."
                        disabled={pillarsFlow.allocationDiscussionLoading}
                        className="flex-1 px-3 py-2 bg-white rounded-xl border border-slate-200 outline-none resize-none text-xs placeholder:text-slate-400 focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                        rows={1}
                        style={{ minHeight: '36px', maxHeight: '100px' }}
                      />
                      <button
                        onClick={() => {
                          if (allocationChatInput.trim() && !pillarsFlow.allocationDiscussionLoading) {
                            const msg = allocationChatInput.trim()
                            setAllocationChatInput('')
                            pillarsFlow.sendAllocationDiscussionMessage(msg)
                          }
                        }}
                        disabled={!allocationChatInput.trim() || pillarsFlow.allocationDiscussionLoading}
                        className="p-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-colors disabled:opacity-50 flex-shrink-0"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>
              )
            })()}

            {pillarsFlow.currentPillarsStep === 'tactics' && pillarsFlow.tacticsData && (
              <div className="space-y-3">
                {pillarsFlow.tacticsData.map(pt => (
                  <div key={pt.pillarId} className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                    <div className="px-3 py-2 bg-slate-50 border-b border-slate-100">
                      <p className="text-xs font-bold text-slate-800">{pt.pillarName}</p>
                      <p className="text-[10px] text-slate-400">{pt.year1?.length || 0} tactics · Year 1</p>
                    </div>
                    <div className="divide-y divide-slate-50">
                      {(pt.year1 || []).map((item, i) => (
                        <div key={i} className="px-3 py-2.5 flex gap-2">
                          <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-700 text-[10px] font-bold flex items-center justify-center flex-shrink-0 mt-0.5">{i + 1}</span>
                          <div className="flex-1 min-w-0">
                            {item.title && (
                              <p className="text-xs font-bold text-slate-900 leading-snug mb-0.5">{item.title}</p>
                            )}
                            <p className="text-xs text-slate-600 leading-snug">{item.tactic}</p>
                            {item.measure && (
                              <p className="text-[10px] text-emerald-700 mt-1 flex items-center gap-1">
                                <svg className="w-3 h-3 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                                </svg>
                                {item.measure}
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}


          </div>

          {/* Chat input — discipline stage */}
          {pillarsFlow.currentPillarsStep === 'competitive-simplified' && pillarsFlow.competitiveRecommendData && !pillarsFlow.disciplineConfirmed && (
            <div className="px-4 py-3 border-t border-slate-200 bg-white flex-shrink-0">
              <div className="flex items-end gap-2">
                <textarea
                  value={discussionInput}
                  onChange={(e) => {
                    setDiscussionInput(e.target.value)
                    e.target.style.height = 'auto'
                    e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px'
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault()
                      if (discussionInput.trim() && !pillarsFlow.discussionLoading) {
                        const msg = discussionInput.trim()
                        pillarsFlow.setDiscussionMessages(prev => [...prev, { role: 'user', content: msg }])
                        setDiscussionInput('')
                        pillarsFlow.sendDiscussionMessage(msg)
                      }
                    }
                  }}
                  placeholder="Ask about the recommendation..."
                  disabled={pillarsFlow.discussionLoading}
                  className="flex-1 px-3 py-2 bg-slate-50 rounded-xl border border-slate-200 outline-none resize-none text-sm placeholder:text-slate-400 focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  rows={1}
                  style={{ minHeight: '40px', maxHeight: '120px' }}
                />
                <button
                  onClick={() => {
                    if (discussionInput.trim() && !pillarsFlow.discussionLoading) {
                      const msg = discussionInput.trim()
                      pillarsFlow.setDiscussionMessages(prev => [...prev, { role: 'user', content: msg }])
                      setDiscussionInput('')
                      pillarsFlow.sendDiscussionMessage(msg)
                    }
                  }}
                  disabled={!discussionInput.trim() || pillarsFlow.discussionLoading}
                  className="p-2.5 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-colors disabled:opacity-50"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                  </svg>
                </button>
              </div>
              <p className="mt-1.5 text-[10px] text-slate-400">
                Enter to send, Shift+Enter for new line
              </p>
            </div>
          )}

          {/* Chat input — VPC sub-stages (segment / value-statement / differentiators) */}
          {pillarsFlow.currentPillarsStep === 'competitive-simplified' && pillarsFlow.disciplineConfirmed && pillarsFlow.vpcSubStage && (
            <div className="px-4 py-3 border-t border-slate-200 bg-white flex-shrink-0">
              <div className="flex items-end gap-2">
                <textarea
                  value={vpcDiscussionInput}
                  onChange={(e) => {
                    setVpcDiscussionInput(e.target.value)
                    e.target.style.height = 'auto'
                    e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px'
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault()
                      if (vpcDiscussionInput.trim() && !pillarsFlow.vpcDiscussionLoading) {
                        const msg = vpcDiscussionInput.trim()
                        setVpcDiscussionInput('')
                        pillarsFlow.sendVpcDiscussionMessage(msg)
                      }
                    }
                  }}
                  placeholder={
                    pillarsFlow.vpcSubStage === 'segment'
                      ? 'Ask about the target customer or needs...'
                      : pillarsFlow.vpcSubStage === 'value-statement'
                      ? 'Ask about the value statement...'
                      : 'Ask about the value proposition...'
                  }
                  disabled={pillarsFlow.vpcDiscussionLoading}
                  className="flex-1 px-3 py-2 bg-slate-50 rounded-xl border border-slate-200 outline-none resize-none text-sm placeholder:text-slate-400 focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  rows={1}
                  style={{ minHeight: '40px', maxHeight: '120px' }}
                />
                <button
                  onClick={() => {
                    if (vpcDiscussionInput.trim() && !pillarsFlow.vpcDiscussionLoading) {
                      const msg = vpcDiscussionInput.trim()
                      setVpcDiscussionInput('')
                      pillarsFlow.sendVpcDiscussionMessage(msg)
                    }
                  }}
                  disabled={!vpcDiscussionInput.trim() || pillarsFlow.vpcDiscussionLoading}
                  className="p-2.5 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-colors disabled:opacity-50"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                  </svg>
                </button>
              </div>
              <p className="mt-1.5 text-[10px] text-slate-400">
                Enter to send, Shift+Enter for new line
              </p>
            </div>
          )}

          {/* Action buttons — fixed bottom section (matches Analysis pattern) */}
          <div className="px-4 py-3 border-t border-slate-200 bg-slate-50 flex-shrink-0">
            <div className="flex gap-3">
              <button
                onClick={onClose}
                className="w-[35%] px-3 py-2.5 text-sm font-semibold rounded-xl transition-colors flex items-center justify-center gap-2 text-slate-600 bg-white border border-slate-200 hover:border-slate-300 hover:bg-white/80"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
                </svg>
                Save & Exit
              </button>
              {/* Footer confirm button */}
              {pillarsFlow.currentPillarsStep === 'competitive-simplified' && !pillarsFlow.disciplineConfirmed ? (
                <button
                  onClick={pillarsFlow.handleConfirmDiscipline}
                  className="flex-1 px-4 py-3 text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-colors flex items-center justify-center gap-2 shadow-lg shadow-indigo-200 font-semibold"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Confirm &amp; Continue
                </button>
              ) : pillarsFlow.currentPillarsStep === 'competitive-simplified' && pillarsFlow.vpcSubStage === 'segment' ? (
                <button
                  onClick={pillarsFlow.confirmVpcSegment}
                  className="flex-1 px-4 py-3 text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-colors flex items-center justify-center gap-2 shadow-lg shadow-indigo-200 font-semibold"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Confirm &amp; Continue
                </button>
              ) : pillarsFlow.currentPillarsStep === 'competitive-simplified' && pillarsFlow.vpcSubStage === 'value-statement' ? (
                <button
                  onClick={pillarsFlow.confirmVpcValueStatement}
                  className="flex-1 px-4 py-3 text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-colors flex items-center justify-center gap-2 shadow-lg shadow-indigo-200 font-semibold"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Confirm &amp; Continue
                </button>
              ) : pillarsFlow.currentPillarsStep === 'competitive-simplified' && pillarsFlow.vpcSubStage === 'differentiators' ? (
                <button
                  onClick={pillarsFlow.handleConfirmVpcFinal}
                  className="flex-1 px-4 py-3 text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-colors flex items-center justify-center gap-2 shadow-lg shadow-indigo-200 font-semibold"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Confirm &amp; Continue
                </button>
              ) : pillarsFlow.currentPillarsStep === 'pillars' ? (
                <button
                  onClick={pillarsFlow.handleConfirmPillars}
                  disabled={!pillarsFlow.pillarsData || pillarsFlow.pillarsData.length === 0}
                  className="flex-1 px-4 py-3 text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-colors flex items-center justify-center gap-2 shadow-lg shadow-indigo-200 font-semibold disabled:opacity-50"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Confirm &amp; Continue
                </button>
              ) : pillarsFlow.currentPillarsStep === 'allocation' ? (
                <button
                  onClick={pillarsFlow.handleConfirmAllocation}
                  disabled={!pillarsFlow.allocationData}
                  className="flex-1 px-4 py-3 text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-colors flex items-center justify-center gap-2 shadow-lg shadow-indigo-200 font-semibold disabled:opacity-50"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Confirm &amp; Continue
                </button>
              ) : pillarsFlow.currentPillarsStep === 'tactics' ? (
                <button
                  onClick={pillarsFlow.handleConfirmTactics}
                  disabled={!pillarsFlow.tacticsData}
                  className="flex-1 px-4 py-3 text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-colors flex items-center justify-center gap-2 shadow-lg shadow-indigo-200 font-semibold disabled:opacity-50"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Confirm &amp; Continue
                </button>
              ) : (
                <button
                  onClick={pillarsFlow.handleConfirmStep}
                  className="flex-1 px-4 py-3 text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-colors flex items-center justify-center gap-2 shadow-lg shadow-indigo-200 font-semibold"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Confirm &amp; Continue
                </button>
              )}
            </div>
          </div>
          </>
        )
      default:
        return (
          <div className="flex-1 flex flex-col items-center justify-center p-6">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" />
          </div>
        )
    }
  }

  // ─── Content Router ───────────────────────────────────────────────────────

  const renderContent = () => {
    if (isPillarsMode) return renderPillarsContent()
    if (mode === 'expert') return renderExpertContent()

    switch (viewState) {
      case 'ready':
        return renderReady()
      case 'loading':
        return renderLoading()
      case 'error':
        return renderError()
      case 'confirmed':
        return renderConfirmed()
      case 'transitioning':
        return renderTransitioning()
      case 'discussing':
        return renderDiscussing()
      case 'adjusting':
        switch (currentStep) {
          case 'competitive':
            return renderCompetitiveAdjusting()
          default:
            return renderCorporatePresenting()
        }
      case 'presenting':
        switch (currentStep) {
          case 'corporate':
            return renderCorporatePresenting()
          case 'competitive':
            return renderCompetitivePresenting()
          case 'directional':
            return renderDirectionalPresenting()
          case 'capabilities':
            return renderCapabilitiesPresenting()
        }
      default:
        return renderLoading()
    }
  }

  // ─── Portal Render ────────────────────────────────────────────────────────

  if (!mounted) return null

  const currentStepIndex = isPillarsMode
    ? PILLARS_STEP_CONFIG.findIndex(s => s.id === pillarsFlow.currentPillarsStep)
    : STEPS.findIndex(s => s.id === currentStep)
  const activeSteps = isPillarsMode ? PILLARS_STEP_CONFIG : STEPS
  const activeCompletionState = isPillarsMode ? pillarsFlow.completionState : completionState

  const panelContent = (
    <div
      ref={panelRef}
      className={`fixed top-0 right-0 h-full bg-white shadow-2xl border-l border-slate-200 z-[9999] flex flex-col transform transition-all duration-300 ease-out ${
        panelSize === 'maximized' ? 'w-[calc(100vw-60px)]' : panelSize === 'expanded' ? 'w-[55%] min-w-[500px] max-w-[900px]' : 'w-[35%] min-w-[400px] max-w-[550px]'
      } ${isVisible ? 'translate-x-0' : 'translate-x-full'}`}
    >
      {/* Header */}
      <div className="border-b border-slate-200 px-4 py-3">
        {/* Single row: stepper + title + buttons */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 flex-shrink-0">
            {activeSteps.map((step, idx) => (
              <div key={step.id} className="flex items-center gap-1.5">
                <button
                  onClick={() => {
                    if (isPillarsMode) {
                      if (activeCompletionState[step.id as keyof typeof activeCompletionState]) {
                        pillarsFlow.goToStep(step.id as PillarsStepType)
                      }
                    } else {
                      if (completionState[step.id as StrategyStep]) onStepChange(step.id as StrategyStep)
                    }
                  }}
                  disabled={!activeCompletionState[step.id as keyof typeof activeCompletionState] && idx !== currentStepIndex}
                  className={`w-5 h-5 rounded-full flex items-center justify-center text-[8px] font-bold transition-all ${
                    activeCompletionState[step.id as keyof typeof activeCompletionState]
                      ? 'bg-emerald-500 text-white cursor-pointer hover:bg-emerald-600'
                      : idx === currentStepIndex
                      ? 'bg-indigo-600 text-white ring-2 ring-indigo-300 ring-offset-1'
                      : 'bg-slate-200 text-slate-400'
                  }`}
                >
                  {activeCompletionState[step.id as keyof typeof activeCompletionState] ? (
                    <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  ) : (
                    idx + 1
                  )}
                </button>
                {idx < activeSteps.length - 1 && (
                  <div className={`w-3 h-0.5 ${idx < currentStepIndex ? 'bg-emerald-400' : 'bg-slate-200'}`} />
                )}
              </div>
            ))}
          </div>

          <h2 className="text-sm font-bold text-slate-900 flex-1 truncate">
            {activeSteps[currentStepIndex]?.label}
          </h2>

          <div className="flex items-center gap-0.5 flex-shrink-0">
            {/* Maximize toggle (leftmost) — square icon = full screen */}
            <button
              onClick={toggleMaximized}
              className={`p-1.5 hover:bg-slate-100 rounded-lg transition-colors ${panelSize === 'maximized' ? 'bg-slate-100' : ''}`}
              title={panelSize === 'maximized' ? 'Exit full width' : 'Full width'}
            >
              {panelSize === 'maximized' ? (
                <svg className="w-4 h-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 9V4.5M9 9H4.5M15 9h4.5M15 9V4.5M9 15v4.5M9 15H4.5M15 15h4.5M15 15v4.5" />
                </svg>
              ) : (
                <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3.75h16.5v16.5H3.75z" />
                </svg>
              )}
            </button>
            {/* Expand toggle — horizontal arrows = wider */}
            <button
              onClick={toggleExpanded}
              className={`p-1.5 hover:bg-slate-100 rounded-lg transition-colors ${panelSize === 'expanded' ? 'bg-slate-100' : ''}`}
              title={panelSize === 'expanded' ? 'Default size' : 'Expand panel'}
            >
              {panelSize === 'expanded' ? (
                <svg className="w-4 h-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M18.75 12H5.25M9 8.25L5.25 12 9 15.75M15 8.25l3.75 3.75L15 15.75" />
                </svg>
              ) : (
                <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 15L12 18.75 15.75 15M8.25 9L12 5.25 15.75 9" transform="rotate(90 12 12)" />
                </svg>
              )}
            </button>
            {/* Close (rightmost) — right chevron */}
            <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors" title="Collapse panel">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        </div>

        {/* Capabilities sub-stepper */}
        {currentStep === 'capabilities' && (viewState === 'presenting' || viewState === 'loading') && (
          <div className="flex items-center gap-1 mt-2">
            {CAPABILITIES_SUB_STEPS.map((sub, idx) => {
              const subIdx = CAPABILITIES_SUB_STEPS.findIndex(s => s.id === capabilitiesSubStep)
              return (
                <div key={sub.id} className="flex items-center gap-1">
                  <span className={`text-[9px] font-semibold px-2 py-0.5 rounded-full ${
                    idx === subIdx ? 'bg-indigo-100 text-indigo-700'
                    : idx < subIdx ? 'text-emerald-600'
                    : 'text-slate-400'
                  }`}>
                    {sub.label}
                  </span>
                  {idx < CAPABILITIES_SUB_STEPS.length - 1 && (
                    <span className="text-slate-300 text-[9px]">→</span>
                  )}
                </div>
              )
            })}
          </div>
        )}

        {/* Competitive sub-stepper */}
        {currentStep === 'competitive' && (viewState === 'presenting' || viewState === 'loading') && (
          <div className="flex items-center gap-1 mt-2">
            {COMPETITIVE_SUB_STEPS.map((sub, idx) => {
              const subIdx = COMPETITIVE_SUB_STEPS.findIndex(s => s.id === competitiveSubStep)
              return (
                <div key={sub.id} className="flex items-center gap-1">
                  <span className={`text-[9px] font-semibold px-2 py-0.5 rounded-full ${
                    idx === subIdx ? 'bg-indigo-100 text-indigo-700'
                    : idx < subIdx ? 'text-emerald-600'
                    : 'text-slate-400'
                  }`}>
                    {sub.label}
                  </span>
                  {idx < COMPETITIVE_SUB_STEPS.length - 1 && (
                    <span className="text-slate-300 text-[9px]">→</span>
                  )}
                </div>
              )
            })}
          </div>
        )}

        {/* Directional sub-stepper */}
        {currentStep === 'directional' && (viewState === 'presenting' || viewState === 'loading') && (
          <div className="flex items-center gap-1 mt-2">
            {DIRECTIONAL_SUB_STEPS.map((sub, idx) => {
              const subIdx = DIRECTIONAL_SUB_STEPS.findIndex(s => s.id === directionalSubStep)
              return (
                <div key={sub.id} className="flex items-center gap-1">
                  <span className={`text-[9px] font-semibold px-2 py-0.5 rounded-full ${
                    idx === subIdx ? 'bg-indigo-100 text-indigo-700'
                    : idx < subIdx ? 'text-emerald-600'
                    : 'text-slate-400'
                  }`}>
                    {sub.label}
                  </span>
                  {idx < DIRECTIONAL_SUB_STEPS.length - 1 && (
                    <span className="text-slate-300 text-[9px]">→</span>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Content */}
      {renderContent()}
    </div>
  )

  return (
    <>
      {createPortal(panelContent, document.body)}
      {/* Pillars coherence review modal — rendered here to access pillarsFlow data */}
      {isPillarsMode && (
        <PillarsCoherenceReview
          isOpen={showPillarsCoherenceModal}
          onClose={() => setShowPillarsCoherenceModal(false)}
          projectId={projectId}
          pillars={pillarsFlow.pillarsData || []}
          competitiveDiscipline={pillarsFlow.competitiveRecommendData?.discipline}
          onComplete={(score) => {
            setShowPillarsCoherenceModal(false)
            // Mark coherence complete and trigger all-complete flow
            pillarsFlow.handleConfirmStep()
          }}
        />
      )}
    </>
  )
}
