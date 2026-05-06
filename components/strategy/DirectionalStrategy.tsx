'use client'

import React, { useState, useEffect, useRef, useCallback } from 'react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Alert } from '@/components/ui/Alert'
import {
  phaseConfig,
  strategyCategories,
  scoringFactors,
  calculateFinalScore,
  sortDirectionsByScore,
  getCategoryInfo,
  generateDirectionId,
  type Direction,
  type DirectionCase,
  type DirectionScore,
  type DirectionMapping,
  type DirectionalPhase,
  type StrategyCategory,
  type EvidenceSource,
} from '@/lib/strategy/directionalStrategyConfig'
import { exportDirectionCasesToExcel } from '@/lib/exports/directionCaseExports'

interface DirectionalStrategyProps {
  projectId: string
}

interface PhaseData {
  directions: Direction[]
  cases: DirectionCase[]
  scores: DirectionScore[]
  mappings: DirectionMapping[]
  selectedForMapping: string[]
}

export function DirectionalStrategy({ projectId }: DirectionalStrategyProps) {
  const [currentPhase, setCurrentPhase] = useState<DirectionalPhase>('identification')
  const [completedPhases, setCompletedPhases] = useState<DirectionalPhase[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [isGenerating, setIsGenerating] = useState(false)
  const [generationProgress, setGenerationProgress] = useState<{ message: string; progress: number } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [prerequisitesMet, setPrerequisitesMet] = useState(false)
  const [missingPrerequisites, setMissingPrerequisites] = useState<{ corporate: boolean; competitive: boolean }>({
    corporate: false,
    competitive: false,
  })
  const [projectName, setProjectName] = useState<string>('')

  // Phase data
  const [directions, setDirections] = useState<Direction[]>([])
  const [cases, setCases] = useState<DirectionCase[]>([])
  const [scores, setScores] = useState<DirectionScore[]>([])
  const [mappings, setMappings] = useState<DirectionMapping[]>([])
  const [selectedForMapping, setSelectedForMapping] = useState<string[]>([])

  // Track if initial data has been loaded (to avoid auto-saving on initial load)
  const initialLoadComplete = useRef(false)
  const autoSaveTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  // Load existing data on mount
  useEffect(() => {
    fetchExistingStrategy()
  }, [projectId])

  // Auto-save directions when they change (debounced)
  useEffect(() => {
    // Skip auto-save during initial load or when generating
    if (!initialLoadComplete.current || isGenerating || directions.length === 0) {
      return
    }

    // Clear existing timeout
    if (autoSaveTimeoutRef.current) {
      clearTimeout(autoSaveTimeoutRef.current)
    }

    // Debounce auto-save by 1 second
    autoSaveTimeoutRef.current = setTimeout(async () => {
      try {
        await fetch(`/api/strategies/directional/${projectId}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            phase: 'identification',
            data: { directions },
            draft: true,
          }),
        })
      } catch (err) {
        console.error('Auto-save directions failed:', err)
      }
    }, 1000)

    return () => {
      if (autoSaveTimeoutRef.current) {
        clearTimeout(autoSaveTimeoutRef.current)
      }
    }
  }, [directions, projectId, isGenerating])

  const fetchExistingStrategy = async () => {
    try {
      setIsLoading(true)
      const response = await fetch(`/api/strategies/directional/${projectId}`)
      const data = await response.json()

      if (data.success) {
        setPrerequisitesMet(data.data.prerequisitesMet)
        setMissingPrerequisites(data.data.missingPrerequisites || { corporate: false, competitive: false })
        setProjectName(data.data.projectName || '')

        if (data.data.strategy) {
          const strategy = data.data.strategy
          setCurrentPhase(strategy.currentPhase || 'identification')
          setCompletedPhases(strategy.completedPhases || [])
          setDirections(strategy.directions || [])
          setCases(strategy.cases || [])
          setScores(strategy.scores || [])
          setMappings(strategy.mappings || [])
          setSelectedForMapping(strategy.selectedForMapping || [])
        }
      }
    } catch (err) {
      console.error('Failed to fetch existing strategy:', err)
      setError('Failed to load directional strategy')
    } finally {
      setIsLoading(false)
      // Mark initial load as complete to enable auto-save
      initialLoadComplete.current = true
    }
  }

  const savePhase = async (phase: DirectionalPhase, phaseData: Partial<PhaseData>) => {
    try {
      setIsSaving(true)
      setError(null)

      const response = await fetch(`/api/strategies/directional/${projectId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phase, data: phaseData }),
      })

      const data = await response.json()

      if (data.success) {
        setCompletedPhases(data.data.strategy.completedPhases || [])
        return true
      } else {
        setError(data.error || 'Failed to save phase')
        return false
      }
    } catch (err) {
      setError('Failed to connect to server')
      return false
    } finally {
      setIsSaving(false)
    }
  }

  const generateDirections = async () => {
    try {
      setIsGenerating(true)
      setError(null)
      setGenerationProgress({ message: 'Initializing...', progress: 0 })

      const response = await fetch('/api/strategies/directional/generate-stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId, action: 'identify' }),
      })

      if (!response.body) {
        throw new Error('No response body')
      }

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let generatedDirections: Direction[] | null = null

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        const chunk = decoder.decode(value)
        const lines = chunk.split('\n').filter(line => line.startsWith('data: '))

        for (const line of lines) {
          try {
            const data = JSON.parse(line.slice(6))

            if (data.type === 'progress') {
              setGenerationProgress({ message: data.message, progress: data.progress || 0 })
            } else if (data.type === 'success') {
              generatedDirections = data.data.directions
              if (generatedDirections) {
                setDirections(generatedDirections)
              }
            } else if (data.type === 'error') {
              setError(data.error || 'Failed to generate directions')
            }
          } catch (parseErr) {
            // Skip malformed JSON
          }
        }
      }

      // Auto-save as draft so directions persist across navigation
      if (generatedDirections) {
        try {
          await fetch(`/api/strategies/directional/${projectId}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              phase: 'identification',
              data: { directions: generatedDirections },
              draft: true,
            }),
          })
        } catch (saveErr) {
          console.error('Failed to auto-save directions:', saveErr)
        }
      }
    } catch (err) {
      console.error('Generate directions error:', err)
      setError(`Failed to connect to server: ${err instanceof Error ? err.message : 'Unknown error'}`)
    } finally {
      setIsGenerating(false)
      setGenerationProgress(null)
    }
  }

  const generateCase = async (direction: Direction) => {
    try {
      setIsGenerating(true)
      setError(null)

      const response = await fetch('/api/strategies/directional/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId, action: 'case', direction }),
      })

      if (!response.ok) {
        const errorText = await response.text()
        setError(`Server error (${response.status}): ${errorText.slice(0, 200)}`)
        return null
      }

      const data = await response.json()

      if (data.success) {
        const newCase = data.data.case
        setCases(prev => {
          const existing = prev.findIndex(c => c.directionId === direction.id)
          if (existing >= 0) {
            const updated = [...prev]
            updated[existing] = newCase
            return updated
          }
          return [...prev, newCase]
        })
        return newCase
      } else {
        setError(data.error || 'Failed to generate case')
        return null
      }
    } catch (err) {
      console.error('Generate case error:', err)
      setError(`Failed to connect to server: ${err instanceof Error ? err.message : 'Unknown error'}`)
      return null
    } finally {
      setIsGenerating(false)
    }
  }

  const generateAllCases = async (directionsToGenerate: Direction[]) => {
    try {
      setIsGenerating(true)
      setError(null)
      setGenerationProgress({ message: 'Initializing...', progress: 0 })

      const response = await fetch('/api/strategies/directional/generate-stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId, action: 'cases', directions: directionsToGenerate }),
      })

      if (!response.body) {
        throw new Error('No response body')
      }

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let newCases: DirectionCase[] | null = null

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        const chunk = decoder.decode(value)
        const lines = chunk.split('\n').filter(line => line.startsWith('data: '))

        for (const line of lines) {
          try {
            const data = JSON.parse(line.slice(6))

            if (data.type === 'progress') {
              setGenerationProgress({ message: data.message, progress: data.progress || 0 })
            } else if (data.type === 'success') {
              newCases = data.data.cases
              setCases(prev => {
                const casesMap = new Map(prev.map(c => [c.directionId, c]))
                newCases!.forEach((newCase: DirectionCase) => {
                  casesMap.set(newCase.directionId, newCase)
                })
                return Array.from(casesMap.values())
              })
            } else if (data.type === 'error') {
              setError(data.error || 'Failed to generate cases')
            }
          } catch (parseErr) {
            // Skip malformed JSON
          }
        }
      }

      return newCases
    } catch (err) {
      console.error('Generate all cases error:', err)
      setError(`Failed to connect to server: ${err instanceof Error ? err.message : 'Unknown error'}`)
      return null
    } finally {
      setIsGenerating(false)
      setGenerationProgress(null)
    }
  }

  const generateTactics = async (direction: Direction, directionCase: DirectionCase, year: 1 | 2 | 3) => {
    try {
      setIsGenerating(true)
      setError(null)

      const response = await fetch('/api/strategies/directional/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId, action: 'tactics', direction, directionCase, year }),
      })

      if (!response.ok) {
        const errorText = await response.text()
        setError(`Server error (${response.status}): ${errorText.slice(0, 200)}`)
        return null
      }

      const data = await response.json()

      if (data.success) {
        return data.data.tactics
      } else {
        setError(data.error || 'Failed to generate tactics')
        return null
      }
    } catch (err) {
      console.error('Generate tactics error:', err)
      setError(`Failed to connect to server: ${err instanceof Error ? err.message : 'Unknown error'}`)
      return null
    } finally {
      setIsGenerating(false)
    }
  }

  // Prerequisites not met
  if (!isLoading && !prerequisitesMet) {
    return (
      <div className="space-y-6">
        <Alert
          type="warning"
          message="Prerequisites Required"
        />
        <Card className="text-center py-12">
          <div className="max-w-lg mx-auto">
            <svg className="w-16 h-16 text-amber-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Complete Previous Strategies First
            </h3>
            <p className="text-gray-600 mb-4">
              Directional Strategy requires completed Portfolio and Competitive strategies as input.
            </p>
            <div className="space-y-2 text-left max-w-xs mx-auto">
              <div className={`flex items-center gap-2 ${missingPrerequisites.corporate ? 'text-red-600' : 'text-green-600'}`}>
                {missingPrerequisites.corporate ? (
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                  </svg>
                ) : (
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                )}
                <span>Portfolio Strategy (GE Matrix)</span>
              </div>
              <div className={`flex items-center gap-2 ${missingPrerequisites.competitive ? 'text-red-600' : 'text-green-600'}`}>
                {missingPrerequisites.competitive ? (
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                  </svg>
                ) : (
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                )}
                <span>Competitive Strategy (Value Discipline)</span>
              </div>
            </div>
          </div>
        </Card>
      </div>
    )
  }

  // Loading state
  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  // Get accepted directions for subsequent phases
  const acceptedDirections = directions.filter(d => d.status === 'accepted')

  return (
    <div className="space-y-0">
      {error && <Alert type="error" message={error} onClose={() => setError(null)} />}

      {/* Sticky Phase Navigation */}
      <div className="sticky top-[140px] z-10 bg-slate-50 -mx-8 lg:-mx-12 px-8 lg:px-12 pt-4 pb-4">
        <PhaseNavigation
          currentPhase={currentPhase}
          completedPhases={completedPhases}
          onPhaseChange={setCurrentPhase}
          canNavigate={(phase) => {
            if (phase === 'identification') return true
            if (phase === 'case_building') return completedPhases.includes('identification')
            if (phase === 'scoring') return completedPhases.includes('case_building')
            if (phase === 'mapping') return completedPhases.includes('scoring')
            return false
          }}
        />
      </div>

      {/* Phase Content */}
      <div className="pt-6">
      {currentPhase === 'identification' && (
        <IdentificationPhase
          directions={directions}
          setDirections={setDirections}
          isGenerating={isGenerating}
          generationProgress={generationProgress}
          isSaving={isSaving}
          onGenerate={generateDirections}
          onSave={async () => {
            const success = await savePhase('identification', { directions })
            if (success) {
              setCurrentPhase('case_building')
            }
          }}
        />
      )}

      {currentPhase === 'case_building' && (
        <CaseBuildingPhase
          directions={acceptedDirections}
          cases={cases}
          setCases={setCases}
          isGenerating={isGenerating}
          generationProgress={generationProgress}
          isSaving={isSaving}
          onGenerateCase={generateCase}
          onGenerateAllCases={generateAllCases}
          projectName={projectName}
          onSave={async () => {
            const success = await savePhase('case_building', { cases })
            if (success) {
              // Initialize scores for all directions
              const initialScores = acceptedDirections.map(d => ({
                directionId: d.id,
                urgency: 3,
                importance: 3,
                ease: 3,
                midWayScore: 9,
                finalScore: 27,
              }))
              setScores(initialScores)
              setCurrentPhase('scoring')
            }
          }}
        />
      )}

      {currentPhase === 'scoring' && (
        <ScoringPhase
          directions={acceptedDirections}
          scores={scores}
          setScores={setScores}
          selectedForMapping={selectedForMapping}
          setSelectedForMapping={setSelectedForMapping}
          isSaving={isSaving}
          onSave={async () => {
            const success = await savePhase('scoring', { scores, selectedForMapping })
            if (success) {
              // Initialize mappings for selected directions only
              const initialMappings = selectedForMapping.map(id => ({
                directionId: id,
                years: { year1: false, year2: false, year3: false },
                tactics: {},
              }))
              setMappings(initialMappings)
              setCurrentPhase('mapping')
            }
          }}
        />
      )}

      {currentPhase === 'mapping' && (
        <MappingPhase
          directions={acceptedDirections.filter(d => selectedForMapping.includes(d.id))}
          cases={cases}
          scores={scores}
          mappings={mappings}
          setMappings={setMappings}
          isGenerating={isGenerating}
          isSaving={isSaving}
          onGenerateTactics={generateTactics}
          onSave={async () => {
            await savePhase('mapping', { mappings })
          }}
        />
      )}
      </div>
    </div>
  )
}

// ===========================================
// PHASE NAVIGATION COMPONENT
// ===========================================

function PhaseNavigation({
  currentPhase,
  completedPhases,
  onPhaseChange,
  canNavigate,
}: {
  currentPhase: DirectionalPhase
  completedPhases: DirectionalPhase[]
  onPhaseChange: (phase: DirectionalPhase) => void
  canNavigate: (phase: DirectionalPhase) => boolean
}) {
  const phases: DirectionalPhase[] = ['identification', 'case_building', 'scoring', 'mapping']

  return (
    <div className="flex items-center justify-between bg-white rounded-lg p-4 border border-gray-200">
      {phases.map((phase, index) => {
        const config = phaseConfig[phase]
        const isActive = currentPhase === phase
        const isCompleted = completedPhases.includes(phase)
        const isAccessible = canNavigate(phase)

        return (
          <React.Fragment key={phase}>
            <button
              onClick={() => isAccessible && onPhaseChange(phase)}
              disabled={!isAccessible}
              className={`flex items-center gap-3 px-4 py-2 rounded-lg transition-all ${
                isActive
                  ? 'bg-blue-600 text-white'
                  : isCompleted
                  ? 'bg-green-100 text-green-800 hover:bg-green-200'
                  : isAccessible
                  ? 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  : 'bg-gray-50 text-gray-400 cursor-not-allowed'
              }`}
            >
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                  isActive
                    ? 'bg-white text-blue-600'
                    : isCompleted
                    ? 'bg-green-500 text-white'
                    : 'bg-gray-300 text-gray-600'
                }`}
              >
                {isCompleted ? (
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                ) : (
                  index + 1
                )}
              </div>
              <div className="text-left">
                <div className="font-medium text-sm">{config.name}</div>
              </div>
            </button>
            {index < phases.length - 1 && (
              <div className={`flex-1 h-0.5 mx-2 ${isCompleted ? 'bg-green-400' : 'bg-gray-200'}`} />
            )}
          </React.Fragment>
        )
      })}
    </div>
  )
}

// ===========================================
// PHASE 1: IDENTIFICATION
// ===========================================

function IdentificationPhase({
  directions,
  setDirections,
  isGenerating,
  generationProgress,
  isSaving,
  onGenerate,
  onSave,
}: {
  directions: Direction[]
  setDirections: React.Dispatch<React.SetStateAction<Direction[]>>
  isGenerating: boolean
  generationProgress: { message: string; progress: number } | null
  isSaving: boolean
  onGenerate: () => void
  onSave: () => void
}) {
  const [showAddForm, setShowAddForm] = useState(false)
  const [newDirection, setNewDirection] = useState({
    name: '',
    description: '',
    category: 'market_penetration' as StrategyCategory,
  })

  const handleStatusChange = (id: string, status: 'accepted' | 'rejected') => {
    setDirections(prev =>
      prev.map(d => (d.id === id ? { ...d, status } : d))
    )
  }

  const handleAddDirection = () => {
    if (!newDirection.name.trim()) return

    const categoryInfo = getCategoryInfo(newDirection.category)
    const direction: Direction = {
      id: generateDirectionId(),
      name: newDirection.name,
      description: newDirection.description,
      category: newDirection.category,
      type: categoryInfo?.type || 'growth',
      evidence: [],
      isCustom: true,
      status: 'accepted',
    }

    setDirections(prev => [...prev, direction])
    setNewDirection({ name: '', description: '', category: 'market_penetration' })
    setShowAddForm(false)
  }

  const handleRemoveDirection = (id: string) => {
    setDirections(prev => prev.filter(d => d.id !== id))
  }

  const handleMoveDirection = (id: string, delta: number) => {
    setDirections(prev => {
      const index = prev.findIndex(d => d.id === id)
      if (index < 0) return prev
      const newIndex = index + delta
      if (newIndex < 0 || newIndex >= prev.length) return prev

      const updated = [...prev]
      const [removed] = updated.splice(index, 1)
      updated.splice(newIndex, 0, removed)

      // Update order values
      return updated.map((d, i) => ({ ...d, order: i }))
    })
  }

  const acceptedCount = directions.filter(d => d.status === 'accepted').length
  const canProceed = acceptedCount >= 1 && acceptedCount <= 10

  // Sort by order for display
  const sortedDirections = [...directions].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))

  return (
    <div className="space-y-6 relative">
      {/* Generation Progress Overlay */}
      {isGenerating && generationProgress && (
        <div className="absolute inset-0 bg-white/95 backdrop-blur-sm z-20 rounded-2xl flex items-center justify-center min-h-[300px]">
          <div className="text-center max-w-md px-8">
            <div className="w-20 h-20 bg-gradient-to-br from-blue-100 to-blue-200 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg">
              <svg className="animate-spin h-10 w-10 text-blue-600" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            </div>
            <h4 className="text-lg font-bold text-slate-900 mb-2">Generating Strategic Directions</h4>
            <p className="text-sm text-blue-600 font-medium mb-4 min-h-[20px]">
              {generationProgress.message}
            </p>
            <div className="w-full bg-slate-200 rounded-full h-2 mb-3 overflow-hidden">
              <div
                className="bg-gradient-to-r from-blue-500 to-blue-600 h-2 rounded-full transition-all duration-500 ease-out"
                style={{ width: `${generationProgress.progress}%` }}
              />
            </div>
            <p className="text-xs text-slate-400 font-medium">
              {generationProgress.progress}% complete
            </p>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Identify Potential Directions</h3>
          <p className="text-sm text-gray-500">
            AI will analyze your Foundation, SWOT, Portfolio, and Competitive strategies to suggest directions.
            Accept 5-10 directions to proceed.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setShowAddForm(true)} size="sm">
            Add Custom
          </Button>
          <Button onClick={onGenerate} isLoading={isGenerating} size="sm">
            {directions.length > 0 ? 'Regenerate' : 'Generate Directions'}
          </Button>
        </div>
      </div>

      {/* Status bar */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 flex items-center justify-between">
        <div>
          <span className="font-medium text-blue-800">
            {acceptedCount} direction{acceptedCount !== 1 ? 's' : ''} selected
          </span>
          <span className="text-blue-600 ml-2">(5-10 recommended)</span>
        </div>
        <Button
          onClick={onSave}
          disabled={!canProceed}
          isLoading={isSaving}
        >
          Save & Continue to Case Building
        </Button>
      </div>

      {/* Add custom direction form */}
      {showAddForm && (
        <Card className="border-2 border-dashed border-blue-300">
          <h4 className="font-semibold text-gray-900 mb-4">Add Custom Direction</h4>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Direction Name</label>
              <input
                type="text"
                value={newDirection.name}
                onChange={e => setNewDirection(prev => ({ ...prev, name: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="e.g., Expand to European Markets"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <textarea
                value={newDirection.description}
                onChange={e => setNewDirection(prev => ({ ...prev, description: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                rows={2}
                placeholder="Brief description of this strategic direction"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
              <select
                value={newDirection.category}
                onChange={e => setNewDirection(prev => ({ ...prev, category: e.target.value as StrategyCategory }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                {strategyCategories.map(cat => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name} ({cat.type})
                  </option>
                ))}
              </select>
            </div>
            <div className="flex gap-2">
              <Button onClick={handleAddDirection}>Add Direction</Button>
              <Button variant="outline" onClick={() => setShowAddForm(false)}>Cancel</Button>
            </div>
          </div>
        </Card>
      )}

      {/* Directions list */}
      {sortedDirections.length === 0 ? (
        <Card className="text-center py-12">
          <svg className="w-12 h-12 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
          </svg>
          <p className="text-gray-500">Click "Generate Directions" to get AI-suggested strategic directions</p>
        </Card>
      ) : (
        <div className="space-y-4">
          {sortedDirections.map((direction, index) => (
            <DirectionCard
              key={direction.id}
              direction={direction}
              onStatusChange={handleStatusChange}
              onRemove={handleRemoveDirection}
              onMoveUp={() => handleMoveDirection(direction.id, -1)}
              onMoveDown={() => handleMoveDirection(direction.id, 1)}
              canMoveUp={index > 0}
              canMoveDown={index < sortedDirections.length - 1}
            />
          ))}
        </div>
      )}
    </div>
  )
}

function DirectionCard({
  direction,
  onStatusChange,
  onRemove,
  onMoveUp,
  onMoveDown,
  canMoveUp,
  canMoveDown,
}: {
  direction: Direction
  onStatusChange: (id: string, status: 'accepted' | 'rejected') => void
  onRemove: (id: string) => void
  onMoveUp?: () => void
  onMoveDown?: () => void
  canMoveUp?: boolean
  canMoveDown?: boolean
}) {
  const categoryInfo = getCategoryInfo(direction.category)

  return (
    <div
      className={`bg-white rounded-lg border-2 p-4 transition-all ${
        direction.status === 'accepted'
          ? 'border-green-300 bg-green-50'
          : direction.status === 'rejected'
          ? 'border-red-200 bg-red-50 opacity-60'
          : 'border-gray-200'
      }`}
    >
      <div className="flex items-start justify-between">
        {/* Reorder controls */}
        {(onMoveUp || onMoveDown) && (
          <div className="flex flex-col gap-1 mr-3">
            <button
              onClick={onMoveUp}
              disabled={!canMoveUp}
              className={`p-1 rounded transition-all ${
                canMoveUp ? 'text-gray-500 hover:bg-gray-200 hover:text-gray-700' : 'text-gray-300 cursor-not-allowed'
              }`}
              title="Move up"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
              </svg>
            </button>
            <button
              onClick={onMoveDown}
              disabled={!canMoveDown}
              className={`p-1 rounded transition-all ${
                canMoveDown ? 'text-gray-500 hover:bg-gray-200 hover:text-gray-700' : 'text-gray-300 cursor-not-allowed'
              }`}
              title="Move down"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
          </div>
        )}
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <h4 className="font-semibold text-gray-900">{direction.name}</h4>
            {direction.isFavorable && (
              <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded font-medium flex items-center gap-1">
                <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
                Favorable
              </span>
            )}
            {direction.isCustom && (
              <span className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded">Custom</span>
            )}
          </div>
          <p className="text-sm text-gray-600 mb-2">{direction.description}</p>
          <div className="flex flex-wrap gap-2">
            <span className={`text-xs px-2 py-1 rounded-full ${
              direction.type === 'integration' ? 'bg-blue-100 text-blue-700' :
              direction.type === 'growth' ? 'bg-green-100 text-green-700' :
              'bg-orange-100 text-orange-700'
            }`}>
              {categoryInfo?.name || direction.category}
            </span>
            {direction.evidence?.slice(0, 2).map((ev, i) => (
              <span key={i} className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-full">
                {ev.phase}: {ev.type}
              </span>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2 ml-4">
          <button
            onClick={() => onStatusChange(direction.id, 'accepted')}
            className={`p-2 rounded-lg transition-all ${
              direction.status === 'accepted'
                ? 'bg-green-500 text-white'
                : 'bg-gray-100 text-gray-500 hover:bg-green-100 hover:text-green-600'
            }`}
            title="Accept"
          >
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
            </svg>
          </button>
          <button
            onClick={() => onStatusChange(direction.id, 'rejected')}
            className={`p-2 rounded-lg transition-all ${
              direction.status === 'rejected'
                ? 'bg-red-500 text-white'
                : 'bg-gray-100 text-gray-500 hover:bg-red-100 hover:text-red-600'
            }`}
            title="Reject"
          >
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
          </button>
          {direction.isCustom && (
            <button
              onClick={() => onRemove(direction.id)}
              className="p-2 rounded-lg bg-gray-100 text-gray-500 hover:bg-gray-200"
              title="Remove"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

// ===========================================
// PHASE 2: CASE BUILDING
// ===========================================

function CaseBuildingPhase({
  directions,
  cases,
  setCases,
  isGenerating,
  generationProgress,
  isSaving,
  onGenerateCase,
  onGenerateAllCases,
  onSave,
  projectName,
}: {
  directions: Direction[]
  cases: DirectionCase[]
  setCases: React.Dispatch<React.SetStateAction<DirectionCase[]>>
  isGenerating: boolean
  generationProgress: { message: string; progress: number } | null
  isSaving: boolean
  onGenerateCase: (direction: Direction) => Promise<DirectionCase | null>
  onGenerateAllCases: (directions: Direction[]) => Promise<DirectionCase[] | null>
  onSave: () => void
  projectName?: string
}) {
  const [expandedCase, setExpandedCase] = useState<string | null>(null)
  const [generatingFor, setGeneratingFor] = useState<string | null>(null)
  const [isGeneratingAll, setIsGeneratingAll] = useState(false)
  const [isExporting, setIsExporting] = useState(false)

  const handleExportToExcel = async () => {
    setIsExporting(true)
    try {
      await exportDirectionCasesToExcel({
        directions,
        cases,
        projectName,
      })
    } catch (error) {
      console.error('Export failed:', error)
    } finally {
      setIsExporting(false)
    }
  }

  const getCase = (directionId: string) => cases.find(c => c.directionId === directionId)

  const handleGenerateCase = async (direction: Direction) => {
    setGeneratingFor(direction.id)
    await onGenerateCase(direction)
    setGeneratingFor(null)
    setExpandedCase(direction.id)
  }

  const handleGenerateAllCases = async () => {
    const directionsWithoutCases = directions.filter(d => !getCase(d.id))
    if (directionsWithoutCases.length === 0) return

    setIsGeneratingAll(true)
    await onGenerateAllCases(directionsWithoutCases)
    setIsGeneratingAll(false)
  }

  const updateCase = (directionId: string, updates: Partial<DirectionCase>) => {
    setCases(prev =>
      prev.map(c => (c.directionId === directionId ? { ...c, ...updates } : c))
    )
  }

  const allCasesComplete = directions.every(d => {
    const c = getCase(d.id)
    return c && c.enablingFactors.length > 0
  })

  const directionsWithoutCases = directions.filter(d => !getCase(d.id))

  return (
    <div className="space-y-6 relative">
      {/* Generation Progress Overlay */}
      {isGenerating && generationProgress && (
        <div className="absolute inset-0 bg-white/95 backdrop-blur-sm z-20 rounded-2xl flex items-center justify-center min-h-[300px]">
          <div className="text-center max-w-md px-8">
            <div className="w-20 h-20 bg-gradient-to-br from-green-100 to-green-200 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg">
              <svg className="animate-spin h-10 w-10 text-green-600" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            </div>
            <h4 className="text-lg font-bold text-slate-900 mb-2">Generating Business Cases</h4>
            <p className="text-sm text-green-600 font-medium mb-4 min-h-[20px]">
              {generationProgress.message}
            </p>
            <div className="w-full bg-slate-200 rounded-full h-2 mb-3 overflow-hidden">
              <div
                className="bg-gradient-to-r from-green-500 to-green-600 h-2 rounded-full transition-all duration-500 ease-out"
                style={{ width: `${generationProgress.progress}%` }}
              />
            </div>
            <p className="text-xs text-slate-400 font-medium">
              {generationProgress.progress}% complete
            </p>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Build Direction Cases</h3>
          <p className="text-sm text-gray-500">
            Generate AI business cases for each direction, then review and customize.
          </p>
        </div>
        <div className="flex gap-2">
          {cases.length > 0 && (
            <Button
              variant="outline"
              onClick={handleExportToExcel}
              isLoading={isExporting}
              disabled={isExporting}
            >
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              Export Excel
            </Button>
          )}
          {directionsWithoutCases.length > 0 && (
            <Button
              variant="outline"
              onClick={handleGenerateAllCases}
              isLoading={isGeneratingAll || isGenerating}
              disabled={isGeneratingAll || isGenerating}
            >
              Generate All Cases ({directionsWithoutCases.length})
            </Button>
          )}
          <Button onClick={onSave} disabled={!allCasesComplete} isLoading={isSaving}>
            Save & Continue to Scoring
          </Button>
        </div>
      </div>

      {/* Progress */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex items-center justify-between mb-2">
          <span className="font-medium text-blue-800">Case Building Progress</span>
          <span className="text-blue-600">{cases.length} / {directions.length} completed</span>
        </div>
        <div className="h-2 bg-blue-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-blue-500 rounded-full transition-all"
            style={{ width: `${(cases.length / directions.length) * 100}%` }}
          />
        </div>
      </div>

      {/* Direction cases */}
      <div className="space-y-4">
        {directions.map(direction => {
          const dirCase = getCase(direction.id)
          const isExpanded = expandedCase === direction.id
          const isGeneratingThis = generatingFor === direction.id

          return (
            <Card key={direction.id} className="overflow-hidden">
              {/* Header */}
              <div
                className="flex items-center justify-between cursor-pointer"
                onClick={() => setExpandedCase(isExpanded ? null : direction.id)}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center ${
                      dirCase ? 'bg-green-500 text-white' : 'bg-gray-200 text-gray-500'
                    }`}
                  >
                    {dirCase ? (
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    ) : (
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                      </svg>
                    )}
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900">{direction.name}</h4>
                    <p className="text-sm text-gray-500">{getCategoryInfo(direction.category)?.name}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {!dirCase && (
                    <Button
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleGenerateCase(direction)
                      }}
                      isLoading={isGeneratingThis}
                    >
                      Generate Case
                    </Button>
                  )}
                  <svg
                    className={`w-5 h-5 text-gray-400 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
              </div>

              {/* Expanded content */}
              {isExpanded && dirCase && (
                <div className="mt-4 pt-4 border-t border-gray-200 space-y-6">
                  <CaseSection
                    title="Enabling Factors - External"
                    items={dirCase.enablingFactors.filter(f => f.type === 'external')}
                    onChange={(items) => updateCase(direction.id, {
                      enablingFactors: [
                        ...items,
                        ...dirCase.enablingFactors.filter(f => f.type === 'internal'),
                      ],
                    })}
                    color="green"
                  />
                  <CaseSection
                    title="Enabling Factors - Internal"
                    items={dirCase.enablingFactors.filter(f => f.type === 'internal')}
                    onChange={(items) => updateCase(direction.id, {
                      enablingFactors: [
                        ...dirCase.enablingFactors.filter(f => f.type === 'external'),
                        ...items,
                      ],
                    })}
                    color="green"
                  />
                  <CaseSection
                    title="Hindering Factors - External"
                    items={dirCase.hinderingFactors.filter(f => f.type === 'external')}
                    onChange={(items) => updateCase(direction.id, {
                      hinderingFactors: [
                        ...items,
                        ...dirCase.hinderingFactors.filter(f => f.type === 'internal'),
                      ],
                    })}
                    color="red"
                  />
                  <CaseSection
                    title="Hindering Factors - Internal"
                    items={dirCase.hinderingFactors.filter(f => f.type === 'internal')}
                    onChange={(items) => updateCase(direction.id, {
                      hinderingFactors: [
                        ...dirCase.hinderingFactors.filter(f => f.type === 'external'),
                        ...items,
                      ],
                    })}
                    color="red"
                  />

                  {/* ROI Section */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Estimate Budget</label>
                      <input
                        type="text"
                        value={dirCase.estimateBudget}
                        onChange={e => updateCase(direction.id, { estimateBudget: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                        placeholder="e.g., $500,000"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Estimate ROI</label>
                      <input
                        type="text"
                        value={dirCase.estimateROI}
                        onChange={e => updateCase(direction.id, { estimateROI: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                        placeholder="e.g., 20% revenue growth in 2 years"
                      />
                    </div>
                  </div>

                  {/* Risk Section */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <EditableBulletList
                      title="Major Prerequisites"
                      items={dirCase.majorPrerequisites}
                      onChange={(items) => updateCase(direction.id, { majorPrerequisites: items })}
                      placeholder="Add prerequisite..."
                    />
                    <EditableBulletList
                      title="What If We Don't Do It"
                      items={dirCase.whatIfWeDont}
                      onChange={(items) => updateCase(direction.id, { whatIfWeDont: items })}
                      placeholder="Add consequence..."
                    />
                  </div>

                  {/* Relevance Section */}
                  <div className="bg-gray-50 rounded-lg p-4 space-y-4">
                    <h5 className="font-medium text-gray-700">Strategy Relevance</h5>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <EditableBulletList
                        title="Relevance to Purpose"
                        items={dirCase.relevanceToPurpose}
                        onChange={(items) => updateCase(direction.id, { relevanceToPurpose: items })}
                        placeholder="How it relates to purpose..."
                      />
                      <EditableBulletList
                        title="Relevance to Aspiration"
                        items={dirCase.relevanceToAspiration}
                        onChange={(items) => updateCase(direction.id, { relevanceToAspiration: items })}
                        placeholder="How it supports aspiration..."
                      />
                      <EditableBulletList
                        title="Relevance to North Star"
                        items={dirCase.relevanceToNorthStar}
                        onChange={(items) => updateCase(direction.id, { relevanceToNorthStar: items })}
                        placeholder="How it contributes to metrics..."
                      />
                      <EditableBulletList
                        title="Relevance to Competitive Strategy"
                        items={dirCase.relevanceToCompetitiveStrategy}
                        onChange={(items) => updateCase(direction.id, { relevanceToCompetitiveStrategy: items })}
                        placeholder="How it aligns with positioning..."
                      />
                    </div>
                  </div>
                </div>
              )}
            </Card>
          )
        })}
      </div>
    </div>
  )
}

function CaseSection({
  title,
  items,
  onChange,
  color,
}: {
  title: string
  items: { id: string; description: string; type: 'external' | 'internal' }[]
  onChange: (items: { id: string; description: string; type: 'external' | 'internal' }[]) => void
  color: 'green' | 'red'
}) {
  const updateItem = (index: number, description: string) => {
    const updated = [...items]
    updated[index] = { ...updated[index], description }
    onChange(updated)
  }

  return (
    <div>
      <h5 className={`text-sm font-medium mb-2 ${color === 'green' ? 'text-green-700' : 'text-red-700'}`}>
        {title}
      </h5>
      <div className="space-y-2">
        {items.map((item, index) => (
          <input
            key={item.id}
            type="text"
            value={item.description}
            onChange={e => updateItem(index, e.target.value)}
            className={`w-full px-3 py-2 border rounded-lg text-sm ${
              color === 'green' ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'
            }`}
          />
        ))}
      </div>
    </div>
  )
}

// Editable bullet list for array fields (prerequisites, consequences, relevance)
function EditableBulletList({
  title,
  items,
  onChange,
  placeholder = 'Add item...',
  className = '',
}: {
  title: string
  items: string | string[]
  onChange: (items: string[]) => void
  placeholder?: string
  className?: string
}) {
  // Convert string to array for backwards compatibility
  const itemsArray = Array.isArray(items)
    ? items
    : items
    ? items.split('\n').filter(s => s.trim())
    : []

  const updateItem = (index: number, value: string) => {
    const updated = [...itemsArray]
    updated[index] = value
    onChange(updated)
  }

  const addItem = () => {
    onChange([...itemsArray, ''])
  }

  const removeItem = (index: number) => {
    const updated = itemsArray.filter((_, i) => i !== index)
    onChange(updated)
  }

  return (
    <div className={className}>
      <div className="flex items-center justify-between mb-2">
        <label className="block text-sm font-medium text-gray-700">{title}</label>
        <button
          type="button"
          onClick={addItem}
          className="text-xs text-blue-600 hover:text-blue-700 flex items-center gap-1"
        >
          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Add
        </button>
      </div>
      <div className="space-y-2">
        {itemsArray.map((item, index) => (
          <div key={index} className="flex items-start gap-2">
            <span className="text-gray-400 mt-2 select-none">•</span>
            <input
              type="text"
              value={item}
              onChange={e => updateItem(index, e.target.value)}
              className="flex-1 px-3 py-1.5 border border-gray-300 rounded-lg text-sm"
              placeholder={placeholder}
            />
            <button
              type="button"
              onClick={() => removeItem(index)}
              className="p-1.5 text-gray-400 hover:text-red-500 rounded"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        ))}
        {itemsArray.length === 0 && (
          <button
            type="button"
            onClick={addItem}
            className="w-full py-2 border-2 border-dashed border-gray-300 rounded-lg text-sm text-gray-500 hover:border-gray-400 hover:text-gray-600"
          >
            Click to add first item
          </button>
        )}
      </div>
    </div>
  )
}

// ===========================================
// PHASE 3: SCORING
// ===========================================

type ScoringTab = 'scoring' | 'selection'

function ScoringPhase({
  directions,
  scores,
  setScores,
  selectedForMapping,
  setSelectedForMapping,
  isSaving,
  onSave,
}: {
  directions: Direction[]
  scores: DirectionScore[]
  setScores: React.Dispatch<React.SetStateAction<DirectionScore[]>>
  selectedForMapping: string[]
  setSelectedForMapping: React.Dispatch<React.SetStateAction<string[]>>
  isSaving: boolean
  onSave: () => void
}) {
  const [activeTab, setActiveTab] = useState<ScoringTab>('scoring')

  const getScore = (directionId: string) =>
    scores.find(s => s.directionId === directionId) || {
      directionId,
      urgency: 3,
      importance: 3,
      ease: 3,
      midWayScore: 9,
      finalScore: 27,
    }

  const updateScore = (directionId: string, field: 'urgency' | 'importance' | 'ease', value: number) => {
    setScores(prev => {
      const existing = prev.find(s => s.directionId === directionId)
      const current = existing || { directionId, urgency: 3, importance: 3, ease: 3, midWayScore: 9, finalScore: 27 }

      const updated = { ...current, [field]: value }
      updated.midWayScore = updated.urgency * updated.importance
      updated.finalScore = updated.midWayScore * updated.ease

      if (existing) {
        return prev.map(s => (s.directionId === directionId ? updated : s))
      }
      return [...prev, updated]
    })
  }

  const toggleSelection = (directionId: string) => {
    setSelectedForMapping(prev => {
      if (prev.includes(directionId)) {
        return prev.filter(id => id !== directionId)
      }
      return [...prev, directionId]
    })
  }

  const moveSelectedUp = (directionId: string) => {
    setSelectedForMapping(prev => {
      const index = prev.indexOf(directionId)
      if (index <= 0) return prev
      const updated = [...prev]
      ;[updated[index - 1], updated[index]] = [updated[index], updated[index - 1]]
      return updated
    })
  }

  const moveSelectedDown = (directionId: string) => {
    setSelectedForMapping(prev => {
      const index = prev.indexOf(directionId)
      if (index < 0 || index >= prev.length - 1) return prev
      const updated = [...prev]
      ;[updated[index], updated[index + 1]] = [updated[index + 1], updated[index]]
      return updated
    })
  }

  const sortedScores = sortDirectionsByScore(scores)
  const canProceed = selectedForMapping.length > 0

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Score & Select Directions</h3>
          <p className="text-sm text-gray-500">
            Rate directions, then select which ones to include in the 3-year roadmap.
          </p>
        </div>
        <Button onClick={onSave} disabled={!canProceed} isLoading={isSaving}>
          Save & Continue to Mapping ({selectedForMapping.length} selected)
        </Button>
      </div>

      {/* Tab Navigation */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('scoring')}
            className={`py-3 px-1 border-b-2 font-medium text-sm transition-colors ${
              activeTab === 'scoring'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <div className="flex items-center gap-2">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
              Scoring
            </div>
          </button>
          <button
            onClick={() => setActiveTab('selection')}
            className={`py-3 px-1 border-b-2 font-medium text-sm transition-colors ${
              activeTab === 'selection'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <div className="flex items-center gap-2">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
              </svg>
              Selection
              {selectedForMapping.length > 0 && (
                <span className="bg-blue-100 text-blue-600 text-xs px-2 py-0.5 rounded-full">
                  {selectedForMapping.length}
                </span>
              )}
            </div>
          </button>
        </nav>
      </div>

      {/* Scoring Tab Content */}
      {activeTab === 'scoring' && (
        <>
          {/* Scoring factors legend */}
          <div className="grid grid-cols-3 gap-4">
            {(['urgency', 'importance', 'ease'] as const).map(factor => (
              <div key={factor} className="bg-gray-50 rounded-lg p-3">
                <h5 className="font-medium text-gray-900 mb-1">{scoringFactors[factor].name}</h5>
                <p className="text-xs text-gray-500">{scoringFactors[factor].description}</p>
              </div>
            ))}
          </div>

          {/* Scoring matrix */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-gray-50">
                <th className="text-left p-3 border-b font-medium text-gray-700">#</th>
                <th className="text-left p-3 border-b font-medium text-gray-700">Direction</th>
                <th className="text-center p-3 border-b font-medium text-gray-700 w-28">Urgency</th>
                <th className="text-center p-3 border-b font-medium text-gray-700 w-28">Importance</th>
                <th className="text-center p-3 border-b font-medium text-gray-700 w-24">Mid-Way</th>
                <th className="text-center p-3 border-b font-medium text-gray-700 w-28">Ease</th>
                <th className="text-center p-3 border-b font-medium text-gray-700 w-24">Final</th>
              </tr>
            </thead>
            <tbody>
              {directions.map((direction, index) => {
                const score = getScore(direction.id)
                const rank = sortedScores.findIndex(s => s.directionId === direction.id) + 1

                return (
                  <tr key={direction.id} className="border-b hover:bg-gray-50">
                    <td className="p-3">
                      <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold ${
                        rank <= 3 ? 'bg-green-500 text-white' : 'bg-gray-200 text-gray-600'
                      }`}>
                        {rank}
                      </span>
                    </td>
                    <td className="p-3">
                      <div className="font-medium text-gray-900">{direction.name}</div>
                      <div className="text-xs text-gray-500">{getCategoryInfo(direction.category)?.name}</div>
                    </td>
                    <td className="p-3">
                      <ScoreSlider
                        value={score.urgency}
                        onChange={v => updateScore(direction.id, 'urgency', v)}
                        color="amber"
                      />
                    </td>
                    <td className="p-3">
                      <ScoreSlider
                        value={score.importance}
                        onChange={v => updateScore(direction.id, 'importance', v)}
                        color="blue"
                      />
                    </td>
                    <td className="p-3 text-center">
                      <span className="font-bold text-gray-700">{score.midWayScore}</span>
                    </td>
                    <td className="p-3">
                      <ScoreSlider
                        value={score.ease}
                        onChange={v => updateScore(direction.id, 'ease', v)}
                        color="green"
                      />
                    </td>
                    <td className="p-3 text-center">
                      <span className={`font-bold text-lg ${
                        score.finalScore >= 60 ? 'text-green-600' :
                        score.finalScore >= 30 ? 'text-amber-600' :
                        'text-red-600'
                      }`}>
                        {score.finalScore}
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          </div>

          {/* Ranking summary */}
          <Card>
            <h4 className="font-semibold text-gray-900 mb-4">Priority Ranking</h4>
            <div className="space-y-2">
              {sortedScores.map((score, index) => {
                const direction = directions.find(d => d.id === score.directionId)
                if (!direction) return null

                return (
                  <div
                    key={score.directionId}
                    className={`flex items-center justify-between p-3 rounded-lg ${
                      index < 3 ? 'bg-green-50 border border-green-200' : 'bg-gray-50'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className={`font-bold ${index < 3 ? 'text-green-600' : 'text-gray-500'}`}>
                        #{index + 1}
                      </span>
                      <span className="font-medium text-gray-900">{direction.name}</span>
                    </div>
                    <span className="font-bold text-gray-700">{score.finalScore} pts</span>
                  </div>
                )
              })}
            </div>
          </Card>
        </>
      )}

      {/* Selection Tab Content */}
      {activeTab === 'selection' && (
        <div className="space-y-4">
          {/* Info box */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <p className="text-blue-800">
              <strong>Select directions</strong> to include in your 3-year roadmap. Use the arrows to set their priority order.
              Selected directions will appear in the Mapping phase.
            </p>
          </div>

          {/* Two columns: available and selected */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Available directions */}
            <Card>
              <h4 className="font-semibold text-gray-900 mb-4">Available Directions (by score)</h4>
              <div className="space-y-2">
                {sortedScores.map((score, index) => {
                  const direction = directions.find(d => d.id === score.directionId)
                  if (!direction) return null
                  const isSelected = selectedForMapping.includes(direction.id)

                  return (
                    <div
                      key={score.directionId}
                      className={`flex items-center justify-between p-3 rounded-lg border transition-all ${
                        isSelected
                          ? 'bg-green-50 border-green-300'
                          : 'bg-white border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-sm text-gray-500">#{index + 1}</span>
                        <div>
                          <div className="font-medium text-gray-900">{direction.name}</div>
                          <div className="text-xs text-gray-500">{score.finalScore} pts</div>
                        </div>
                      </div>
                      <button
                        onClick={() => toggleSelection(direction.id)}
                        className={`p-2 rounded-lg transition-all ${
                          isSelected
                            ? 'bg-green-500 text-white'
                            : 'bg-gray-100 text-gray-500 hover:bg-green-100 hover:text-green-600'
                        }`}
                      >
                        {isSelected ? (
                          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                          </svg>
                        ) : (
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                          </svg>
                        )}
                      </button>
                    </div>
                  )
                })}
              </div>
            </Card>

            {/* Selected directions with ordering */}
            <Card>
              <h4 className="font-semibold text-gray-900 mb-4">
                Selected for Mapping ({selectedForMapping.length})
              </h4>
              {selectedForMapping.length === 0 ? (
                <p className="text-gray-500 text-center py-8">
                  Click on directions to select them for the 3-year roadmap
                </p>
              ) : (
                <div className="space-y-2">
                  {selectedForMapping.map((id, index) => {
                    const direction = directions.find(d => d.id === id)
                    const score = scores.find(s => s.directionId === id)
                    if (!direction) return null

                    return (
                      <div
                        key={id}
                        className="flex items-center gap-2 p-3 bg-green-50 rounded-lg border border-green-200"
                      >
                        <div className="flex flex-col gap-1">
                          <button
                            onClick={() => moveSelectedUp(id)}
                            disabled={index === 0}
                            className={`p-1 rounded ${
                              index > 0
                                ? 'text-gray-500 hover:bg-green-100'
                                : 'text-gray-300 cursor-not-allowed'
                            }`}
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                            </svg>
                          </button>
                          <button
                            onClick={() => moveSelectedDown(id)}
                            disabled={index === selectedForMapping.length - 1}
                            className={`p-1 rounded ${
                              index < selectedForMapping.length - 1
                                ? 'text-gray-500 hover:bg-green-100'
                                : 'text-gray-300 cursor-not-allowed'
                            }`}
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                            </svg>
                          </button>
                        </div>
                        <span className="w-6 h-6 flex items-center justify-center bg-green-500 text-white rounded-full text-xs font-bold">
                          {index + 1}
                        </span>
                        <div className="flex-1">
                          <div className="font-medium text-gray-900">{direction.name}</div>
                          <div className="text-xs text-gray-500">{score?.finalScore || 0} pts</div>
                        </div>
                        <button
                          onClick={() => toggleSelection(id)}
                          className="p-2 rounded-lg text-red-500 hover:bg-red-100"
                          title="Remove"
                        >
                          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                          </svg>
                        </button>
                      </div>
                    )
                  })}
                </div>
              )}
            </Card>
          </div>
        </div>
      )}
    </div>
  )
}

function ScoreSlider({
  value,
  onChange,
  color,
}: {
  value: number
  onChange: (value: number) => void
  color: 'amber' | 'blue' | 'green'
}) {
  const colors = {
    amber: 'bg-amber-500',
    blue: 'bg-blue-500',
    green: 'bg-green-500',
  }

  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map(v => (
        <button
          key={v}
          onClick={() => onChange(v)}
          className={`w-8 h-8 rounded text-sm font-bold transition-all ${
            v <= value ? `${colors[color]} text-white` : 'bg-gray-100 text-gray-400 hover:bg-gray-200'
          }`}
        >
          {v}
        </button>
      ))}
    </div>
  )
}

// ===========================================
// PHASE 4: MAPPING
// ===========================================

type MappingTab = 'distribution' | 'estimates' | 'year1'

function MappingPhase({
  directions,
  cases,
  scores,
  mappings,
  setMappings,
  isGenerating,
  isSaving,
  onGenerateTactics,
  onSave,
}: {
  directions: Direction[]
  cases: DirectionCase[]
  scores: DirectionScore[]
  mappings: DirectionMapping[]
  setMappings: React.Dispatch<React.SetStateAction<DirectionMapping[]>>
  isGenerating: boolean
  isSaving: boolean
  onGenerateTactics: (direction: Direction, directionCase: DirectionCase, year: 1 | 2 | 3) => Promise<any>
  onSave: () => void
}) {
  const [activeTab, setActiveTab] = useState<MappingTab>('distribution')
  const [generatingTactics, setGeneratingTactics] = useState<string | null>(null)
  const [expandedDirection, setExpandedDirection] = useState<string | null>(null)

  const sortedScores = sortDirectionsByScore(scores)
  const sortedDirections = sortedScores
    .map(s => directions.find(d => d.id === s.directionId))
    .filter(Boolean) as Direction[]

  const getMapping = (directionId: string) =>
    mappings.find(m => m.directionId === directionId) || {
      directionId,
      years: { year1: false, year2: false, year3: false },
      tactics: {},
    }

  const toggleYear = (directionId: string, year: 'year1' | 'year2' | 'year3') => {
    setMappings(prev => {
      const existing = prev.find(m => m.directionId === directionId)
      if (existing) {
        return prev.map(m =>
          m.directionId === directionId
            ? { ...m, years: { ...m.years, [year]: !m.years[year] } }
            : m
        )
      }
      return [
        ...prev,
        {
          directionId,
          years: { year1: false, year2: false, year3: false, [year]: true },
          tactics: {},
        },
      ]
    })
  }

  const handleGenerateTactics = async (direction: Direction, year: 1 | 2 | 3) => {
    const dirCase = cases.find(c => c.directionId === direction.id)
    if (!dirCase) return

    setGeneratingTactics(`${direction.id}-${year}`)
    const tactics = await onGenerateTactics(direction, dirCase, year)
    setGeneratingTactics(null)

    if (tactics) {
      setMappings(prev => {
        const existing = prev.find(m => m.directionId === direction.id)
        const yearKey = `year${year}` as 'year1' | 'year2' | 'year3'

        if (existing) {
          return prev.map(m =>
            m.directionId === direction.id
              ? { ...m, tactics: { ...m.tactics, [yearKey]: tactics } }
              : m
          )
        }
        return [
          ...prev,
          {
            directionId: direction.id,
            years: { year1: false, year2: false, year3: false },
            tactics: { [yearKey]: tactics },
          },
        ]
      })
    }
  }

  const updateTactics = (
    directionId: string,
    year: 'year1' | 'year2' | 'year3',
    field: 'keyTactics' | 'keyTargets',
    index: number,
    value: string
  ) => {
    setMappings(prev =>
      prev.map(m => {
        if (m.directionId !== directionId) return m
        const yearTactics = m.tactics[year] || { keyTactics: [], keyTargets: [] }
        const updatedField = [...(yearTactics[field] || [])]
        updatedField[index] = value
        return {
          ...m,
          tactics: {
            ...m.tactics,
            [year]: { ...yearTactics, [field]: updatedField },
          },
        }
      })
    )
  }

  // Count directions per year for tab badges
  const year1Count = sortedDirections.filter(d => getMapping(d.id).years.year1).length
  const directionsWithYears = sortedDirections.filter(d => {
    const m = getMapping(d.id)
    return m.years.year1 || m.years.year2 || m.years.year3
  }).length

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Map Directions to Timeline</h3>
          <p className="text-sm text-gray-500">
            Assign directions to years and generate tactics & targets for each.
          </p>
        </div>
        <Button onClick={onSave} isLoading={isSaving}>
          Save & Complete
        </Button>
      </div>

      {/* Tab Navigation */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('distribution')}
            className={`py-3 px-1 border-b-2 font-medium text-sm transition-colors ${
              activeTab === 'distribution'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <div className="flex items-center gap-2">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              Years Distribution
            </div>
          </button>
          <button
            onClick={() => setActiveTab('estimates')}
            className={`py-3 px-1 border-b-2 font-medium text-sm transition-colors ${
              activeTab === 'estimates'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <div className="flex items-center gap-2">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
              </svg>
              Tactics & Targets
              {directionsWithYears > 0 && (
                <span className="bg-blue-100 text-blue-600 text-xs px-2 py-0.5 rounded-full">
                  {directionsWithYears}
                </span>
              )}
            </div>
          </button>
          <button
            onClick={() => setActiveTab('year1')}
            className={`py-3 px-1 border-b-2 font-medium text-sm transition-colors ${
              activeTab === 'year1'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <div className="flex items-center gap-2">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              Year 1 Focus
              {year1Count > 0 && (
                <span className="bg-blue-100 text-blue-600 text-xs px-2 py-0.5 rounded-full">
                  {year1Count}
                </span>
              )}
            </div>
          </button>
        </nav>
      </div>

      {/* Years Distribution Tab */}
      {activeTab === 'distribution' && (
        <Card>
          <h4 className="font-semibold text-gray-900 mb-4">Year Distribution</h4>
          <p className="text-sm text-gray-500 mb-4">
            Click on the cells to assign directions to specific years. A direction can span multiple years.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-left p-3 font-medium text-gray-700">Direction</th>
                  <th className="text-center p-3 font-medium text-gray-700 w-24">Year 1</th>
                  <th className="text-center p-3 font-medium text-gray-700 w-24">Year 2</th>
                  <th className="text-center p-3 font-medium text-gray-700 w-24">Year 3</th>
                  <th className="text-center p-3 font-medium text-gray-700 w-20">Score</th>
                </tr>
              </thead>
              <tbody>
                {sortedDirections.map((direction, index) => {
                  const mapping = getMapping(direction.id)
                  const score = scores.find(s => s.directionId === direction.id)

                  return (
                    <tr key={direction.id} className="border-b hover:bg-gray-50">
                      <td className="p-3">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-gray-500">#{index + 1}</span>
                          <span className="font-medium text-gray-900">{direction.name}</span>
                        </div>
                      </td>
                      {(['year1', 'year2', 'year3'] as const).map(year => (
                        <td key={year} className="p-3 text-center">
                          <button
                            onClick={() => toggleYear(direction.id, year)}
                            className={`w-10 h-10 rounded-lg font-bold transition-all ${
                              mapping.years[year]
                                ? 'bg-blue-500 text-white'
                                : 'bg-gray-100 text-gray-400 hover:bg-gray-200'
                            }`}
                          >
                            {mapping.years[year] ? 'X' : '-'}
                          </button>
                        </td>
                      ))}
                      <td className="p-3 text-center font-bold text-gray-700">
                        {score?.finalScore || 0}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Tactics & Targets Tab */}
      {activeTab === 'estimates' && (
        <div className="space-y-4">
          {directionsWithYears === 0 ? (
            <Card className="text-center py-12">
              <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <h4 className="text-lg font-medium text-gray-900 mb-2">No Directions Assigned to Years</h4>
              <p className="text-gray-500 mb-4">Go to the Years Distribution tab first to assign directions to years.</p>
              <Button variant="outline" onClick={() => setActiveTab('distribution')}>
                Go to Years Distribution
              </Button>
            </Card>
          ) : (
            <>
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                <p className="text-blue-800">
                  <strong>Define tactics and targets</strong> for each direction by year. Click on a direction to expand and edit, or use the "Generate" button to auto-generate using AI.
                </p>
              </div>
              {sortedDirections.map(direction => {
                const mapping = getMapping(direction.id)
                const isExpanded = expandedDirection === direction.id
                const activeYears = (['year1', 'year2', 'year3'] as const).filter(y => mapping.years[y])

                if (activeYears.length === 0) return null

                return (
                  <Card key={direction.id}>
                    <div
                      className="flex items-center justify-between cursor-pointer"
                      onClick={() => setExpandedDirection(isExpanded ? null : direction.id)}
                    >
                      <div>
                        <h4 className="font-semibold text-gray-900">{direction.name}</h4>
                        <p className="text-sm text-gray-500">
                          Years: {activeYears.map(y => y.replace('year', 'Year ')).join(', ')}
                        </p>
                      </div>
                      <svg
                        className={`w-5 h-5 text-gray-400 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </div>

                    {isExpanded && (
                      <div className="mt-4 pt-4 border-t border-gray-200">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          {activeYears.map(year => {
                            const yearNum = parseInt(year.replace('year', '')) as 1 | 2 | 3
                            const tactics = mapping.tactics[year] || { keyTactics: [], keyTargets: [] }
                            const isGeneratingThis = generatingTactics === `${direction.id}-${yearNum}`

                            return (
                              <div key={year} className="bg-gray-50 rounded-lg p-4">
                                <div className="flex items-center justify-between mb-3">
                                  <h5 className="font-medium text-gray-900">Year {yearNum}</h5>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      handleGenerateTactics(direction, yearNum)
                                    }}
                                    isLoading={isGeneratingThis}
                                  >
                                    Generate
                                  </Button>
                                </div>

                                <div className="space-y-3">
                                  <div>
                                    <label className="block text-xs font-medium text-gray-500 mb-1">Key Tactics</label>
                                    {(tactics.keyTactics.length > 0 ? tactics.keyTactics : ['', '', '']).map((tactic, i) => (
                                      <input
                                        key={i}
                                        type="text"
                                        value={tactic}
                                        onChange={e => updateTactics(direction.id, year, 'keyTactics', i, e.target.value)}
                                        onClick={e => e.stopPropagation()}
                                        className="w-full px-2 py-1 border border-gray-200 rounded text-sm mb-1"
                                        placeholder={`Tactic ${i + 1}`}
                                      />
                                    ))}
                                  </div>
                                  <div>
                                    <label className="block text-xs font-medium text-gray-500 mb-1">Key Targets</label>
                                    {(tactics.keyTargets.length > 0 ? tactics.keyTargets : ['', '', '']).map((target, i) => (
                                      <input
                                        key={i}
                                        type="text"
                                        value={target}
                                        onChange={e => updateTactics(direction.id, year, 'keyTargets', i, e.target.value)}
                                        onClick={e => e.stopPropagation()}
                                        className="w-full px-2 py-1 border border-gray-200 rounded text-sm mb-1"
                                        placeholder={`Target ${i + 1}`}
                                      />
                                    ))}
                                  </div>
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    )}
                  </Card>
                )
              })}
            </>
          )}
        </div>
      )}

      {/* Year 1 Focus Tab */}
      {activeTab === 'year1' && (
        <div className="space-y-6">
          <Card className="bg-blue-50 border-blue-200">
            <h4 className="font-semibold text-blue-900 mb-2">Year 1 Focus Summary</h4>
            <p className="text-sm text-blue-700 mb-4">
              These are the directions prioritized for Year 1. Focus on these for immediate action and early wins.
            </p>
            <div className="space-y-3">
              {sortedDirections
                .filter(d => getMapping(d.id).years.year1)
                .map((direction, index) => {
                  const mapping = getMapping(direction.id)
                  const tactics = mapping.tactics.year1 || { keyTactics: [], keyTargets: [] }
                  const score = scores.find(s => s.directionId === direction.id)

                  return (
                    <div key={direction.id} className="bg-white rounded-lg p-4 border border-blue-200">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="w-6 h-6 flex items-center justify-center bg-blue-500 text-white rounded-full text-xs font-bold">
                              {index + 1}
                            </span>
                            <h5 className="font-semibold text-gray-900">{direction.name}</h5>
                          </div>
                          <p className="text-sm text-gray-500 mt-1 ml-8">{getCategoryInfo(direction.category)?.name}</p>
                        </div>
                        <span className="text-sm font-medium text-blue-600 bg-blue-100 px-2 py-1 rounded">
                          Score: {score?.finalScore || 0}
                        </span>
                      </div>

                      {(tactics.keyTactics.length > 0 || tactics.keyTargets.length > 0) && (
                        <div className="mt-3 ml-8 grid grid-cols-2 gap-4">
                          {tactics.keyTactics.length > 0 && (
                            <div>
                              <p className="text-xs font-medium text-gray-500 mb-1">Key Tactics</p>
                              <ul className="text-sm text-gray-700 space-y-1">
                                {tactics.keyTactics.filter(t => t).map((tactic, i) => (
                                  <li key={i} className="flex items-start gap-1">
                                    <span className="text-blue-500">•</span>
                                    {tactic}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                          {tactics.keyTargets.length > 0 && (
                            <div>
                              <p className="text-xs font-medium text-gray-500 mb-1">Key Targets</p>
                              <ul className="text-sm text-gray-700 space-y-1">
                                {tactics.keyTargets.filter(t => t).map((target, i) => (
                                  <li key={i} className="flex items-start gap-1">
                                    <span className="text-green-500">•</span>
                                    {target}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )
                })}
              {year1Count === 0 && (
                <div className="text-center py-8">
                  <svg className="w-12 h-12 text-blue-300 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  <p className="text-blue-700 mb-4">No directions assigned to Year 1 yet.</p>
                  <Button variant="outline" onClick={() => setActiveTab('distribution')}>
                    Assign Directions to Years
                  </Button>
                </div>
              )}
            </div>
          </Card>

          {/* Quick stats */}
          {year1Count > 0 && (
            <div className="grid grid-cols-3 gap-4">
              <Card className="text-center">
                <div className="text-3xl font-bold text-blue-600">{year1Count}</div>
                <div className="text-sm text-gray-500">Year 1 Directions</div>
              </Card>
              <Card className="text-center">
                <div className="text-3xl font-bold text-green-600">
                  {sortedDirections.filter(d => getMapping(d.id).years.year2).length}
                </div>
                <div className="text-sm text-gray-500">Year 2 Directions</div>
              </Card>
              <Card className="text-center">
                <div className="text-3xl font-bold text-purple-600">
                  {sortedDirections.filter(d => getMapping(d.id).years.year3).length}
                </div>
                <div className="text-sm text-gray-500">Year 3 Directions</div>
              </Card>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
