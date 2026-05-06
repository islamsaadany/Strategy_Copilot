import { useState, useCallback, useRef } from 'react'

// ─── Types ────────────────────────────────────────────────────────────────────

export type PillarsStep = 'competitive-simplified' | 'pillars' | 'allocation' | 'tactics'
export type PillarsViewState = 'ready' | 'loading' | 'presenting' | 'discussing' | 'adjusting' | 'confirmed' | 'transitioning' | 'error'

export interface ReasoningPoint {
  title: string
  text: string
}

export interface CompetitiveRecommendData {
  discipline: string
  explanation: string
  marketReasoning: (ReasoningPoint | string)[]
  internalEnablers: (ReasoningPoint | string)[]
  // Legacy support
  reasoning?: string[]
}

export interface KeyDifferentiator {
  name: string
  description: string
  measures: string[]
}

export interface CompetitiveValuePropData {
  targetCustomer: string | string[]
  needs: string[]
  uniqueValue: string
  keyDifferentiators: (KeyDifferentiator | string)[]
}

export interface PillarData {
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

export interface PillarThemesData {
  pillarId: string
  pillarName: string
  // string[] is the new format (2-3 bullets); string is kept for backward compat with saved data
  themes: { year1: string | string[]; year2: string | string[]; year3: string | string[] }
}

export interface YearAllocationResult {
  pillarAllocations: PillarThemesData[]
  yearSummaries: { year1: string; year2: string; year3: string }
}

export interface TacticWithMeasure {
  title?: string
  tactic: string
  measure: string
}

export interface PillarTacticsData {
  pillarId: string
  pillarName: string
  year1: TacticWithMeasure[]
}

export interface CoherenceData {
  swotCoverage: { score: number; covered: string[]; uncovered: string[] }
  foundationAlignment: { score: number; aligned: string[]; gaps: string[] }
  disciplineAlignment?: { score: number; aligned: string[]; gaps: string[] }
  overallScore: number
  recommendations?: string[]
}

export const PILLARS_STEP_CONFIG: { id: PillarsStep; label: string; shortLabel: string }[] = [
  { id: 'competitive-simplified', label: 'Competitive Focus', shortLabel: 'Focus' },
  { id: 'pillars', label: 'Identify', shortLabel: 'Identify' },
  { id: 'allocation', label: 'Allocate', shortLabel: 'Allocate' },
  { id: 'tactics', label: 'Define', shortLabel: 'Define' },
]

interface UsePillarsCopilotFlowProps {
  projectId: string
  onStepChange: (step: string) => void
  onStepComplete: (step: string) => void
  onAllComplete: () => void
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function usePillarsCopilotFlow({
  projectId,
  onStepChange,
  onStepComplete,
  onAllComplete,
}: UsePillarsCopilotFlowProps) {
  const abortControllerRef = useRef<AbortController | null>(null)

  // View state — starts at 'ready' to show step intro before auto-loading
  const [viewState, setViewState] = useState<PillarsViewState>('ready')
  const [loadingMessage, setLoadingMessage] = useState('Preparing competitive analysis...')
  const [loadingProgress, setLoadingProgress] = useState(0)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  // Current pillars step
  const [currentPillarsStep, setCurrentPillarsStep] = useState<PillarsStep>('competitive-simplified')

  // Step data
  const [competitiveRecommendData, setCompetitiveRecommendData] = useState<CompetitiveRecommendData | null>(null)
  const [competitiveValuePropData, setCompetitiveValuePropData] = useState<CompetitiveValuePropData | null>(null)
  const [pillarsData, setPillarsData] = useState<PillarData[] | null>(null)
  const [allocationData, setAllocationData] = useState<YearAllocationResult | null>(null)
  const [tacticsData, setTacticsData] = useState<PillarTacticsData[] | null>(null)
  const [coherenceData, setCoherenceData] = useState<CoherenceData | null>(null)

  // Discussion state (for chat on competitive-simplified step)
  const [discussionMessages, setDiscussionMessages] = useState<{ role: 'user' | 'ai'; content: string }[]>([])
  const [discussionLoading, setDiscussionLoading] = useState(false)
  // Track whether discipline is confirmed (before value prop generation)
  const [disciplineConfirmed, setDisciplineConfirmed] = useState(false)

  // VPC sub-stage: 3-step progressive reveal after value prop is generated
  const [vpcSubStage, setVpcSubStage] = useState<'segment' | 'value-statement' | 'differentiators' | null>(null)
  const [vpcDiscussionMessages, setVpcDiscussionMessages] = useState<{ role: 'user' | 'ai'; content: string }[]>([])
  const [vpcDiscussionLoading, setVpcDiscussionLoading] = useState(false)

  // Completion state
  const [completionState, setCompletionState] = useState<Record<PillarsStep, boolean>>({
    'competitive-simplified': false,
    pillars: false,
    allocation: false,
    tactics: false,
  })

  // ─── API Callers ──────────────────────────────────────────────────────────

  const callPillarsAPI = async (action: string, extraBody: Record<string, any> = {}, signal?: AbortSignal) => {
    const res = await fetch('/api/strategies/pillars/generate-guided', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ projectId, action, ...extraBody }),
      signal,
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Unknown error' }))
      throw new Error(err.error || `API error: ${res.status}`)
    }
    const data = await res.json()
    if (!data.success) throw new Error(data.error || 'API returned failure')
    return data.data
  }

  const savePillarsIteration = async (updateData: Record<string, any>) => {
    // Silent background upsert via PATCH endpoint
    await fetch(`/api/strategies/pillars/${projectId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updateData),
    }).catch(err => console.error('[PillarsCopilot] Failed to save pillars iteration:', err))
  }

  // ─── Load Functions ───────────────────────────────────────────────────────

  const loadCompetitiveRecommend = useCallback(async () => {
    if (abortControllerRef.current) abortControllerRef.current.abort()
    const controller = new AbortController()
    abortControllerRef.current = controller

    setViewState('loading')
    setLoadingMessage('Analyzing competitive positioning...')
    setLoadingProgress(20)
    setDisciplineConfirmed(false)
    setDiscussionMessages([])
    setVpcSubStage(null)
    setCompetitiveValuePropData(null)

    try {
      setLoadingProgress(50)
      const result = await callPillarsAPI('competitive-recommend', {}, controller.signal)
      setLoadingProgress(90)
      setCompetitiveRecommendData(result)

      // NOTE: Do NOT broadcast to tab yet — copilot-first. Page updates on confirmation.
      // Silent save
      savePillarsIteration({ competitiveResult: { recommend: result, valueProp: null }, currentStep: 'competitive-simplified' })

      setLoadingProgress(100)
      setViewState('presenting')
    } catch (err: any) {
      if (err.name === 'AbortError') return
      console.error('[PillarsCopilot] Failed to load competitive recommend:', err)
      setErrorMessage(err.message || 'Failed to generate competitive recommendation')
      setViewState('error')
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId])

  const loadCompetitiveValueProp = useCallback(async () => {
    if (!competitiveRecommendData) return

    if (abortControllerRef.current) abortControllerRef.current.abort()
    const controller = new AbortController()
    abortControllerRef.current = controller

    // Clear stale VPC data before loading to prevent showing wrong sub-stage during transition
    setCompetitiveValuePropData(null)
    setVpcSubStage(null)
    setViewState('loading')
    setLoadingMessage('Generating value proposition canvas...')
    setLoadingProgress(20)

    try {
      setLoadingProgress(50)
      const result = await callPillarsAPI('competitive-value-prop', { discipline: competitiveRecommendData.discipline }, controller.signal)
      setLoadingProgress(90)
      setCompetitiveValuePropData(result)

      // NOTE: Do NOT broadcast to tab yet — progressive reveal happens on sub-stage confirmations.
      // Silent save with full competitive result
      savePillarsIteration({ competitiveResult: { recommend: competitiveRecommendData, valueProp: result } })

      setLoadingProgress(100)
      setVpcSubStage('segment')
      setVpcDiscussionMessages([])
      setViewState('presenting')
    } catch (err: any) {
      if (err.name === 'AbortError') return
      console.error('[PillarsCopilot] Failed to load value prop:', err)
      setErrorMessage(err.message || 'Failed to generate value proposition')
      setViewState('error')
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId, competitiveRecommendData])

  // Chat discussion for competitive step
  const sendDiscussionMessage = useCallback(async (userMessage: string) => {
    if (!competitiveRecommendData) return

    setDiscussionLoading(true)

    try {
      const response = await fetch('/api/strategies/copilot/discuss', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId,
          phase: 'pillars-competitive',
          context: competitiveRecommendData,
          messages: [...discussionMessages, { role: 'user', content: userMessage }],
        }),
      })

      const data = await response.json()

      if (data.success) {
        setDiscussionMessages(prev => [...prev, { role: 'ai', content: data.data.response }])
      } else {
        setDiscussionMessages(prev => [...prev, { role: 'ai', content: `I encountered an issue: ${data.error || 'Please try again.'}` }])
      }
    } catch {
      setDiscussionMessages(prev => [...prev, { role: 'ai', content: 'Sorry, I couldn\'t process your question. Please try again.' }])
    } finally {
      setDiscussionLoading(false)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId, competitiveRecommendData, discussionMessages])

  // VPC sub-stage: confirm segment → broadcast target customer + needs to page, advance to value-statement
  const confirmVpcSegment = useCallback(() => {
    if (competitiveRecommendData && competitiveValuePropData) {
      window.dispatchEvent(new CustomEvent('copilot:pillars-competitive-update', {
        detail: {
          recommend: competitiveRecommendData,
          valueProp: {
            targetCustomer: competitiveValuePropData.targetCustomer,
            needs: competitiveValuePropData.needs,
            uniqueValue: null,
            keyDifferentiators: [],
          },
        },
      }))
    }
    setVpcSubStage('value-statement')
    setVpcDiscussionMessages([])
  }, [competitiveRecommendData, competitiveValuePropData])

  // VPC sub-stage: confirm value-statement → broadcast with value statement added, advance to differentiators
  const confirmVpcValueStatement = useCallback(() => {
    if (competitiveRecommendData && competitiveValuePropData) {
      window.dispatchEvent(new CustomEvent('copilot:pillars-competitive-update', {
        detail: {
          recommend: competitiveRecommendData,
          valueProp: {
            targetCustomer: competitiveValuePropData.targetCustomer,
            needs: competitiveValuePropData.needs,
            uniqueValue: competitiveValuePropData.uniqueValue,
            keyDifferentiators: [],
          },
        },
      }))
    }
    setVpcSubStage('differentiators')
    setVpcDiscussionMessages([])
  }, [competitiveRecommendData, competitiveValuePropData])

  // Allocation discussion state
  const [allocationDiscussionMessages, setAllocationDiscussionMessages] = useState<{ role: 'user' | 'ai'; content: string }[]>([])
  const [allocationDiscussionLoading, setAllocationDiscussionLoading] = useState(false)

  // Allocation discussion chat
  const sendAllocationDiscussionMessage = useCallback(async (userMessage: string) => {
    if (!allocationData) return
    setAllocationDiscussionLoading(true)
    setAllocationDiscussionMessages(prev => [...prev, { role: 'user', content: userMessage }])
    try {
      const response = await fetch('/api/strategies/copilot/discuss', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId,
          phase: 'pillars-allocation',
          context: allocationData,
          messages: [...allocationDiscussionMessages, { role: 'user', content: userMessage }],
        }),
      })
      const data = await response.json()
      if (data.success) {
        setAllocationDiscussionMessages(prev => [...prev, { role: 'ai', content: data.data.response }])
      } else {
        setAllocationDiscussionMessages(prev => [...prev, { role: 'ai', content: `I encountered an issue: ${data.error || 'Please try again.'}` }])
      }
    } catch {
      setAllocationDiscussionMessages(prev => [...prev, { role: 'ai', content: "Sorry, I couldn't process your question. Please try again." }])
    } finally {
      setAllocationDiscussionLoading(false)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId, allocationData, allocationDiscussionMessages])

  // VPC sub-stage: discussion chat
  const sendVpcDiscussionMessage = useCallback(async (userMessage: string) => {
    if (!competitiveValuePropData) return

    setVpcDiscussionLoading(true)
    setVpcDiscussionMessages(prev => [...prev, { role: 'user', content: userMessage }])

    try {
      const response = await fetch('/api/strategies/copilot/discuss', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId,
          phase: 'pillars-vpc',
          context: {
            discipline: competitiveRecommendData?.discipline,
            ...competitiveValuePropData,
          },
          messages: [...vpcDiscussionMessages, { role: 'user', content: userMessage }],
        }),
      })

      const data = await response.json()

      if (data.success) {
        setVpcDiscussionMessages(prev => [...prev, { role: 'ai', content: data.data.response }])
      } else {
        setVpcDiscussionMessages(prev => [...prev, { role: 'ai', content: `I encountered an issue: ${data.error || 'Please try again.'}` }])
      }
    } catch {
      setVpcDiscussionMessages(prev => [...prev, { role: 'ai', content: 'Sorry, I couldn\'t process your question. Please try again.' }])
    } finally {
      setVpcDiscussionLoading(false)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId, competitiveRecommendData, competitiveValuePropData, vpcDiscussionMessages])

  // Confirm discipline → broadcast discipline card to page, then trigger value prop generation
  const handleConfirmDiscipline = useCallback(() => {
    setDisciplineConfirmed(true)
    // Stage 0 reveal: discipline card appears on page
    if (competitiveRecommendData) {
      window.dispatchEvent(new CustomEvent('copilot:pillars-competitive-update', {
        detail: { recommend: competitiveRecommendData, valueProp: null },
      }))
    }
    loadCompetitiveValueProp()
  }, [competitiveRecommendData, loadCompetitiveValueProp])

  const loadPillars = useCallback(async () => {
    if (!competitiveRecommendData) return

    if (abortControllerRef.current) abortControllerRef.current.abort()
    const controller = new AbortController()
    abortControllerRef.current = controller

    setViewState('loading')
    setLoadingMessage('Clustering SWOT items into strategic pillars...')
    setLoadingProgress(20)

    try {
      setLoadingProgress(50)
      const result = await callPillarsAPI('generate', { competitiveDiscipline: competitiveRecommendData.discipline }, controller.signal)
      setLoadingProgress(90)
      const pillars = result.pillars || result
      const pillarsArr = Array.isArray(pillars) ? pillars : []
      setPillarsData(pillarsArr)

      // NOTE: Do NOT broadcast to page yet — user reviews in copilot first.
      // Silent save
      savePillarsIteration({ pillars: pillarsArr, currentStep: 'pillars' })

      setLoadingProgress(100)
      setViewState('presenting')
    } catch (err: any) {
      if (err.name === 'AbortError') return
      console.error('[PillarsCopilot] Failed to generate pillars:', err)
      setErrorMessage(err.message || 'Failed to generate pillars')
      setViewState('error')
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId, competitiveRecommendData])

  const loadAllocation = useCallback(async () => {
    if (!pillarsData) return

    if (abortControllerRef.current) abortControllerRef.current.abort()
    const controller = new AbortController()
    abortControllerRef.current = controller

    setViewState('loading')
    setLoadingMessage('Setting 3-year themes for each pillar...')
    setLoadingProgress(20)

    try {
      setLoadingProgress(50)
      const result = await callPillarsAPI('allocate', { pillars: pillarsData }, controller.signal)
      setLoadingProgress(90)
      // New format: { pillarAllocations, yearSummaries }
      const allocationResult: YearAllocationResult = {
        pillarAllocations: result.pillarAllocations || [],
        yearSummaries: result.yearSummaries || { year1: '', year2: '', year3: '' },
      }
      setAllocationData(allocationResult)

      window.dispatchEvent(new CustomEvent('copilot:pillars-allocation-update', { detail: allocationResult }))

      // Silent save — merge themes into pillars data
      if (pillarsData && allocationResult.pillarAllocations.length > 0) {
        const mergedPillars = pillarsData.map(p => {
          const alloc = allocationResult.pillarAllocations.find((a) => a.pillarId === p.id)
          return alloc ? { ...p, yearThemes: alloc.themes } : p
        })
        savePillarsIteration({ pillars: mergedPillars, allocationResult, currentStep: 'allocation' })
      }

      setLoadingProgress(100)
      setViewState('presenting')
    } catch (err: any) {
      if (err.name === 'AbortError') return
      console.error('[PillarsCopilot] Failed to allocate years:', err)
      setErrorMessage(err.message || 'Failed to allocate years')
      setViewState('error')
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId, pillarsData])

  const loadTactics = useCallback(async () => {
    if (!pillarsData) return

    if (abortControllerRef.current) abortControllerRef.current.abort()
    const controller = new AbortController()
    abortControllerRef.current = controller

    setViewState('loading')
    setLoadingMessage('Generating Year 1 tactics and measures per pillar...')
    setLoadingProgress(20)

    try {
      setLoadingProgress(50)
      const result = await callPillarsAPI('tactics', { pillars: pillarsData }, controller.signal)
      setLoadingProgress(90)
      const tactics: PillarTacticsData[] = result.tactics || result.pillarTactics || []
      setTacticsData(tactics)

      // Silent save — merge year1 tactics into pillars data
      // NOTE: Do NOT dispatch copilot:pillars-tactics-update here — only on confirmation
      if (pillarsData && tactics.length > 0) {
        const mergedPillars = pillarsData.map(p => {
          const pt = tactics.find((t) => t.pillarId === p.id)
          return pt ? { ...p, year1Tactics: pt.year1 } : p
        })
        savePillarsIteration({ pillars: mergedPillars, currentStep: 'tactics' })
      }

      setLoadingProgress(100)
      setViewState('presenting')
    } catch (err: any) {
      if (err.name === 'AbortError') return
      console.error('[PillarsCopilot] Failed to generate tactics:', err)
      setErrorMessage(err.message || 'Failed to generate tactics')
      setViewState('error')
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId, pillarsData])

  const loadCoherence = useCallback(async () => {
    if (!pillarsData) return

    if (abortControllerRef.current) abortControllerRef.current.abort()
    const controller = new AbortController()
    abortControllerRef.current = controller

    setViewState('loading')
    setLoadingMessage('Running coherence check...')
    setLoadingProgress(20)

    try {
      setLoadingProgress(50)
      const discipline = competitiveRecommendData?.discipline
      const result = await callPillarsAPI('coherence', { pillars: pillarsData, competitiveDiscipline: discipline }, controller.signal)
      setLoadingProgress(90)
      setCoherenceData(result)

      window.dispatchEvent(new CustomEvent('copilot:pillars-coherence-update', { detail: result }))

      // Silent save
      savePillarsIteration({ coherenceResult: result, currentStep: 'coherence', confirmedAt: new Date().toISOString() })

      setLoadingProgress(100)
      setViewState('presenting')
    } catch (err: any) {
      if (err.name === 'AbortError') return
      console.error('[PillarsCopilot] Failed to check coherence:', err)
      setErrorMessage(err.message || 'Failed to run coherence check')
      setViewState('error')
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId, pillarsData, competitiveRecommendData])

  // ─── Step Navigation ──────────────────────────────────────────────────────

  const loadStepData = useCallback((step: PillarsStep) => {
    switch (step) {
      case 'competitive-simplified': return loadCompetitiveRecommend()
      case 'pillars': return loadPillars()
      case 'allocation': return loadAllocation()
      case 'tactics': return loadTactics()
    }
  }, [loadCompetitiveRecommend, loadPillars, loadAllocation, loadTactics])

  const getNextStep = (current: PillarsStep): PillarsStep | null => {
    const order: PillarsStep[] = ['competitive-simplified', 'pillars', 'allocation', 'tactics']
    const idx = order.indexOf(current)
    return idx < order.length - 1 ? order[idx + 1] : null
  }

  const handleConfirmStep = useCallback(async () => {
    setCompletionState(prev => ({ ...prev, [currentPillarsStep]: true }))
    setViewState('confirmed')
    onStepComplete(currentPillarsStep)

    const nextStep = getNextStep(currentPillarsStep)
    if (nextStep) {
      // Auto-advance after delay, then show 'ready' (intro) for the next step
      setTimeout(() => {
        setViewState('transitioning')
        setTimeout(() => {
          setCurrentPillarsStep(nextStep)
          setViewState('ready')
          onStepChange(nextStep)
        }, 500)
      }, 800)
    } else {
      // All steps complete
      setTimeout(() => {
        onAllComplete()
      }, 1000)
    }
  }, [currentPillarsStep, onStepChange, onStepComplete, onAllComplete])

  // VPC final confirmation: broadcast full VPC to page, then advance step
  const handleConfirmVpcFinal = useCallback(() => {
    if (competitiveRecommendData && competitiveValuePropData) {
      window.dispatchEvent(new CustomEvent('copilot:pillars-competitive-update', {
        detail: { recommend: competitiveRecommendData, valueProp: competitiveValuePropData },
      }))
    }
    handleConfirmStep()
  }, [competitiveRecommendData, competitiveValuePropData, handleConfirmStep])

  // Pillar management in copilot review (structured UI — no chat, just add/remove)
  const handleRemovePillar = useCallback((pillarId: string) => {
    setPillarsData(prev => prev ? prev.filter(p => p.id !== pillarId) : prev)
  }, [])

  const handleAddPillar = useCallback(() => {
    const newPillar: PillarData = {
      id: `pillar_custom_${Date.now()}`,
      name: 'New Pillar',
      scope: '',
      shiftStatement: 'From ... to ...',
      swotEvidence: { strengths: [], weaknesses: [], opportunities: [], threats: [] },
    }
    setPillarsData(prev => prev ? [...prev, newPillar] : [newPillar])
  }, [])

  // Pillar confirmation: broadcast confirmed (possibly edited) pillars to page, then advance step
  const handleConfirmPillars = useCallback(() => {
    if (pillarsData && pillarsData.length > 0) {
      window.dispatchEvent(new CustomEvent('copilot:pillars-generate-update', { detail: { pillars: pillarsData } }))
    }
    handleConfirmStep()
  }, [pillarsData, handleConfirmStep])

  // Allocation confirmation: re-dispatch to ensure mounted tab receives update, then advance step
  const handleConfirmAllocation = useCallback(() => {
    if (allocationData) {
      window.dispatchEvent(new CustomEvent('copilot:pillars-allocation-update', { detail: allocationData }))
    }
    handleConfirmStep()
  }, [allocationData, handleConfirmStep])

  // Tactics confirmation: re-dispatch to ensure mounted tab receives update, then advance step
  const handleConfirmTactics = useCallback(() => {
    if (tacticsData) {
      window.dispatchEvent(new CustomEvent('copilot:pillars-tactics-update', { detail: { tactics: tacticsData } }))
    }
    handleConfirmStep()
  }, [tacticsData, handleConfirmStep])

  const handleRegenerate = useCallback(() => {
    setCompletionState(prev => ({ ...prev, [currentPillarsStep]: false }))
    loadStepData(currentPillarsStep)
  }, [currentPillarsStep, loadStepData])

  const handleRetry = useCallback(() => {
    setErrorMessage(null)
    loadStepData(currentPillarsStep)
  }, [currentPillarsStep, loadStepData])

  const goToStep = useCallback((step: PillarsStep) => {
    setCurrentPillarsStep(step)
    onStepChange(step)
  }, [onStepChange])

  // ─── Presenting Content ───────────────────────────────────────────────────

  const getStepTitle = (): string => {
    const config = PILLARS_STEP_CONFIG.find(s => s.id === currentPillarsStep)
    return config?.label || 'Strategic Pillars'
  }

  const getStepDescription = (): string => {
    switch (currentPillarsStep) {
      case 'competitive-simplified':
        return competitiveRecommendData
          ? `Recommended discipline: ${competitiveRecommendData.discipline}`
          : 'Analyzing your competitive positioning...'
      case 'pillars':
        return pillarsData
          ? `${pillarsData.length} strategic pillars generated`
          : 'Clustering SWOT items into pillars...'
      case 'allocation':
        return allocationData
          ? `3-year themes set for ${allocationData.pillarAllocations.length} pillars`
          : 'Setting 3-year direction...'
      case 'tactics':
        return tacticsData
          ? `Year 1 tactics generated for ${tacticsData.length} pillars`
          : 'Generating Year 1 tactics...'
    }
  }

  // ─── Return ───────────────────────────────────────────────────────────────

  return {
    // State
    viewState,
    loadingMessage,
    loadingProgress,
    errorMessage,
    currentPillarsStep,
    completionState,

    // Data
    competitiveRecommendData,
    competitiveValuePropData,
    pillarsData,
    allocationData,
    tacticsData,
    coherenceData,

    // Discussion (competitive step chat)
    discussionMessages,
    setDiscussionMessages,
    discussionLoading,
    sendDiscussionMessage,
    disciplineConfirmed,
    handleConfirmDiscipline,

    // VPC sub-stage
    vpcSubStage,
    vpcDiscussionMessages,
    vpcDiscussionLoading,
    confirmVpcSegment,
    confirmVpcValueStatement,
    handleConfirmVpcFinal,
    sendVpcDiscussionMessage,

    // Allocation discussion
    allocationDiscussionMessages,
    allocationDiscussionLoading,
    sendAllocationDiscussionMessage,

    // Pillar review (structured UI)
    handleRemovePillar,
    handleAddPillar,
    handleConfirmPillars,
    handleConfirmAllocation,
    handleConfirmTactics,

    // Actions
    loadStepData,
    handleConfirmStep,
    handleRegenerate,
    handleRetry,
    goToStep,

    // UI helpers
    getStepTitle,
    getStepDescription,
    stepConfig: PILLARS_STEP_CONFIG,
  }
}
