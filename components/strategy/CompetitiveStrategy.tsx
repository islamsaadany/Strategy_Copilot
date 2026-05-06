'use client'

import React, { useState, useEffect } from 'react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Alert } from '@/components/ui/Alert'
import {
  externalFactors,
  internalFactors,
  disciplineInfo,
  initializeSelections,
  cycleSelection,
  isFactorTouched,
  countTouched,
  calculateResultFromSelections,
  getZoneExplanation,
  formatDirections,
  getZone,
  getAlignmentMessage,
  type Factor,
  type FactorSelections,
  type SelectionsState,
  type SelectionValue,
  type DisciplineKey,
  type CompetitiveStrategyResult,
} from '@/lib/strategy/competitiveStrategyConfig'

interface CompetitiveStrategyProps {
  projectId: string
}

type MainTab = 'assessment' | 'results' | 'outcome'
type AssessmentSubTab = 'external' | 'internal'

interface ValuePropositionPillar {
  id: string
  name: string
  description: string
  measures: string[]
  reasoning: string
}

interface CompetitiveOutcome {
  recommendedDiscipline: DisciplineKey
  disciplineName: string
  disciplineSubtitle: string
  reasoning: string[]
  valueProposition: ValuePropositionPillar[]
}

export function CompetitiveStrategy({ projectId }: CompetitiveStrategyProps) {
  // Tab state
  const [activeTab, setActiveTab] = useState<MainTab>('assessment')
  const [assessmentSubTab, setAssessmentSubTab] = useState<AssessmentSubTab>('external')

  // Loading states
  const [isLoading, setIsLoading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isGeneratingOutcome, setIsGeneratingOutcome] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Assessment data (point-based selections)
  const [externalSelections, setExternalSelections] = useState<SelectionsState>(
    initializeSelections(externalFactors)
  )
  const [internalSelections, setInternalSelections] = useState<SelectionsState>(
    initializeSelections(internalFactors)
  )
  const [hasCompletedAssessment, setHasCompletedAssessment] = useState(false)
  const [isAIScored, setIsAIScored] = useState(false)

  // Results data
  const [savedResult, setSavedResult] = useState<CompetitiveStrategyResult | null>(null)

  // Outcome data
  const [outcome, setOutcome] = useState<CompetitiveOutcome | null>(null)
  const [editingPillarId, setEditingPillarId] = useState<string | null>(null)

  // Load existing strategy on mount
  useEffect(() => {
    fetchExistingStrategy()
  }, [projectId])

  const fetchExistingStrategy = async () => {
    let needsOutcomeGeneration = false
    try {
      setIsLoading(true)
      const response = await fetch(`/api/strategies/competitive/${projectId}`)
      const data = await response.json()

      if (data.success && data.data?.strategy) {
        const strategy = data.data.strategy
        // Load selections (point-based)
        const hasSelections = strategy.externalSelections && strategy.internalSelections
        if (strategy.externalSelections) {
          setExternalSelections(strategy.externalSelections)
        }
        if (strategy.internalSelections) {
          setInternalSelections(strategy.internalSelections)
        }
        if (strategy.result) {
          const result = strategy.result
          const externalGap = result.externalGap ?? 0
          const internalGap = result.internalGap ?? 0
          const externalDirection = result.externalDirection ?? []
          const internalDirection = result.internalDirection ?? []

          const fullResult: CompetitiveStrategyResult = {
            externalTotals: result.externalTotals ?? { btc: 0, bts: 0, bp: 0, total: 0 },
            internalTotals: result.internalTotals ?? { btc: 0, bts: 0, bp: 0, total: 0 },
            externalDirection,
            internalDirection,
            externalGap,
            internalGap,
            externalZone: getZone(externalGap),
            internalZone: getZone(internalGap),
            isAligned: result.isAligned ?? false,
            alignmentMessage: result.alignmentMessage ?? getAlignmentMessage(
              result.isAligned ?? false,
              externalDirection,
              internalDirection
            ),
          }
          setSavedResult(fullResult)
          setHasCompletedAssessment(true)
          setActiveTab('results')

          // If results exist but no selections, this was AI-scored (guided mode)
          if (!hasSelections) {
            setIsAIScored(true)
          }
        }
        if (strategy.outcome) {
          setOutcome(strategy.outcome as CompetitiveOutcome)
        } else if (strategy.result) {
          // Results exist but no outcome — auto-trigger outcome generation after load
          needsOutcomeGeneration = true
        }
      }
    } catch (err) {
      console.error('Failed to fetch existing strategy:', err)
    } finally {
      setIsLoading(false)
    }

    // Auto-generate outcome if results exist but outcome doesn't
    if (needsOutcomeGeneration) {
      generateOutcome(false)
    }
  }

  const handleSelectionClick = (
    setSelections: React.Dispatch<React.SetStateAction<SelectionsState>>,
    factorId: number,
    discipline: DisciplineKey
  ) => {
    setSelections(prev => {
      const factorSel = { ...prev[factorId] }
      factorSel[discipline] = cycleSelection(factorSel[discipline])
      return { ...prev, [factorId]: factorSel }
    })
  }

  const resetAssessment = () => {
    setExternalSelections(initializeSelections(externalFactors))
    setInternalSelections(initializeSelections(internalFactors))
    setSavedResult(null)
    setOutcome(null)
    setHasCompletedAssessment(false)
    setIsAIScored(false)
    setActiveTab('assessment')
    setAssessmentSubTab('external')
  }

  const saveAndViewResults = async () => {
    try {
      setIsSaving(true)
      setError(null)

      const result = calculateResultFromSelections(externalSelections, internalSelections)

      const response = await fetch(`/api/strategies/competitive/${projectId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          externalSelections,
          internalSelections,
          result,
        }),
      })

      const data = await response.json()

      if (data.success) {
        setSavedResult(result)
        setHasCompletedAssessment(true)
        setActiveTab('results')
      } else {
        setError(data.error || 'Failed to save assessment')
      }
    } catch (err) {
      setError('Failed to connect to server')
    } finally {
      setIsSaving(false)
    }
  }

  const generateOutcome = async (skipCache = false) => {
    if (!savedResult) return

    try {
      setIsGeneratingOutcome(true)
      setError(null)

      // Get recommended discipline from external direction (market demands)
      const directionKey = savedResult.externalDirection[0]?.toLowerCase()
      const recommendedDiscipline: DisciplineKey =
        directionKey === 'btc' ? 'btc' :
        directionKey === 'bts' ? 'bts' :
        directionKey === 'bp' ? 'bp' : 'btc'

      const response = await fetch('/api/strategies/competitive/outcome/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId,
          recommendedDiscipline,
          externalTotals: savedResult.externalTotals,
          internalTotals: savedResult.internalTotals,
          externalDirection: savedResult.externalDirection,
          internalDirection: savedResult.internalDirection,
          skipCache,
        }),
      })

      const data = await response.json()

      if (data.success && data.data?.outcome) {
        setOutcome(data.data.outcome)
        setActiveTab('outcome')
      } else {
        setError(data.error || 'Failed to generate outcome')
      }
    } catch (err) {
      setError('Failed to connect to server')
    } finally {
      setIsGeneratingOutcome(false)
    }
  }

  const saveOutcome = async () => {
    if (!outcome) return

    try {
      setIsSaving(true)
      setError(null)

      const response = await fetch('/api/strategies/competitive/outcome/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId,
          ...outcome,
        }),
      })

      const data = await response.json()

      if (!data.success) {
        setError(data.error || 'Failed to save outcome')
      }
    } catch (err) {
      setError('Failed to connect to server')
    } finally {
      setIsSaving(false)
    }
  }

  const handleDisciplineChange = (newDiscipline: DisciplineKey) => {
    if (!outcome) return
    const info = disciplineInfo[newDiscipline]
    setOutcome({
      ...outcome,
      recommendedDiscipline: newDiscipline,
      disciplineName: info.fullName,
      disciplineSubtitle: info.subtitle,
    })
  }

  const updatePillar = (pillarId: string, updates: Partial<ValuePropositionPillar>) => {
    if (!outcome) return
    setOutcome({
      ...outcome,
      valueProposition: outcome.valueProposition.map(p =>
        p.id === pillarId ? { ...p, ...updates } : p
      ),
    })
  }

  const addPillar = () => {
    if (!outcome) return
    const newPillar: ValuePropositionPillar = {
      id: `pillar-${Date.now()}`,
      name: 'New Value Pillar',
      description: 'Describe how you deliver this value',
      measures: ['Add KPI here'],
      reasoning: 'Explain why this pillar is important',
    }
    setOutcome({
      ...outcome,
      valueProposition: [...outcome.valueProposition, newPillar],
    })
    setEditingPillarId(newPillar.id)
  }

  const removePillar = (pillarId: string) => {
    if (!outcome) return
    setOutcome({
      ...outcome,
      valueProposition: outcome.valueProposition.filter(p => p.id !== pillarId),
    })
  }

  // Calculate progress
  const externalTouched = countTouched(externalSelections)
  const internalTouched = countTouched(internalSelections)
  const allComplete = externalTouched === 10 && internalTouched === 10

  // Tab disabled states
  const resultsDisabled = !hasCompletedAssessment && !savedResult
  const outcomeDisabled = !savedResult

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-0">
      {error && <Alert type="error" message={error} onClose={() => setError(null)} />}

      {/* Sticky Main Tab Navigation */}
      <div className="sticky top-[140px] z-10 bg-slate-50 -mx-8 lg:-mx-12 px-8 lg:px-12 pt-4 pb-0">
        <div className="border-b border-gray-200">
          <nav className="flex gap-4" aria-label="Tabs">
            <button
              onClick={() => setActiveTab('assessment')}
              className={`py-3 px-1 border-b-2 font-medium text-sm transition-all ${
                activeTab === 'assessment'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Assessment
              {isAIScored ? (
                <span className="ml-2 text-xs bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full">
                  AI Scored
                </span>
              ) : (
                <span className="ml-2 text-xs bg-gray-100 px-2 py-0.5 rounded-full">
                  {externalTouched + internalTouched}/20
                </span>
              )}
            </button>
            <button
              onClick={() => !resultsDisabled && setActiveTab('results')}
              disabled={resultsDisabled}
              className={`py-3 px-1 border-b-2 font-medium text-sm transition-all ${
                activeTab === 'results'
                  ? 'border-blue-600 text-blue-600'
                  : resultsDisabled
                  ? 'border-transparent text-gray-300 cursor-not-allowed'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Results
              {savedResult && (
                <span className="ml-2 text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">
                  Done
                </span>
              )}
            </button>
            <button
              onClick={() => !outcomeDisabled && setActiveTab('outcome')}
              disabled={outcomeDisabled}
              className={`py-3 px-1 border-b-2 font-medium text-sm transition-all ${
                activeTab === 'outcome'
                  ? 'border-blue-600 text-blue-600'
                  : outcomeDisabled
                  ? 'border-transparent text-gray-300 cursor-not-allowed'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Competitive Discipline
              {outcome && (
                <span className="ml-2 text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">
                  Done
                </span>
              )}
            </button>
          </nav>
        </div>
      </div>

      {/* Tab Content */}
      <div className="pt-6">
      {activeTab === 'assessment' && (
        <AssessmentTab
          externalSelections={externalSelections}
          internalSelections={internalSelections}
          setExternalSelections={setExternalSelections}
          setInternalSelections={setInternalSelections}
          assessmentSubTab={assessmentSubTab}
          setAssessmentSubTab={setAssessmentSubTab}
          externalTouched={externalTouched}
          internalTouched={internalTouched}
          allComplete={allComplete}
          isSaving={isSaving}
          onSelectionClick={handleSelectionClick}
          onReset={resetAssessment}
          onSaveAndViewResults={saveAndViewResults}
          isAIScored={isAIScored}
          savedResult={savedResult}
          onViewResults={() => setActiveTab('results')}
        />
      )}

      {activeTab === 'results' && savedResult && (
        <ResultsTab
          result={savedResult}
          outcome={outcome}
          isGeneratingOutcome={isGeneratingOutcome}
          onEditAssessment={() => setActiveTab('assessment')}
          onReset={resetAssessment}
          onGenerateOutcome={() => generateOutcome(false)}
          onViewOutcome={() => setActiveTab('outcome')}
        />
      )}

      {activeTab === 'outcome' && (
        <OutcomeTab
          outcome={outcome}
          isGenerating={isGeneratingOutcome}
          isSaving={isSaving}
          editingPillarId={editingPillarId}
          onDisciplineChange={handleDisciplineChange}
          onUpdatePillar={updatePillar}
          onAddPillar={addPillar}
          onRemovePillar={removePillar}
          onSetEditingPillarId={setEditingPillarId}
          onGenerate={() => generateOutcome(true)}
          onSave={saveOutcome}
        />
      )}
      </div>
    </div>
  )
}

// ===========================================
// ASSESSMENT TAB
// ===========================================

interface AssessmentTabProps {
  externalSelections: SelectionsState
  internalSelections: SelectionsState
  setExternalSelections: React.Dispatch<React.SetStateAction<SelectionsState>>
  setInternalSelections: React.Dispatch<React.SetStateAction<SelectionsState>>
  assessmentSubTab: AssessmentSubTab
  setAssessmentSubTab: (tab: AssessmentSubTab) => void
  externalTouched: number
  internalTouched: number
  allComplete: boolean
  isSaving: boolean
  onSelectionClick: (
    setSelections: React.Dispatch<React.SetStateAction<SelectionsState>>,
    factorId: number,
    discipline: DisciplineKey
  ) => void
  onReset: () => void
  onSaveAndViewResults: () => void
  isAIScored?: boolean
  savedResult?: CompetitiveStrategyResult | null
  onViewResults?: () => void
}

function AssessmentTab({
  externalSelections,
  internalSelections,
  setExternalSelections,
  setInternalSelections,
  assessmentSubTab,
  setAssessmentSubTab,
  externalTouched,
  internalTouched,
  allComplete,
  isSaving,
  onSelectionClick,
  onReset,
  onSaveAndViewResults,
  isAIScored,
  savedResult,
  onViewResults,
}: AssessmentTabProps) {
  // When AI-scored, show a summary instead of empty factor cards
  if (isAIScored && savedResult) {
    return (
      <div className="space-y-6">
        {/* AI Scored Banner */}
        <div className="bg-gradient-to-r from-indigo-50 to-blue-50 border border-indigo-200 rounded-xl p-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 bg-indigo-100 rounded-xl flex items-center justify-center flex-shrink-0">
              <svg className="w-6 h-6 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 3.104v5.714a2.25 2.25 0 01-.659 1.591L5 14.5M9.75 3.104c-.251.023-.501.05-.75.082m.75-.082a24.301 24.301 0 014.5 0m0 0v5.714c0 .597.237 1.17.659 1.591L19.8 15.3M14.25 3.104c.251.023.501.05.75.082M19.8 15.3l-1.57.393A9.065 9.065 0 0112 15a9.065 9.065 0 00-6.23.693L5 14.5m14.8.8l1.402 1.402c1.232 1.232.65 3.318-1.067 3.611A48.309 48.309 0 0112 21c-2.773 0-5.491-.235-8.135-.687-1.718-.293-2.3-2.379-1.067-3.61L5 14.5" />
              </svg>
            </div>
            <div className="flex-1">
              <h3 className="text-lg font-semibold text-indigo-900 mb-1">Analyzed by Strategy Copilot</h3>
              <p className="text-sm text-indigo-700 mb-4">
                Your competitive assessment was completed by the AI Copilot. The analysis evaluated your SWOT data and portfolio strategy to determine competitive positioning across all three value disciplines.
              </p>

              {/* AI Results Summary */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                <div className="bg-white/80 rounded-lg p-4 border border-indigo-100">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">External Dynamics (Market)</p>
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-blue-700 font-medium">Best Total Cost</span>
                      <span className="font-bold text-blue-800">{savedResult.externalTotals.btc}%</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-green-700 font-medium">Best Total Solution</span>
                      <span className="font-bold text-green-800">{savedResult.externalTotals.bts}%</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-purple-700 font-medium">Best Product</span>
                      <span className="font-bold text-purple-800">{savedResult.externalTotals.bp}%</span>
                    </div>
                  </div>
                </div>
                <div className="bg-white/80 rounded-lg p-4 border border-indigo-100">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">Internal Dynamics (Organization)</p>
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-blue-700 font-medium">Best Total Cost</span>
                      <span className="font-bold text-blue-800">{savedResult.internalTotals.btc}%</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-green-700 font-medium">Best Total Solution</span>
                      <span className="font-bold text-green-800">{savedResult.internalTotals.bts}%</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-purple-700 font-medium">Best Product</span>
                      <span className="font-bold text-purple-800">{savedResult.internalTotals.bp}%</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Alignment badge */}
              <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold mb-4 ${
                savedResult.isAligned
                  ? 'bg-green-100 text-green-800'
                  : 'bg-amber-100 text-amber-800'
              }`}>
                {savedResult.isAligned ? 'Aligned' : 'Gap Identified'}: {savedResult.alignmentMessage}
              </div>

              <div className="flex gap-3">
                <Button onClick={onViewResults} size="sm">
                  View Full Results
                </Button>
                <Button variant="outline" onClick={onReset} size="sm">
                  Redo Manually
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Value Discipline Assessment</h3>
          <p className="text-sm text-gray-500">
            For each factor, click the circles to indicate how well each description matches reality
          </p>
        </div>
        <Button variant="outline" onClick={onReset} size="sm">
          Reset
        </Button>
      </div>

      {/* Progress indicators */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <ProgressIndicator
          label="External Dynamics"
          completed={externalTouched}
          total={10}
          isActive={assessmentSubTab === 'external'}
        />
        <ProgressIndicator
          label="Internal Dynamics"
          completed={internalTouched}
          total={10}
          isActive={assessmentSubTab === 'internal'}
        />
      </div>

      {/* Sub-tab navigation */}
      <div className="flex gap-2">
        <button
          onClick={() => setAssessmentSubTab('external')}
          className={`px-4 py-2 rounded-lg font-medium text-sm transition-all ${
            assessmentSubTab === 'external'
              ? 'bg-blue-600 text-white shadow-md'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          External Dynamics
          <span className="ml-2 text-xs opacity-80">{externalTouched}/10</span>
        </button>
        <button
          onClick={() => setAssessmentSubTab('internal')}
          className={`px-4 py-2 rounded-lg font-medium text-sm transition-all ${
            assessmentSubTab === 'internal'
              ? 'bg-blue-600 text-white shadow-md'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          Internal Dynamics
          <span className="ml-2 text-xs opacity-80">{internalTouched}/10</span>
        </button>
      </div>

      {/* Instructions */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="font-semibold text-blue-800 mb-2">How to Assess</div>
        <div className="text-sm text-blue-700 mb-3">
          For each factor, read the three descriptions and click the circles to indicate how well each matches the{' '}
          {assessmentSubTab === 'external' ? 'market reality' : 'organizational capability'}.
        </div>
        <div className="flex flex-wrap gap-4 text-sm text-blue-700">
          <div className="flex items-center gap-2">
            <SelectionCircle value={0} color="#6b7280" size="sm" onClick={() => {}} />
            <span>Not Relevant (0 pts)</span>
          </div>
          <div className="flex items-center gap-2">
            <SelectionCircle value={1} color="#6b7280" size="sm" onClick={() => {}} />
            <span>Partial Match (1 pt)</span>
          </div>
          <div className="flex items-center gap-2">
            <SelectionCircle value={2} color="#6b7280" size="sm" onClick={() => {}} />
            <span>Full Match (2 pts)</span>
          </div>
        </div>
      </div>

      {/* Factor cards */}
      <div className="space-y-4">
        {(assessmentSubTab === 'external' ? externalFactors : internalFactors).map((factor, index) => (
          <FactorCard
            key={factor.id}
            factor={factor}
            index={index}
            selections={
              assessmentSubTab === 'external'
                ? externalSelections[factor.id]
                : internalSelections[factor.id]
            }
            onSelectionClick={(discipline) =>
              onSelectionClick(
                assessmentSubTab === 'external' ? setExternalSelections : setInternalSelections,
                factor.id,
                discipline
              )
            }
          />
        ))}
      </div>

      {/* Navigation and submit */}
      <div className="flex justify-between items-center pt-4 border-t">
        <div className="text-sm text-gray-500">
          {allComplete ? (
            <span className="text-green-600 font-medium">All factors completed!</span>
          ) : (
            <span>{20 - externalTouched - internalTouched} factors remaining</span>
          )}
        </div>
        <div className="flex gap-3">
          {assessmentSubTab === 'external' && (
            <Button onClick={() => setAssessmentSubTab('internal')}>
              Continue to Internal Dynamics
            </Button>
          )}
          {assessmentSubTab === 'internal' && (
            <>
              <Button variant="outline" onClick={() => setAssessmentSubTab('external')}>
                Back to External
              </Button>
              <Button
                onClick={onSaveAndViewResults}
                isLoading={isSaving}
                disabled={!allComplete}
              >
                {allComplete ? 'View Results' : `Complete All Factors First`}
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

// ===========================================
// RESULTS TAB
// ===========================================

interface ResultsTabProps {
  result: CompetitiveStrategyResult
  outcome: CompetitiveOutcome | null
  isGeneratingOutcome: boolean
  onEditAssessment: () => void
  onReset: () => void
  onGenerateOutcome: () => void
  onViewOutcome: () => void
}

function ResultsTab({
  result,
  outcome,
  isGeneratingOutcome,
  onEditAssessment,
  onReset,
  onGenerateOutcome,
  onViewOutcome,
}: ResultsTabProps) {
  return (
    <div className="space-y-6">
      {/* Results header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Value Discipline Results</h3>
          <p className="text-sm text-gray-500">
            Strategic alignment analysis between market demands and organizational capabilities
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={onEditAssessment} size="sm">
            Edit Assessment
          </Button>
          <Button variant="outline" onClick={onReset} size="sm">
            Start Over
          </Button>
        </div>
      </div>

      {/* Score comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* External Results */}
        <Card>
          <h4 className="text-lg font-semibold text-gray-900 mb-1">External Dynamics</h4>
          <p className="text-sm text-gray-500 mb-6">What the market demands</p>

          <ResultsBar label="Best Total Cost" percentage={result.externalTotals.btc} color="bg-blue-500" />
          <ResultsBar label="Best Total Solution" percentage={result.externalTotals.bts} color="bg-green-500" />
          <ResultsBar label="Best Product" percentage={result.externalTotals.bp} color="bg-purple-500" />
        </Card>

        {/* Internal Results */}
        <Card>
          <h4 className="text-lg font-semibold text-gray-900 mb-1">Internal Dynamics</h4>
          <p className="text-sm text-gray-500 mb-6">What the organization is built for</p>

          <ResultsBar label="Best Total Cost" percentage={result.internalTotals.btc} color="bg-blue-500" />
          <ResultsBar label="Best Total Solution" percentage={result.internalTotals.bts} color="bg-green-500" />
          <ResultsBar label="Best Product" percentage={result.internalTotals.bp} color="bg-purple-500" />
        </Card>
      </div>

      {/* Gap Analysis */}
      <Card>
        <h4 className="text-lg font-semibold text-gray-900 mb-6">Strategic Gap Analysis</h4>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          {/* External gap */}
          <div className={`p-5 rounded-lg ${result.externalZone.bg} border ${result.externalZone.border}`}>
            <div className="text-xs uppercase tracking-wide text-gray-500 font-semibold mb-2">
              Market Demands
            </div>
            <div className="text-xl font-bold text-gray-900 mb-3">
              {formatDirections(result.externalDirection)}
            </div>
            <div
              className="inline-block px-3 py-1 rounded-full text-sm font-semibold text-white mb-4"
              style={{ backgroundColor: result.externalZone.color }}
            >
              {result.externalZone.label} &bull; {result.externalGap.toFixed(1)}% gap
            </div>
            <div className="text-sm text-gray-600 pt-3 border-t border-gray-200">
              {getZoneExplanation(result.externalGap, 'external')}
            </div>
          </div>

          {/* Internal gap */}
          <div className={`p-5 rounded-lg ${result.internalZone.bg} border ${result.internalZone.border}`}>
            <div className="text-xs uppercase tracking-wide text-gray-500 font-semibold mb-2">
              Organization Built For
            </div>
            <div className="text-xl font-bold text-gray-900 mb-3">
              {formatDirections(result.internalDirection)}
            </div>
            <div
              className="inline-block px-3 py-1 rounded-full text-sm font-semibold text-white mb-4"
              style={{ backgroundColor: result.internalZone.color }}
            >
              {result.internalZone.label} &bull; {result.internalGap.toFixed(1)}% gap
            </div>
            <div className="text-sm text-gray-600 pt-3 border-t border-gray-200">
              {getZoneExplanation(result.internalGap, 'internal')}
            </div>
          </div>
        </div>

        {/* Alignment verdict */}
        <div
          className={`p-5 rounded-lg ${
            result.isAligned ? 'bg-green-50 border border-green-200' : 'bg-amber-50 border border-amber-200'
          }`}
        >
          <div className="flex items-center gap-2 mb-2">
            {result.isAligned ? (
              <svg className="w-5 h-5 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
            ) : (
              <svg className="w-5 h-5 text-amber-600" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
            )}
            <span className={`font-semibold ${result.isAligned ? 'text-green-800' : 'text-amber-800'}`}>
              {result.isAligned ? 'Strategic Alignment' : 'Strategic Gap Identified'}
            </span>
          </div>
          <p className={result.isAligned ? 'text-green-700' : 'text-amber-700'}>
            {result.alignmentMessage}
          </p>
        </div>
      </Card>

      {/* Next Step CTA */}
      <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200">
        <div className="flex items-center justify-between">
          <div>
            <h4 className="text-lg font-semibold text-gray-900 mb-1">Ready for Competitive Discipline?</h4>
            <p className="text-sm text-gray-600">
              Generate your value proposition canvas based on the recommended discipline
            </p>
          </div>
          {outcome ? (
            <Button onClick={onViewOutcome}>View Competitive Discipline</Button>
          ) : (
            <Button onClick={onGenerateOutcome} isLoading={isGeneratingOutcome}>
              Generate Value Proposition
            </Button>
          )}
        </div>
      </Card>

      {/* Legend */}
      <Card>
        <h4 className="text-sm font-semibold text-gray-700 mb-3">Value Disciplines Legend</h4>
        <div className="flex flex-wrap gap-6">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-blue-500" />
            <span className="text-sm text-gray-600">Best Total Cost (Operational Excellence)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-green-500" />
            <span className="text-sm text-gray-600">Best Total Solution (Customer Intimacy)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-purple-500" />
            <span className="text-sm text-gray-600">Best Product (Product Leadership)</span>
          </div>
        </div>
      </Card>
    </div>
  )
}

// ===========================================
// OUTCOME TAB
// ===========================================

interface OutcomeTabProps {
  outcome: CompetitiveOutcome | null
  isGenerating: boolean
  isSaving: boolean
  editingPillarId: string | null
  onDisciplineChange: (discipline: DisciplineKey) => void
  onUpdatePillar: (pillarId: string, updates: Partial<ValuePropositionPillar>) => void
  onAddPillar: () => void
  onRemovePillar: (pillarId: string) => void
  onSetEditingPillarId: (id: string | null) => void
  onGenerate: () => void
  onSave: () => void
}

function OutcomeTab({
  outcome,
  isGenerating,
  isSaving,
  editingPillarId,
  onDisciplineChange,
  onUpdatePillar,
  onAddPillar,
  onRemovePillar,
  onSetEditingPillarId,
  onGenerate,
  onSave,
}: OutcomeTabProps) {
  if (!outcome) {
    return (
      <Card className="text-center py-12">
        <div className="max-w-md mx-auto">
          <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Generate Competitive Discipline</h3>
          <p className="text-gray-600 mb-6">
            Create your value proposition canvas based on the competitive assessment results
          </p>
          <Button onClick={onGenerate} isLoading={isGenerating} size="lg">
            Generate Value Proposition
          </Button>
        </div>
      </Card>
    )
  }

  const getDisciplineColors = (d: DisciplineKey) => {
    if (d === 'btc') return { bg: 'bg-blue-50', border: 'border-blue-300', text: 'text-blue-700', accent: 'bg-blue-600' }
    if (d === 'bts') return { bg: 'bg-green-50', border: 'border-green-300', text: 'text-green-700', accent: 'bg-green-600' }
    return { bg: 'bg-purple-50', border: 'border-purple-300', text: 'text-purple-700', accent: 'bg-purple-600' }
  }

  const colors = getDisciplineColors(outcome.recommendedDiscipline)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Competitive Discipline</h3>
          <p className="text-sm text-gray-500">Your competitive strategy value proposition</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={onGenerate} isLoading={isGenerating} size="sm">
            Regenerate
          </Button>
          <Button onClick={onSave} isLoading={isSaving} size="sm">
            Save Changes
          </Button>
        </div>
      </div>

      {/* Recommended Discipline Card */}
      <Card className={`${colors.bg} border-2 ${colors.border}`}>
        <div className="space-y-4">
          {/* Top section with discipline info and selector */}
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div>
              <div className="text-xs uppercase font-semibold text-gray-500 mb-1">
                Recommended Competitive Discipline
              </div>
              <h2 className={`text-2xl font-bold ${colors.text} mb-1`}>{outcome.disciplineName}</h2>
              <p className={`${colors.text} opacity-80`}>{outcome.disciplineSubtitle}</p>
            </div>

            {/* Discipline selector */}
            <div className="flex gap-2 flex-shrink-0">
              {(['btc', 'bts', 'bp'] as DisciplineKey[]).map(d => {
                const dColors = getDisciplineColors(d)
                return (
                  <button
                    key={d}
                    onClick={() => onDisciplineChange(d)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                      outcome.recommendedDiscipline === d
                        ? `${dColors.accent} text-white`
                        : 'bg-white border border-gray-300 text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    {disciplineInfo[d].name}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Reasoning section - full width */}
          <details className="group">
            <summary className="cursor-pointer text-sm font-medium text-gray-700 hover:text-gray-900 flex items-center gap-1">
              <svg className="w-4 h-4 transition-transform group-open:rotate-90" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
              </svg>
              View Reasoning
            </summary>
            <div className="mt-4 pt-4 border-t border-gray-200/50">
              <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {outcome.reasoning.map((reason, index) => (
                  <li key={index} className="flex items-start gap-2 text-sm text-gray-600">
                    <span className={`mt-1.5 w-1.5 h-1.5 rounded-full ${colors.accent} flex-shrink-0`}></span>
                    <span>{reason}</span>
                  </li>
                ))}
              </ul>
            </div>
          </details>
        </div>
      </Card>

      {/* Value Proposition Canvas */}
      <Card>
        <div className="flex items-center justify-between mb-6">
          <h4 className="text-lg font-semibold text-gray-900">Value Proposition Canvas</h4>
          <Button
            variant="outline"
            onClick={onAddPillar}
            size="sm"
            disabled={outcome.valueProposition.length >= 6}
          >
            + Add Pillar
          </Button>
        </div>

        {/* Canvas Table */}
        <div className="overflow-x-auto -mx-6 px-6">
          <table className="w-full border-collapse table-fixed">
            <colgroup>
              <col className="w-28" />
              {outcome.valueProposition.map(pillar => (
                <col key={pillar.id} style={{ width: `${(100 - 10) / outcome.valueProposition.length}%` }} />
              ))}
            </colgroup>
            <thead>
              <tr>
                <th className="p-3 bg-amber-100 border border-amber-200 text-left font-bold text-gray-800">
                  DISCIPLINE
                </th>
                <th
                  colSpan={outcome.valueProposition.length}
                  className="p-3 bg-gray-700 text-white text-center font-bold"
                >
                  {outcome.disciplineName.toUpperCase()}
                </th>
              </tr>
            </thead>
            <tbody>
              {/* VALUE Row */}
              <tr>
                <td className="p-3 bg-amber-100 border border-amber-200 font-bold text-gray-800">VALUE</td>
                {outcome.valueProposition.map(pillar => (
                  <td
                    key={pillar.id}
                    className="p-3 bg-gray-200 border border-gray-300 text-center relative group"
                  >
                    {editingPillarId === pillar.id ? (
                      <input
                        type="text"
                        value={pillar.name}
                        onChange={e => onUpdatePillar(pillar.id, { name: e.target.value })}
                        onBlur={() => onSetEditingPillarId(null)}
                        onKeyDown={e => e.key === 'Enter' && onSetEditingPillarId(null)}
                        className="w-full text-center font-semibold bg-white border rounded px-2 py-1"
                        autoFocus
                      />
                    ) : (
                      <div
                        onClick={() => onSetEditingPillarId(pillar.id)}
                        className="font-semibold text-gray-800 cursor-pointer hover:bg-gray-300 rounded px-2 py-1 inline-flex items-center gap-1"
                      >
                        {pillar.name}
                        <span className="text-gray-400 hover:text-gray-600" title={pillar.reasoning}>
                          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                          </svg>
                        </span>
                      </div>
                    )}
                    {outcome.valueProposition.length > 3 && (
                      <button
                        onClick={() => onRemovePillar(pillar.id)}
                        className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 text-red-500 hover:text-red-700 transition-opacity p-1"
                        title="Remove pillar"
                      >
                        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                        </svg>
                      </button>
                    )}
                  </td>
                ))}
              </tr>

              {/* HOW Row */}
              <tr>
                <td className="p-3 bg-amber-100 border border-amber-200 font-bold text-gray-800 align-top">HOW</td>
                {outcome.valueProposition.map(pillar => (
                  <td key={pillar.id} className="p-3 bg-gray-100 border border-gray-300 align-top">
                    <textarea
                      value={pillar.description}
                      onChange={e => onUpdatePillar(pillar.id, { description: e.target.value })}
                      className="w-full text-sm text-gray-700 bg-transparent border-0 resize-none focus:bg-white focus:border focus:rounded p-2 min-h-[120px]"
                      rows={5}
                    />
                  </td>
                ))}
              </tr>

              {/* MEASURE Row */}
              <tr>
                <td className="p-3 bg-amber-100 border border-amber-200 font-bold text-gray-800 align-top">MEASURE</td>
                {outcome.valueProposition.map(pillar => (
                  <td key={pillar.id} className="p-3 bg-gray-100 border border-gray-300 align-top">
                    <div className="space-y-2">
                      {pillar.measures.map((measure, idx) => (
                        <div key={idx} className="flex items-start gap-1 group/measure">
                          <span className="text-gray-400 mt-1 text-xs">&bull;</span>
                          <textarea
                            value={measure}
                            onChange={e => {
                              const newMeasures = [...pillar.measures]
                              newMeasures[idx] = e.target.value
                              onUpdatePillar(pillar.id, { measures: newMeasures })
                            }}
                            className="flex-1 text-sm text-gray-700 bg-transparent border-0 resize-none focus:bg-white focus:border focus:rounded px-1 py-0.5 min-h-[40px]"
                            rows={2}
                          />
                          {pillar.measures.length > 1 && (
                            <button
                              onClick={() => {
                                const newMeasures = pillar.measures.filter((_, i) => i !== idx)
                                onUpdatePillar(pillar.id, { measures: newMeasures })
                              }}
                              className="text-gray-400 hover:text-red-500 p-0.5 opacity-0 group-hover/measure:opacity-100 transition-opacity"
                            >
                              <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                              </svg>
                            </button>
                          )}
                        </div>
                      ))}
                      <button
                        onClick={() => onUpdatePillar(pillar.id, { measures: [...pillar.measures, 'New KPI'] })}
                        className="text-xs text-blue-600 hover:text-blue-800 mt-1"
                      >
                        + Add measure
                      </button>
                    </div>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}

// ===========================================
// SHARED COMPONENTS
// ===========================================

function ProgressIndicator({
  label,
  completed,
  total,
  isActive,
}: {
  label: string
  completed: number
  total: number
  isActive: boolean
}) {
  const percentage = (completed / total) * 100
  const isComplete = completed === total

  return (
    <div
      className={`p-4 rounded-lg border transition-all ${
        isActive ? 'border-blue-300 bg-blue-50' : 'border-gray-200 bg-white'
      }`}
    >
      <div className="flex justify-between items-center mb-2">
        <span className="text-sm font-medium text-gray-700">{label}</span>
        <span className={`text-sm font-bold ${isComplete ? 'text-green-600' : isActive ? 'text-blue-600' : 'text-gray-500'}`}>
          {completed}/{total}
        </span>
      </div>
      <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${isComplete ? 'bg-green-500' : 'bg-blue-500'}`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  )
}

/**
 * SelectionCircle — Click-to-cycle circle with 3 visual states:
 * 0 = empty (white, gray border)
 * 2 = fully filled (solid discipline color)
 * 1 = half-filled (left half colored, right half white via CSS gradient)
 */
function SelectionCircle({
  value,
  color,
  size = 'md',
  onClick,
}: {
  value: SelectionValue
  color: string
  size?: 'sm' | 'md'
  onClick: () => void
}) {
  const sizeClass = size === 'sm' ? 'w-5 h-5' : 'w-7 h-7'

  const tooltipText =
    value === 0 ? 'Not Relevant (0 pts) — Click for Full Match' :
    value === 2 ? 'Full Match (2 pts) — Click for Partial' :
    'Partial Match (1 pt) — Click to clear'

  const getStyle = (): React.CSSProperties => {
    if (value === 0) {
      return {
        backgroundColor: 'white',
        borderColor: '#d1d5db',
        borderWidth: '2px',
        borderStyle: 'solid',
      }
    }
    if (value === 2) {
      return {
        backgroundColor: color,
        borderColor: color,
        borderWidth: '2px',
        borderStyle: 'solid',
      }
    }
    // value === 1 — half fill
    return {
      background: `linear-gradient(to right, ${color} 50%, white 50%)`,
      borderColor: color,
      borderWidth: '2px',
      borderStyle: 'solid',
    }
  }

  return (
    <button
      onClick={onClick}
      title={tooltipText}
      className={`${sizeClass} rounded-full cursor-pointer transition-all hover:scale-110 flex-shrink-0`}
      style={getStyle()}
    />
  )
}

function FactorCard({
  factor,
  index,
  selections,
  onSelectionClick,
}: {
  factor: Factor
  index: number
  selections: FactorSelections
  onSelectionClick: (discipline: DisciplineKey) => void
}) {
  const touched = isFactorTouched(selections)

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
          touched ? 'bg-green-500 text-white' : 'bg-gray-200 text-gray-500'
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
                  size="md"
                  onClick={() => onSelectionClick(discipline)}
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

function ResultsBar({ label, percentage, color }: { label: string; percentage: number; color: string }) {
  return (
    <div className="mb-5">
      <div className="flex justify-between items-center mb-2">
        <span className="text-sm font-medium text-gray-700">{label}</span>
        <span className="text-lg font-bold text-gray-900">{percentage.toFixed(1)}%</span>
      </div>
      <div className="h-8 bg-gray-100 rounded-full overflow-hidden">
        <div
          className={`h-full ${color} rounded-full transition-all duration-500 flex items-center justify-end pr-3`}
          style={{ width: `${Math.max(percentage, 3)}%` }}
        >
          {percentage > 15 && <span className="text-xs font-bold text-white">{percentage.toFixed(1)}%</span>}
        </div>
      </div>
    </div>
  )
}
