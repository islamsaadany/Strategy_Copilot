'use client'

import React, { useState, useEffect } from 'react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Alert } from '@/components/ui/Alert'

interface TacticalPlansProps {
  projectId: string
}

interface Tactic {
  id: string
  name: string
  description: string
  outcomes: string
  owner: string
  requirements: string
  quarters: {
    q1: boolean
    q2: boolean
    q3: boolean
    q4: boolean
  }
}

interface DirectionPlan {
  directionId: string
  directionName: string
  directionDescription: string
  tactics: Tactic[]
}

interface TacticalPlansIteration {
  id: string
  version: number
  plans: DirectionPlan[] | null
  createdAt: string
}

export function TacticalPlans({ projectId }: TacticalPlansProps) {
  const [iterations, setIterations] = useState<TacticalPlansIteration[]>([])
  const [selectedVersion, setSelectedVersion] = useState<number | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isGenerating, setIsGenerating] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  // Streaming progress state
  const [progressMessage, setProgressMessage] = useState<string>('')
  const [progressPercent, setProgressPercent] = useState<number>(0)

  // Expanded direction state
  const [expandedDirections, setExpandedDirections] = useState<Set<string>>(new Set())

  const currentIteration = selectedVersion !== null
    ? iterations.find(i => i.version === selectedVersion)
    : iterations[0]

  const plans = currentIteration?.plans || []

  useEffect(() => {
    fetchPlans()
  }, [projectId])

  // Auto-expand first direction when plans load
  useEffect(() => {
    if (plans.length > 0 && expandedDirections.size === 0) {
      setExpandedDirections(new Set([plans[0].directionId]))
    }
  }, [plans])

  const fetchPlans = async () => {
    try {
      setIsLoading(true)
      const response = await fetch(`/api/plans/tactical/${projectId}`)
      const data = await response.json()

      if (data.success) {
        setIterations(data.data.iterations || [])
        if (data.data.latestIteration) {
          setSelectedVersion(data.data.latestIteration.version)
        }
      }
    } catch (err) {
      console.error('Failed to fetch tactical plans:', err)
    } finally {
      setIsLoading(false)
    }
  }

  const generatePlansStream = async (skipCache = false) => {
    try {
      setIsGenerating(true)
      setError(null)
      setProgressMessage('Starting tactical plans generation...')
      setProgressPercent(0)

      const response = await fetch('/api/plans/tactical/generate-stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId, skipCache }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to start generation')
      }

      const reader = response.body?.getReader()
      if (!reader) {
        throw new Error('No response stream')
      }

      const decoder = new TextDecoder()
      let buffer = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n\n')
        buffer = lines.pop() || ''

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6))

              if (data.type === 'progress') {
                setProgressMessage(data.message)
                setProgressPercent(data.progress || 0)
              } else if (data.type === 'success') {
                setSuccess(data.data.message)
                setTimeout(() => setSuccess(null), 5000)
                await fetchPlans()
                setSelectedVersion(data.data.iteration.version)
              } else if (data.type === 'error') {
                setError(data.error)
              }
            } catch (e) {
              console.error('Failed to parse SSE data:', e)
            }
          }
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to connect to server')
    } finally {
      setIsGenerating(false)
      setProgressMessage('')
      setProgressPercent(0)
    }
  }

  const savePlans = async () => {
    if (!currentIteration) return

    try {
      setIsSaving(true)
      setError(null)

      const response = await fetch(`/api/plans/tactical/${projectId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          version: currentIteration.version,
          plans,
        }),
      })

      const data = await response.json()

      if (data.success) {
        setSuccess('Tactical plans saved successfully')
        setTimeout(() => setSuccess(null), 5000)
      } else {
        setError(data.error || 'Failed to save tactical plans')
      }
    } catch (err) {
      setError('Failed to connect to server')
    } finally {
      setIsSaving(false)
    }
  }

  const toggleDirection = (directionId: string) => {
    setExpandedDirections(prev => {
      const next = new Set(prev)
      if (next.has(directionId)) {
        next.delete(directionId)
      } else {
        next.add(directionId)
      }
      return next
    })
  }

  const updateTactic = (directionId: string, tacticId: string, updates: Partial<Tactic>) => {
    if (!currentIteration) return

    const updatedPlans = plans.map(plan => {
      if (plan.directionId === directionId) {
        return {
          ...plan,
          tactics: plan.tactics.map(tactic =>
            tactic.id === tacticId ? { ...tactic, ...updates } : tactic
          ),
        }
      }
      return plan
    })

    setIterations(prev =>
      prev.map(iter =>
        iter.version === currentIteration.version
          ? { ...iter, plans: updatedPlans }
          : iter
      )
    )
  }

  const toggleQuarter = (directionId: string, tacticId: string, quarter: 'q1' | 'q2' | 'q3' | 'q4') => {
    if (!currentIteration) return

    const plan = plans.find(p => p.directionId === directionId)
    const tactic = plan?.tactics.find(t => t.id === tacticId)
    if (!tactic) return

    updateTactic(directionId, tacticId, {
      quarters: {
        ...tactic.quarters,
        [quarter]: !tactic.quarters[quarter],
      },
    })
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {error && <Alert type="error" message={error} onClose={() => setError(null)} />}
      {success && <Alert type="success" message={success} onClose={() => setSuccess(null)} />}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Tactical Plans</h3>
          <p className="text-sm text-gray-500">
            Year 1 execution plans for each strategic direction
          </p>
        </div>
        <div className="flex gap-2">
          {plans.length > 0 && (
            <>
              <Button
                variant="outline"
                onClick={() => generatePlansStream(true)}
                isLoading={isGenerating}
                size="sm"
              >
                Regenerate
              </Button>
              <Button
                onClick={savePlans}
                isLoading={isSaving}
                size="sm"
              >
                Save Changes
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Progress indicator */}
      {isGenerating && (
        <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-4">
          <div className="flex items-center gap-3 mb-2">
            <div className="animate-spin rounded-full h-5 w-5 border-2 border-indigo-600 border-t-transparent"></div>
            <span className="text-sm font-medium text-indigo-900">{progressMessage}</span>
          </div>
          <div className="w-full bg-indigo-200 rounded-full h-2">
            <div
              className="bg-indigo-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      )}

      {/* Version selector */}
      {iterations.length > 1 && (
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-500">Version:</span>
          <div className="flex gap-1">
            {iterations.map(iter => (
              <button
                key={iter.version}
                onClick={() => setSelectedVersion(iter.version)}
                className={`px-3 py-1 text-sm rounded-lg transition-all ${
                  selectedVersion === iter.version
                    ? 'bg-indigo-600 text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                v{iter.version}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Empty state */}
      {plans.length === 0 ? (
        <Card className="text-center py-16">
          <div className="max-w-md mx-auto">
            <div className="w-20 h-20 bg-indigo-50 rounded-2xl flex items-center justify-center text-4xl mx-auto mb-6">
              📋
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              Generate Tactical Plans
            </h3>
            <p className="text-gray-600 mb-6">
              Based on your Year 1 strategic directions, AI will generate detailed
              tactical plans with specific actions, outcomes, owners, and quarterly timelines.
            </p>
            <Button
              onClick={() => generatePlansStream()}
              isLoading={isGenerating}
              size="lg"
            >
              Generate Tactical Plans
            </Button>
          </div>
        </Card>
      ) : (
        /* Direction Plans Accordion */
        <div className="space-y-4">
          {plans.map((plan, planIndex) => (
            <DirectionPlanCard
              key={plan.directionId}
              plan={plan}
              planIndex={planIndex}
              isExpanded={expandedDirections.has(plan.directionId)}
              onToggle={() => toggleDirection(plan.directionId)}
              onUpdateTactic={(tacticId, updates) => updateTactic(plan.directionId, tacticId, updates)}
              onToggleQuarter={(tacticId, quarter) => toggleQuarter(plan.directionId, tacticId, quarter)}
            />
          ))}
        </div>
      )}
    </div>
  )
}

// ===================================
// DIRECTION PLAN CARD
// ===================================

interface DirectionPlanCardProps {
  plan: DirectionPlan
  planIndex: number
  isExpanded: boolean
  onToggle: () => void
  onUpdateTactic: (tacticId: string, updates: Partial<Tactic>) => void
  onToggleQuarter: (tacticId: string, quarter: 'q1' | 'q2' | 'q3' | 'q4') => void
}

function DirectionPlanCard({
  plan,
  planIndex,
  isExpanded,
  onToggle,
  onUpdateTactic,
  onToggleQuarter,
}: DirectionPlanCardProps) {
  const colors = [
    { bg: 'bg-blue-50', border: 'border-blue-200', accent: 'text-blue-600', badge: 'bg-blue-600', header: 'bg-blue-600' },
    { bg: 'bg-emerald-50', border: 'border-emerald-200', accent: 'text-emerald-600', badge: 'bg-emerald-600', header: 'bg-emerald-600' },
    { bg: 'bg-purple-50', border: 'border-purple-200', accent: 'text-purple-600', badge: 'bg-purple-600', header: 'bg-purple-600' },
    { bg: 'bg-amber-50', border: 'border-amber-200', accent: 'text-amber-600', badge: 'bg-amber-600', header: 'bg-amber-600' },
    { bg: 'bg-rose-50', border: 'border-rose-200', accent: 'text-rose-600', badge: 'bg-rose-600', header: 'bg-rose-600' },
  ]

  const color = colors[planIndex % colors.length]

  return (
    <div className={`rounded-xl border ${color.border} overflow-hidden`}>
      {/* Direction Header - Clickable */}
      <button
        onClick={onToggle}
        className={`w-full ${color.header} text-white p-4 flex items-center justify-between transition-all hover:opacity-90`}
      >
        <div className="flex items-center gap-3">
          <span className="text-2xl font-bold opacity-50">{planIndex + 1}</span>
          <div className="text-left">
            <h4 className="font-bold text-lg">{plan.directionName}</h4>
            <p className="text-sm opacity-80">{plan.directionDescription}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm opacity-80">{plan.tactics.length} tactics</span>
          <svg
            className={`w-5 h-5 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </button>

      {/* Tactics Table - Collapsible */}
      {isExpanded && (
        <div className={`${color.bg} p-4`}>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse bg-white rounded-lg overflow-hidden shadow-sm">
              <thead>
                <tr className="bg-gray-800 text-white text-sm">
                  <th className="px-4 py-3 text-left font-semibold w-[15%]">Tactics</th>
                  <th className="px-4 py-3 text-left font-semibold w-[20%]">Description</th>
                  <th className="px-4 py-3 text-left font-semibold w-[18%]">Outcomes</th>
                  <th className="px-4 py-3 text-left font-semibold w-[12%]">Owner</th>
                  <th className="px-4 py-3 text-left font-semibold w-[20%]">Requirements</th>
                  <th className="px-2 py-3 text-center font-semibold w-[3.75%]">Q1</th>
                  <th className="px-2 py-3 text-center font-semibold w-[3.75%]">Q2</th>
                  <th className="px-2 py-3 text-center font-semibold w-[3.75%]">Q3</th>
                  <th className="px-2 py-3 text-center font-semibold w-[3.75%]">Q4</th>
                </tr>
              </thead>
              <tbody>
                {plan.tactics.map((tactic, tacticIndex) => (
                  <tr
                    key={tactic.id}
                    className={`border-b border-gray-200 ${tacticIndex % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}
                  >
                    <td className="px-4 py-3">
                      <input
                        type="text"
                        value={tactic.name}
                        onChange={(e) => onUpdateTactic(tactic.id, { name: e.target.value })}
                        className="w-full text-sm font-medium text-gray-900 bg-transparent border-0 border-b border-transparent hover:border-gray-300 focus:border-indigo-500 focus:ring-0 p-1"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <textarea
                        value={tactic.description}
                        onChange={(e) => onUpdateTactic(tactic.id, { description: e.target.value })}
                        rows={2}
                        className="w-full text-sm text-gray-600 bg-transparent border border-transparent hover:border-gray-200 focus:border-indigo-500 rounded p-1 resize-none"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <textarea
                        value={tactic.outcomes}
                        onChange={(e) => onUpdateTactic(tactic.id, { outcomes: e.target.value })}
                        rows={2}
                        className="w-full text-sm text-gray-600 bg-transparent border border-transparent hover:border-gray-200 focus:border-indigo-500 rounded p-1 resize-none"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="text"
                        value={tactic.owner}
                        onChange={(e) => onUpdateTactic(tactic.id, { owner: e.target.value })}
                        className="w-full text-sm text-gray-600 bg-transparent border-0 border-b border-transparent hover:border-gray-300 focus:border-indigo-500 focus:ring-0 p-1"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <textarea
                        value={tactic.requirements}
                        onChange={(e) => onUpdateTactic(tactic.id, { requirements: e.target.value })}
                        rows={2}
                        className="w-full text-sm text-gray-600 bg-transparent border border-transparent hover:border-gray-200 focus:border-indigo-500 rounded p-1 resize-none"
                      />
                    </td>
                    {(['q1', 'q2', 'q3', 'q4'] as const).map((quarter) => (
                      <td key={quarter} className="px-2 py-3 text-center">
                        <button
                          onClick={() => onToggleQuarter(tactic.id, quarter)}
                          className={`w-6 h-6 rounded flex items-center justify-center transition-all ${
                            tactic.quarters[quarter]
                              ? 'bg-gray-800 text-white'
                              : 'bg-gray-100 text-gray-400 hover:bg-gray-200'
                          }`}
                        >
                          {tactic.quarters[quarter] && (
                            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                            </svg>
                          )}
                        </button>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Add tactic button */}
          <button
            onClick={() => {
              const newTactic: Tactic = {
                id: `tactic_${Date.now()}`,
                name: 'New Tactic',
                description: '',
                outcomes: '',
                owner: '',
                requirements: '',
                quarters: { q1: false, q2: false, q3: false, q4: false },
              }
              onUpdateTactic(newTactic.id, newTactic)
            }}
            className="mt-4 text-sm text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Add Tactic
          </button>
        </div>
      )}
    </div>
  )
}
