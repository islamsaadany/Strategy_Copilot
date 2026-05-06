'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Alert } from '@/components/ui/Alert'
import { IEMatrixGrid, IEMatrixLegend } from './IEMatrixGrid'
import {
  calculateIFE,
  calculateEFE,
  getZoneDisplayName,
  getZoneColor,
  defaultScoringCriteria,
} from '@/lib/strategy/corporateStrategyConfig'

interface ScoreItem {
  item: string
  score: number
  rationale: string
}

interface ScoringData {
  strengths: ScoreItem[]
  weaknesses: ScoreItem[]
  opportunities: ScoreItem[]
  threats: ScoreItem[]
}

interface ConfirmedStrategy {
  ifeScore: number
  efeScore: number
  strengthsAvg: number
  weaknessesAvg: number
  opportunitiesAvg: number
  threatsAvg: number
  selectedZone: string
  selectedVariation: string
  tagline: string
  strategicMindset: string
  recommendedActions: string
  focusAreas: string[]
}

interface CorporateStrategyProps {
  projectId: string
}

type TabType = 'scoring' | 'results'

export function CorporateStrategy({ projectId }: CorporateStrategyProps) {
  const [activeTab, setActiveTab] = useState<TabType>('scoring')
  const [isLoading, setIsLoading] = useState(false)
  const [generationProgress, setGenerationProgress] = useState<{ message: string; progress: number } | null>(null)
  const [isConfirming, setIsConfirming] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [hasInitialized, setHasInitialized] = useState(false)

  // Scoring data (from AI, editable by user)
  const [scoringData, setScoringData] = useState<ScoringData | null>(null)

  // Confirmed strategy result
  const [confirmedStrategy, setConfirmedStrategy] = useState<ConfirmedStrategy | null>(null)

  // Regeneration warning modal state
  const [showRegenerateWarning, setShowRegenerateWarning] = useState(false)
  const [pendingSkipCache, setPendingSkipCache] = useState(false)

  // Collapsible sections state
  const [expandedSections, setExpandedSections] = useState<Set<string>>(
    new Set(['strengths', 'weaknesses', 'opportunities', 'threats'])
  )

  // Load existing confirmed strategy on mount
  useEffect(() => {
    fetchExistingStrategy()
  }, [projectId])

  const fetchExistingStrategy = async () => {
    try {
      const response = await fetch(`/api/strategies/corporate/${projectId}`)
      const data = await response.json()

      if (data.success && data.data?.strategy) {
        const strategy = data.data.strategy

        // Set confirmed strategy results
        setConfirmedStrategy({
          ifeScore: strategy.ifeScore,
          efeScore: strategy.efeScore,
          strengthsAvg: strategy.strengthsAvg,
          weaknessesAvg: strategy.weaknessesAvg,
          opportunitiesAvg: strategy.opportunitiesAvg,
          threatsAvg: strategy.threatsAvg,
          selectedZone: strategy.selectedZone,
          selectedVariation: strategy.selectedVariation,
          tagline: strategy.tagline || '',
          strategicMindset: strategy.strategicMindset,
          recommendedActions: strategy.recommendedActions,
          focusAreas: strategy.focusAreas || [],
        })

        // Also load the saved scores into scoringData so Scoring tab shows them
        if (strategy.strengthScores || strategy.weaknessScores || strategy.opportunityScores || strategy.threatScores) {
          setScoringData({
            strengths: (strategy.strengthScores as any[]) || [],
            weaknesses: (strategy.weaknessScores as any[]) || [],
            opportunities: (strategy.opportunityScores as any[]) || [],
            threats: (strategy.threatScores as any[]) || [],
          })
        }

        // If we have confirmed results, start on results tab
        setActiveTab('results')
      }
      setHasInitialized(true)
    } catch (err) {
      console.error('Failed to fetch existing strategy:', err)
      setHasInitialized(true)
    }
  }

  const generateScoring = useCallback(async (skipCache: boolean = false) => {
    try {
      setIsLoading(true)
      setError(null)
      setGenerationProgress({ message: 'Initializing...', progress: 0 })

      const response = await fetch('/api/strategies/corporate/generate-stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId, skipCache }),
      })

      if (!response.body) {
        throw new Error('No response body')
      }

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let buffer = '' // Buffer for incomplete chunks

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        // Append new chunk to buffer
        buffer += decoder.decode(value, { stream: true })

        // Process complete lines (SSE events end with double newline)
        const parts = buffer.split('\n\n')

        // Keep the last part in buffer if it's incomplete (no trailing \n\n)
        buffer = parts.pop() || ''

        for (const part of parts) {
          const lines = part.split('\n').filter(line => line.startsWith('data: '))

          for (const line of lines) {
            try {
              const jsonStr = line.slice(6) // Remove 'data: ' prefix
              const data = JSON.parse(jsonStr)
              console.log('[CorporateStrategy] Received event:', data.type)

              if (data.type === 'progress') {
                setGenerationProgress({ message: data.message, progress: data.progress || 0 })
              } else if (data.type === 'success') {
                console.log('[CorporateStrategy] Setting scoring data, threats count:', data.data?.scoring?.threats?.length)
                if (data.data?.scoring) {
                  setScoringData(data.data.scoring)
                } else {
                  console.error('[CorporateStrategy] No scoring data in success response')
                  setError('Received empty scoring data')
                }
              } else if (data.type === 'error') {
                setError(data.error || 'Failed to generate scoring')
              }
            } catch (parseErr) {
              console.error('[CorporateStrategy] Failed to parse JSON, length:', line.length, parseErr)
            }
          }
        }
      }

      // Process any remaining data in buffer
      if (buffer.trim()) {
        const lines = buffer.split('\n').filter(line => line.startsWith('data: '))
        for (const line of lines) {
          try {
            const data = JSON.parse(line.slice(6))
            if (data.type === 'success' && data.data?.scoring) {
              setScoringData(data.data.scoring)
            }
          } catch (parseErr) {
            console.error('[CorporateStrategy] Failed to parse final buffer:', parseErr)
          }
        }
      }
    } catch (err) {
      setError('Failed to connect to server')
    } finally {
      setIsLoading(false)
      setGenerationProgress(null)
    }
  }, [projectId])

  // Request regeneration - shows warning if results exist
  const requestGenerateScoring = useCallback((skipCache: boolean = false) => {
    if (confirmedStrategy) {
      // Show warning if there are existing results
      setPendingSkipCache(skipCache)
      setShowRegenerateWarning(true)
    } else {
      // No existing results, proceed directly
      generateScoring(skipCache)
    }
  }, [confirmedStrategy, generateScoring])

  // Confirm regeneration after warning
  const confirmRegenerate = useCallback(() => {
    setShowRegenerateWarning(false)
    // Clear existing results - Results tab will be empty until new scores are confirmed
    setConfirmedStrategy(null)
    setScoringData(null)
    // Switch to scoring tab
    setActiveTab('scoring')
    // Start generation
    generateScoring(pendingSkipCache)
  }, [pendingSkipCache, generateScoring])

  const confirmScores = async () => {
    if (!scoringData) return

    try {
      setIsConfirming(true)
      setError(null)

      const response = await fetch('/api/strategies/corporate/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId,
          strengthScores: scoringData.strengths,
          weaknessScores: scoringData.weaknesses,
          opportunityScores: scoringData.opportunities,
          threatScores: scoringData.threats,
        }),
      })

      const data = await response.json()

      if (data.success) {
        setConfirmedStrategy(data.data.result)
        setActiveTab('results')
      } else {
        setError(data.error || 'Failed to confirm scores')
      }
    } catch (err) {
      setError('Failed to connect to server')
    } finally {
      setIsConfirming(false)
    }
  }

  const updateScore = (
    category: keyof ScoringData,
    index: number,
    newScore: number
  ) => {
    if (!scoringData) return

    const newData = { ...scoringData }
    newData[category] = [...newData[category]]
    newData[category][index] = { ...newData[category][index], score: newScore }
    setScoringData(newData)
  }

  const toggleSection = (section: string) => {
    const newExpanded = new Set(expandedSections)
    if (newExpanded.has(section)) {
      newExpanded.delete(section)
    } else {
      newExpanded.add(section)
    }
    setExpandedSections(newExpanded)
  }

  // Calculate live preview scores
  const calculatePreviewScores = () => {
    if (!scoringData) return null

    const avg = (items: ScoreItem[]) =>
      items.length > 0
        ? Math.round((items.reduce((sum, i) => sum + i.score, 0) / items.length) * 100) / 100
        : 2.5

    const strengthsAvg = avg(scoringData.strengths)
    const weaknessesAvg = avg(scoringData.weaknesses)
    const opportunitiesAvg = avg(scoringData.opportunities)
    const threatsAvg = avg(scoringData.threats)

    return {
      strengthsAvg,
      weaknessesAvg,
      opportunitiesAvg,
      threatsAvg,
      ifeScore: calculateIFE(strengthsAvg, weaknessesAvg),
      efeScore: calculateEFE(opportunitiesAvg, threatsAvg),
    }
  }

  const handleEditScores = () => {
    setActiveTab('scoring')
    if (!scoringData) {
      generateScoring(false)
    }
  }

  // Tab navigation
  const tabs: { id: TabType; label: string; disabled: boolean }[] = [
    { id: 'scoring', label: 'Scoring', disabled: false },
    { id: 'results', label: 'Results', disabled: !confirmedStrategy },
  ]

  if (!hasInitialized) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-0">
      {error && <Alert type="error" message={error} onClose={() => setError(null)} />}

      {/* Regeneration Warning Modal */}
      {showRegenerateWarning && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center">
                <svg className="w-5 h-5 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-gray-900">Regenerate Scoring?</h3>
            </div>
            <div className="text-sm text-gray-600 space-y-2 mb-6">
              <p>Regenerating scores will:</p>
              <ul className="list-disc list-inside space-y-1 text-gray-500">
                <li>Clear the current Portfolio Strategy results</li>
                <li>Remove the existing strategic recommendation</li>
                <li>Require you to confirm new scores before seeing updated results</li>
              </ul>
              <p className="text-amber-600 font-medium mt-3">
                The Results tab will be empty until you confirm the new scores.
              </p>
            </div>
            <div className="flex gap-3 justify-end">
              <Button
                variant="outline"
                onClick={() => setShowRegenerateWarning(false)}
              >
                Cancel
              </Button>
              <Button
                onClick={confirmRegenerate}
                className="bg-amber-600 hover:bg-amber-700"
              >
                Yes, Regenerate
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Sticky Tab Navigation */}
      <div className="sticky top-[140px] z-10 bg-slate-50 -mx-8 lg:-mx-12 px-8 lg:px-12 pt-4 pb-0">
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex space-x-8">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => !tab.disabled && setActiveTab(tab.id)}
                disabled={tab.disabled}
                className={`py-3 px-1 border-b-2 font-medium text-sm whitespace-nowrap transition-colors ${
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-600'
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
      </div>

      {/* Tab Content */}
      <div className="pt-6">
      {activeTab === 'scoring' && (
        <ScoringTab
          scoringData={scoringData}
          isLoading={isLoading}
          generationProgress={generationProgress}
          isConfirming={isConfirming}
          expandedSections={expandedSections}
          onGenerateScoring={requestGenerateScoring}
          onConfirmScores={confirmScores}
          onUpdateScore={updateScore}
          onToggleSection={toggleSection}
          calculatePreviewScores={calculatePreviewScores}
        />
      )}

      {activeTab === 'results' && confirmedStrategy && (
        <ResultsTab
          confirmedStrategy={confirmedStrategy}
          isLoading={isLoading}
          onEditScores={handleEditScores}
          onRegenerate={() => requestGenerateScoring(true)}
        />
      )}
      </div>
    </div>
  )
}

// Scoring Tab Component
function ScoringTab({
  scoringData,
  isLoading,
  generationProgress,
  isConfirming,
  expandedSections,
  onGenerateScoring,
  onConfirmScores,
  onUpdateScore,
  onToggleSection,
  calculatePreviewScores,
}: {
  scoringData: ScoringData | null
  isLoading: boolean
  generationProgress: { message: string; progress: number } | null
  isConfirming: boolean
  expandedSections: Set<string>
  onGenerateScoring: (skipCache: boolean) => void
  onConfirmScores: () => void
  onUpdateScore: (category: keyof ScoringData, index: number, score: number) => void
  onToggleSection: (section: string) => void
  calculatePreviewScores: () => {
    strengthsAvg: number
    weaknessesAvg: number
    opportunitiesAvg: number
    threatsAvg: number
    ifeScore: number
    efeScore: number
  } | null
}) {
  // Initial state - no scoring data yet
  if (!scoringData) {
    return (
      <Card className="text-center py-12 relative">
        {/* Generation Progress Overlay */}
        {isLoading && generationProgress && (
          <div className="absolute inset-0 bg-white/95 backdrop-blur-sm z-20 rounded-2xl flex items-center justify-center">
            <div className="text-center max-w-md px-8">
              <div className="w-20 h-20 bg-gradient-to-br from-purple-100 to-purple-200 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg">
                <svg className="animate-spin h-10 w-10 text-purple-600" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
              </div>
              <h4 className="text-lg font-bold text-slate-900 mb-2">Generating SWOT Scores</h4>
              <p className="text-sm text-purple-600 font-medium mb-4 min-h-[20px]">
                {generationProgress.message}
              </p>
              <div className="w-full bg-slate-200 rounded-full h-2 mb-3 overflow-hidden">
                <div
                  className="bg-gradient-to-r from-purple-500 to-purple-600 h-2 rounded-full transition-all duration-500 ease-out"
                  style={{ width: `${generationProgress.progress}%` }}
                />
              </div>
              <p className="text-xs text-slate-400 font-medium">
                {generationProgress.progress}% complete
              </p>
            </div>
          </div>
        )}

        <div className="max-w-md mx-auto">
          <svg
            className="w-16 h-16 text-gray-300 mx-auto mb-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
            />
          </svg>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            Portfolio Strategy (IE Matrix)
          </h3>
          <p className="text-gray-600 mb-6">
            Generate AI-suggested scores for your SWOT items to determine your strategic position
            on the Internal-External Matrix.
          </p>
          <Button onClick={() => onGenerateScoring(false)} isLoading={isLoading} size="lg">
            Generate Scoring
          </Button>
        </div>
      </Card>
    )
  }

  const preview = calculatePreviewScores()

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Scoring Sections - Now on the left */}
      <div className="lg:col-span-2 space-y-4 order-2 lg:order-1">
        <ScoringSection
          title="Strengths"
          items={scoringData.strengths}
          colorClass="green"
          category="strengths"
          isExpanded={expandedSections.has('strengths')}
          onToggle={() => onToggleSection('strengths')}
          onScoreChange={(index, score) => onUpdateScore('strengths', index, score)}
        />
        <ScoringSection
          title="Weaknesses"
          items={scoringData.weaknesses}
          colorClass="red"
          category="weaknesses"
          isExpanded={expandedSections.has('weaknesses')}
          onToggle={() => onToggleSection('weaknesses')}
          onScoreChange={(index, score) => onUpdateScore('weaknesses', index, score)}
        />
        <ScoringSection
          title="Opportunities"
          items={scoringData.opportunities}
          colorClass="blue"
          category="opportunities"
          isExpanded={expandedSections.has('opportunities')}
          onToggle={() => onToggleSection('opportunities')}
          onScoreChange={(index, score) => onUpdateScore('opportunities', index, score)}
        />
        <ScoringSection
          title="Threats"
          items={scoringData.threats}
          colorClass="orange"
          category="threats"
          isExpanded={expandedSections.has('threats')}
          onToggle={() => onToggleSection('threats')}
          onScoreChange={(index, score) => onUpdateScore('threats', index, score)}
        />
      </div>

      {/* Live Preview - Now on the right, more compact */}
      <div className="lg:col-span-1 order-1 lg:order-2">
        <Card className="sticky top-[200px] p-4">
          <h3 className="text-sm font-semibold text-gray-900 mb-3">Live Preview</h3>

          {/* Compact scores and matrix side by side */}
          <div className="flex gap-3 mb-3">
            {/* Matrix */}
            <div className="flex-shrink-0">
              <IEMatrixGrid
                ifeScore={preview?.ifeScore}
                efeScore={preview?.efeScore}
                size="xs"
                showLabels={false}
              />
            </div>

            {/* Scores */}
            <div className="flex-1 min-w-0">
              <div className="grid grid-cols-2 gap-2 mb-2">
                <div className="text-center p-2 bg-blue-50 rounded">
                  <div className="text-[10px] text-blue-600 uppercase font-medium">IFE</div>
                  <div className="text-lg font-bold text-blue-700">{preview?.ifeScore.toFixed(2)}</div>
                </div>
                <div className="text-center p-2 bg-purple-50 rounded">
                  <div className="text-[10px] text-purple-600 uppercase font-medium">EFE</div>
                  <div className="text-lg font-bold text-purple-700">{preview?.efeScore.toFixed(2)}</div>
                </div>
              </div>
              <div className="text-[10px] text-gray-500 grid grid-cols-2 gap-x-2">
                <span>S: {preview?.strengthsAvg.toFixed(2)}</span>
                <span>O: {preview?.opportunitiesAvg.toFixed(2)}</span>
                <span>W: {preview?.weaknessesAvg.toFixed(2)}</span>
                <span>T: {preview?.threatsAvg.toFixed(2)}</span>
              </div>
            </div>
          </div>

          {/* Compact Legend */}
          <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-gray-500 mb-3 pb-3 border-b">
            <span className="flex items-center gap-1"><span className="w-2 h-2 bg-green-200 rounded-sm"></span>Grow</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 bg-yellow-200 rounded-sm"></span>Hold</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 bg-red-100 rounded-sm"></span>Harvest</span>
          </div>

          {/* Action Buttons */}
          <div className="space-y-2">
            <Button onClick={onConfirmScores} isLoading={isConfirming} className="w-full" size="sm">
              Confirm Scores
            </Button>
            <Button
              variant="outline"
              onClick={() => onGenerateScoring(true)}
              isLoading={isLoading}
              className="w-full"
              size="sm"
            >
              Regenerate
            </Button>
          </div>
        </Card>
      </div>
    </div>
  )
}

// Results Tab Component
function ResultsTab({
  confirmedStrategy,
  isLoading,
  onEditScores,
  onRegenerate,
}: {
  confirmedStrategy: ConfirmedStrategy
  isLoading: boolean
  onEditScores: () => void
  onRegenerate: () => void
}) {
  const zoneColors = getZoneColor(confirmedStrategy.selectedZone)

  return (
    <div className="space-y-6">
      {/* Result Header */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Scores & Matrix */}
        <Card>
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Internal-External (IE) Matrix
          </h3>

          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="text-center p-4 bg-blue-50 rounded-lg border border-blue-200">
              <div className="text-xs text-blue-600 uppercase font-medium mb-1">
                IFE Rating (Internal)
              </div>
              <div className="text-3xl font-bold text-blue-700">
                {confirmedStrategy.ifeScore.toFixed(1)}
              </div>
              <div className="text-xs text-gray-500 mt-1">
                S: {confirmedStrategy.strengthsAvg.toFixed(2)} | W:{' '}
                {confirmedStrategy.weaknessesAvg.toFixed(2)}
              </div>
            </div>
            <div className="text-center p-4 bg-purple-50 rounded-lg border border-purple-200">
              <div className="text-xs text-purple-600 uppercase font-medium mb-1">
                EFE Rating (External)
              </div>
              <div className="text-3xl font-bold text-purple-700">
                {confirmedStrategy.efeScore.toFixed(1)}
              </div>
              <div className="text-xs text-gray-500 mt-1">
                O: {confirmedStrategy.opportunitiesAvg.toFixed(2)} | T:{' '}
                {confirmedStrategy.threatsAvg.toFixed(2)}
              </div>
            </div>
          </div>

          <div className="flex justify-center mb-4">
            <IEMatrixGrid
              ifeScore={confirmedStrategy.ifeScore}
              efeScore={confirmedStrategy.efeScore}
              selectedZone={confirmedStrategy.selectedZone}
              size="md"
            />
          </div>

          <div className="flex justify-center">
            <IEMatrixLegend />
          </div>
        </Card>

        {/* Strategic Recommendation */}
        <Card className={`${zoneColors.bg} border-2 ${zoneColors.border}`}>
          <div className="text-xs uppercase font-medium text-gray-500 mb-1">
            Recommended Strategic Action
          </div>
          <h3 className={`text-2xl font-bold ${zoneColors.text} mb-1`}>
            {confirmedStrategy.selectedVariation}
          </h3>
          {confirmedStrategy.tagline && (
            <p className={`text-sm ${zoneColors.text} opacity-80 mb-3`}>
              {confirmedStrategy.tagline}
            </p>
          )}
          <div
            className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${zoneColors.bg} ${zoneColors.text} border ${zoneColors.border} mb-4`}
          >
            {getZoneDisplayName(confirmedStrategy.selectedZone)}
          </div>

          <div className="space-y-4">
            <div>
              <h4 className="text-sm font-semibold text-gray-700 mb-2">Strategic Mindset</h4>
              <p className="text-sm text-gray-600">{confirmedStrategy.strategicMindset}</p>
            </div>

            {confirmedStrategy.focusAreas && confirmedStrategy.focusAreas.length > 0 && (
              <div>
                <h4 className="text-sm font-semibold text-gray-700 mb-2">Key Focus Areas</h4>
                <ul className="space-y-2">
                  {confirmedStrategy.focusAreas.map((area, index) => (
                    <li key={index} className="flex items-start gap-2 text-sm text-gray-600">
                      <span className={`mt-1.5 w-1.5 h-1.5 rounded-full ${zoneColors.border.replace('border-', 'bg-')} flex-shrink-0`}></span>
                      <span>{area}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* Actions */}
      <div className="flex justify-end gap-3">
        <Button variant="outline" onClick={onEditScores}>
          Edit Scores
        </Button>
        <Button variant="outline" onClick={onRegenerate} isLoading={isLoading}>
          Regenerate
        </Button>
      </div>
    </div>
  )
}

// Scoring Section Component
function ScoringSection({
  title,
  items,
  colorClass,
  category,
  isExpanded,
  onToggle,
  onScoreChange,
}: {
  title: string
  items: ScoreItem[]
  colorClass: string
  category: 'strengths' | 'weaknesses' | 'opportunities' | 'threats'
  isExpanded: boolean
  onToggle: () => void
  onScoreChange: (index: number, score: number) => void
}) {
  const [activeRationale, setActiveRationale] = useState<number | null>(null)

  const colorStyles: Record<string, { header: string; badge: string }> = {
    green: { header: 'bg-green-50 text-green-800', badge: 'bg-green-100 text-green-700' },
    red: { header: 'bg-red-50 text-red-800', badge: 'bg-red-100 text-red-700' },
    blue: { header: 'bg-blue-50 text-blue-800', badge: 'bg-blue-100 text-blue-700' },
    orange: { header: 'bg-orange-50 text-orange-800', badge: 'bg-orange-100 text-orange-700' },
  }

  const styles = colorStyles[colorClass] || colorStyles.green
  const avg =
    items.length > 0
      ? (items.reduce((sum, i) => sum + i.score, 0) / items.length).toFixed(2)
      : '0.00'

  // Get scoring criteria for this category
  const scoringLevels = defaultScoringCriteria[category]

  // Split item text into title and description
  const parseItemText = (text: string) => {
    // Try to split at first period, colon, or dash followed by space
    const separators = ['. ', ': ', ' - ', ' – ']
    for (const sep of separators) {
      const idx = text.indexOf(sep)
      if (idx > 10 && idx < 100) { // Title should be reasonable length
        return {
          title: text.slice(0, idx + (sep === '. ' ? 0 : 0)).trim(),
          description: text.slice(idx + sep.length).trim()
        }
      }
    }
    // If no clear separator, use first ~60 chars as title if long enough
    if (text.length > 80) {
      const breakPoint = text.lastIndexOf(' ', 60)
      if (breakPoint > 30) {
        return {
          title: text.slice(0, breakPoint).trim(),
          description: text.slice(breakPoint).trim()
        }
      }
    }
    return { title: text, description: '' }
  }

  // Get score level info for tooltip
  const getScoreLevelInfo = (score: number) => {
    const level = scoringLevels.find(l => l.score === score)
    return level || { label: `Score ${score}`, description: '', guidance: '' }
  }

  return (
    <div className="border rounded-lg overflow-hidden">
      <button
        onClick={onToggle}
        className={`w-full flex items-center justify-between p-4 ${styles.header} hover:opacity-90 transition-opacity`}
      >
        <div className="flex items-center gap-3">
          <span className="font-semibold">{title}</span>
          <span className={`px-2 py-0.5 rounded text-xs font-medium ${styles.badge}`}>
            {items.length} items
          </span>
          <span className="text-sm">Avg: {avg}</span>
        </div>
        <svg
          className={`w-5 h-5 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isExpanded && (
        <div className="divide-y">
          {items.map((item, index) => {
            const { title: itemTitle, description: itemDescription } = parseItemText(item.item)
            const isRationaleVisible = activeRationale === index

            return (
              <div key={index} className="p-4 bg-white">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    {/* Title + Info Icon */}
                    <div className="flex items-start gap-2">
                      <h4 className="font-semibold text-gray-900 flex-1">{itemTitle}</h4>
                      {/* Info icon for AI rationale */}
                      <button
                        onClick={() => setActiveRationale(isRationaleVisible ? null : index)}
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
                    </div>
                    {/* Description (if present) */}
                    {itemDescription && (
                      <p className="text-sm text-gray-600 mt-1">{itemDescription}</p>
                    )}
                    {/* AI Rationale (collapsible) */}
                    {isRationaleVisible && item.rationale && (
                      <div className="mt-2 p-2 bg-blue-50 rounded-lg border border-blue-100">
                        <p className="text-xs font-medium text-blue-700 mb-1">AI Reasoning:</p>
                        <p className="text-sm text-blue-600">{item.rationale}</p>
                      </div>
                    )}
                  </div>
                  {/* Score Buttons with Hover Tooltips */}
                  <div className="flex items-center gap-1 flex-shrink-0">
                    {[1, 2, 3, 4].map((score) => {
                      const levelInfo = getScoreLevelInfo(score)
                      return (
                        <div key={score} className="relative group">
                          <button
                            onClick={() => onScoreChange(index, score)}
                            className={`w-8 h-8 rounded-lg font-semibold text-sm transition-all ${
                              item.score === score
                                ? 'bg-blue-600 text-white shadow-md scale-110'
                                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                            }`}
                          >
                            {score}
                          </button>
                          {/* Tooltip on hover */}
                          <div className="absolute bottom-full right-0 mb-2 w-56 p-2 bg-gray-900 text-white text-xs rounded-lg shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-20 pointer-events-none">
                            <p className="font-semibold mb-1">{levelInfo.label}</p>
                            <p className="text-gray-300">{levelInfo.description}</p>
                            <div className="absolute bottom-0 right-4 transform translate-y-1/2 rotate-45 w-2 h-2 bg-gray-900"></div>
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
}
