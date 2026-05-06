'use client'

import React, { useState, useEffect } from 'react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Alert } from '@/components/ui/Alert'

interface CorporateObjectivesProps {
  projectId: string
}

type ObjectiveFormat = 'smart' | 'bsc' | 'okr'

// SMART Objective structure
interface SmartObjective {
  id: string
  objective: string
  specific: string
  measurable: string
  achievable: string
  relevant: string
  timeBound: string
  owner: string
  strategicAlignment: string
  priority: 'High' | 'Medium' | 'Low'
}

// BSC Objective structure
interface BscObjective {
  id: string
  category: 'Financial' | 'Customer' | 'Internal Process' | 'Learning & Growth'
  objective: string
  description: string
  kpis: {
    name: string
    target: string
    baseline: string
    timeline: string
    measurement: string
  }[]
  owner: string
  strategicAlignment: string
  priority: 'High' | 'Medium' | 'Low'
}

// OKR structure
interface OkrObjective {
  id: string
  objective: string
  description: string
  keyResults: {
    id: string
    result: string
    target: string
    baseline: string
    progress: number
  }[]
  owner: string
  quarter: string
  strategicAlignment: string
  priority: 'High' | 'Medium' | 'Low'
}

interface ObjectivesIteration {
  id: string
  version: number
  format: ObjectiveFormat
  objectives: SmartObjective[] | BscObjective[] | OkrObjective[] | null
  createdAt: string
}

export function CorporateObjectives({ projectId }: CorporateObjectivesProps) {
  const [iterations, setIterations] = useState<ObjectivesIteration[]>([])
  const [selectedVersion, setSelectedVersion] = useState<number | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isGenerating, setIsGenerating] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  // Format selection state
  const [selectedFormat, setSelectedFormat] = useState<ObjectiveFormat>('smart')
  const [showFormatSelector, setShowFormatSelector] = useState(true)

  // Streaming progress state
  const [progressMessage, setProgressMessage] = useState<string>('')
  const [progressPercent, setProgressPercent] = useState<number>(0)

  const currentIteration = selectedVersion !== null
    ? iterations.find(i => i.version === selectedVersion)
    : iterations[0]

  const objectives = currentIteration?.objectives || []
  const currentFormat = currentIteration?.format || selectedFormat

  useEffect(() => {
    fetchObjectives()
  }, [projectId])

  useEffect(() => {
    // If we have iterations, hide format selector and use the stored format
    if (iterations.length > 0 && currentIteration?.format) {
      setShowFormatSelector(false)
      setSelectedFormat(currentIteration.format)
    }
  }, [iterations, currentIteration])

  const fetchObjectives = async () => {
    try {
      setIsLoading(true)
      const response = await fetch(`/api/objectives/corporate/${projectId}`)
      const data = await response.json()

      if (data.success) {
        setIterations(data.data.iterations || [])
        if (data.data.latestIteration) {
          setSelectedVersion(data.data.latestIteration.version)
        }
      }
    } catch (err) {
      console.error('Failed to fetch objectives:', err)
    } finally {
      setIsLoading(false)
    }
  }

  const generateObjectivesStream = async (skipCache = false) => {
    try {
      setIsGenerating(true)
      setError(null)
      setProgressMessage('Starting objectives generation...')
      setProgressPercent(0)

      const response = await fetch('/api/objectives/corporate/generate-stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId, format: selectedFormat, skipCache }),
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
                await fetchObjectives()
                setSelectedVersion(data.data.iteration.version)
                setShowFormatSelector(false)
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

  const saveObjectives = async () => {
    if (!currentIteration) return

    try {
      setIsSaving(true)
      setError(null)

      const response = await fetch(`/api/objectives/corporate/${projectId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          version: currentIteration.version,
          objectives,
        }),
      })

      const data = await response.json()

      if (data.success) {
        setSuccess('Objectives saved successfully')
        setTimeout(() => setSuccess(null), 5000)
      } else {
        setError(data.error || 'Failed to save objectives')
      }
    } catch (err) {
      setError('Failed to connect to server')
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      </div>
    )
  }

  const formatOptions = [
    {
      id: 'smart' as const,
      name: 'SMART Objectives',
      description: 'Specific, Measurable, Achievable, Relevant, Time-bound objectives',
      icon: '🎯',
      color: 'blue',
    },
    {
      id: 'bsc' as const,
      name: 'Balanced Scorecard',
      description: 'Objectives across Financial, Customer, Process, and Learning perspectives',
      icon: '📊',
      color: 'emerald',
    },
    {
      id: 'okr' as const,
      name: 'OKRs',
      description: 'Objectives and Key Results for quarterly goal tracking',
      icon: '🚀',
      color: 'purple',
    },
  ]

  return (
    <div className="space-y-6">
      {error && <Alert type="error" message={error} onClose={() => setError(null)} />}
      {success && <Alert type="success" message={success} onClose={() => setSuccess(null)} />}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Corporate Objectives</h3>
          <p className="text-sm text-gray-500">
            Strategic objectives derived from your strategy formulation
          </p>
        </div>
        <div className="flex gap-2">
          {objectives.length > 0 && (
            <>
              <Button
                variant="outline"
                onClick={() => setShowFormatSelector(true)}
                size="sm"
              >
                Change Format
              </Button>
              <Button
                variant="outline"
                onClick={() => generateObjectivesStream(true)}
                isLoading={isGenerating}
                size="sm"
              >
                Regenerate
              </Button>
              <Button
                onClick={saveObjectives}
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
      {iterations.length > 1 && !showFormatSelector && (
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

      {/* Format Selection or Empty State */}
      {showFormatSelector || objectives.length === 0 ? (
        <Card className="py-8">
          <div className="max-w-2xl mx-auto">
            <div className="text-center mb-8">
              <div className="w-16 h-16 bg-indigo-50 rounded-2xl flex items-center justify-center text-3xl mx-auto mb-4">
                🎯
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                Choose Objectives Format
              </h3>
              <p className="text-gray-600">
                Select the format that best fits your organization's goal-setting methodology
              </p>
            </div>

            {/* Format Options */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
              {formatOptions.map((format) => (
                <button
                  key={format.id}
                  onClick={() => setSelectedFormat(format.id)}
                  className={`p-4 rounded-xl border-2 text-left transition-all ${
                    selectedFormat === format.id
                      ? `border-${format.color}-500 bg-${format.color}-50 ring-2 ring-${format.color}-200`
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="text-3xl mb-2">{format.icon}</div>
                  <h4 className="font-semibold text-gray-900 mb-1">{format.name}</h4>
                  <p className="text-sm text-gray-600">{format.description}</p>
                  {selectedFormat === format.id && (
                    <div className={`mt-3 text-sm font-medium text-${format.color}-600 flex items-center gap-1`}>
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                      Selected
                    </div>
                  )}
                </button>
              ))}
            </div>

            {/* Generate Button */}
            <div className="text-center">
              <Button
                onClick={() => generateObjectivesStream()}
                isLoading={isGenerating}
                size="lg"
              >
                Generate {formatOptions.find(f => f.id === selectedFormat)?.name}
              </Button>
            </div>
          </div>
        </Card>
      ) : (
        /* Objectives Display based on format */
        <>
          {currentFormat === 'smart' && (
            <SmartObjectivesDisplay
              objectives={objectives as SmartObjective[]}
              onUpdate={(id, updates) => {
                if (!currentIteration) return
                const updated = (objectives as SmartObjective[]).map(obj =>
                  obj.id === id ? { ...obj, ...updates } : obj
                )
                setIterations(prev =>
                  prev.map(iter =>
                    iter.version === currentIteration.version
                      ? { ...iter, objectives: updated }
                      : iter
                  )
                )
              }}
            />
          )}
          {currentFormat === 'bsc' && (
            <BscObjectivesDisplay
              objectives={objectives as BscObjective[]}
              onUpdate={(id, updates) => {
                if (!currentIteration) return
                const updated = (objectives as BscObjective[]).map(obj =>
                  obj.id === id ? { ...obj, ...updates } : obj
                )
                setIterations(prev =>
                  prev.map(iter =>
                    iter.version === currentIteration.version
                      ? { ...iter, objectives: updated }
                      : iter
                  )
                )
              }}
            />
          )}
          {currentFormat === 'okr' && (
            <OkrObjectivesDisplay
              objectives={objectives as OkrObjective[]}
              onUpdate={(id, updates) => {
                if (!currentIteration) return
                const updated = (objectives as OkrObjective[]).map(obj =>
                  obj.id === id ? { ...obj, ...updates } : obj
                )
                setIterations(prev =>
                  prev.map(iter =>
                    iter.version === currentIteration.version
                      ? { ...iter, objectives: updated }
                      : iter
                  )
                )
              }}
            />
          )}
        </>
      )}
    </div>
  )
}

// ===================================
// SMART OBJECTIVES DISPLAY
// ===================================

function SmartObjectivesDisplay({
  objectives,
  onUpdate,
}: {
  objectives: SmartObjective[]
  onUpdate: (id: string, updates: Partial<SmartObjective>) => void
}) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-sm text-gray-500 mb-4">
        <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full font-medium">SMART Format</span>
        <span>{objectives.length} objectives</span>
      </div>
      {objectives.map((obj, index) => (
        <Card key={obj.id} className="bg-blue-50 border border-blue-200">
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold">
                {index + 1}
              </div>
              <div>
                <input
                  type="text"
                  value={obj.objective}
                  onChange={(e) => onUpdate(obj.id, { objective: e.target.value })}
                  className="text-lg font-bold text-gray-900 bg-transparent border-0 border-b border-transparent hover:border-gray-300 focus:border-blue-500 w-full"
                />
                <div className="flex items-center gap-2 mt-1 text-sm text-gray-500">
                  <span>Owner: {obj.owner}</span>
                  <span>|</span>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                    obj.priority === 'High' ? 'bg-red-100 text-red-700' :
                    obj.priority === 'Medium' ? 'bg-yellow-100 text-yellow-700' :
                    'bg-gray-100 text-gray-700'
                  }`}>
                    {obj.priority}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* SMART Components */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3 md:gap-4">
            {[
              { key: 'specific', label: 'Specific', icon: 'S', color: 'blue' },
              { key: 'measurable', label: 'Measurable', icon: 'M', color: 'green' },
              { key: 'achievable', label: 'Achievable', icon: 'A', color: 'purple' },
              { key: 'relevant', label: 'Relevant', icon: 'R', color: 'orange' },
              { key: 'timeBound', label: 'Time-bound', icon: 'T', color: 'red' },
            ].map((item) => (
              <div key={item.key} className="bg-white/60 rounded-lg p-3">
                <div className="flex items-center gap-2 mb-2">
                  <span className={`w-6 h-6 rounded bg-${item.color}-100 text-${item.color}-600 flex items-center justify-center text-xs font-bold`}>
                    {item.icon}
                  </span>
                  <span className="text-xs font-semibold text-gray-500 uppercase">{item.label}</span>
                </div>
                <textarea
                  value={(obj as any)[item.key]}
                  onChange={(e) => onUpdate(obj.id, { [item.key]: e.target.value })}
                  rows={2}
                  className="w-full text-sm text-gray-700 bg-transparent border border-transparent hover:border-gray-200 focus:border-blue-400 rounded p-1 resize-none"
                />
              </div>
            ))}
          </div>

          {/* Strategic Alignment */}
          <div className="mt-4 pt-4 border-t border-blue-200 text-sm text-gray-600">
            <span className="font-medium">Strategic Alignment:</span> {obj.strategicAlignment}
          </div>
        </Card>
      ))}
    </div>
  )
}

// ===================================
// BSC OBJECTIVES DISPLAY
// ===================================

function BscObjectivesDisplay({
  objectives,
  onUpdate,
}: {
  objectives: BscObjective[]
  onUpdate: (id: string, updates: Partial<BscObjective>) => void
}) {
  const categories = ['Financial', 'Customer', 'Internal Process', 'Learning & Growth'] as const
  const categoryConfig = {
    'Financial': { icon: '💰', color: 'green' },
    'Customer': { icon: '👥', color: 'blue' },
    'Internal Process': { icon: '⚙️', color: 'purple' },
    'Learning & Growth': { icon: '📚', color: 'orange' },
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-sm text-gray-500 mb-4">
        <span className="px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full font-medium">Balanced Scorecard Format</span>
        <span>{objectives.length} objectives</span>
      </div>

      {categories.map((category) => {
        const categoryObjectives = objectives.filter(obj => obj.category === category)
        if (categoryObjectives.length === 0) return null

        const config = categoryConfig[category]

        return (
          <div key={category}>
            <h4 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <span>{config.icon}</span>
              {category}
              <span className="text-sm font-normal text-gray-500">({categoryObjectives.length})</span>
            </h4>

            <div className="space-y-4">
              {categoryObjectives.map((obj) => (
                <Card key={obj.id} className={`bg-${config.color}-50 border border-${config.color}-200`}>
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <input
                        type="text"
                        value={obj.objective}
                        onChange={(e) => onUpdate(obj.id, { objective: e.target.value })}
                        className="text-lg font-bold text-gray-900 bg-transparent border-0 border-b border-transparent hover:border-gray-300 focus:border-blue-500 w-full"
                      />
                      <p className="text-sm text-gray-600 mt-1">{obj.description}</p>
                    </div>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      obj.priority === 'High' ? 'bg-red-100 text-red-700' :
                      obj.priority === 'Medium' ? 'bg-yellow-100 text-yellow-700' :
                      'bg-gray-100 text-gray-700'
                    }`}>
                      {obj.priority}
                    </span>
                  </div>

                  {/* KPIs */}
                  {obj.kpis && obj.kpis.length > 0 && (
                    <div className="mb-4">
                      <h5 className="text-sm font-medium text-gray-700 mb-2">Key Performance Indicators</h5>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {obj.kpis.map((kpi, kpiIndex) => (
                          <div key={kpiIndex} className="bg-white/60 rounded-lg p-3 border border-gray-200">
                            <p className="font-medium text-gray-900 text-sm mb-2">{kpi.name}</p>
                            <div className="space-y-1 text-xs text-gray-600">
                              <div className="flex justify-between">
                                <span>Baseline:</span>
                                <span className="font-medium">{kpi.baseline}</span>
                              </div>
                              <div className="flex justify-between">
                                <span>Target:</span>
                                <span className="font-medium text-green-600">{kpi.target}</span>
                              </div>
                              <div className="flex justify-between">
                                <span>Timeline:</span>
                                <span className="font-medium">{kpi.timeline}</span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between text-xs text-gray-500 pt-3 border-t border-gray-200">
                    <span>Owner: {obj.owner}</span>
                    <span className="text-blue-600">{obj.strategicAlignment}</span>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}

// ===================================
// OKR OBJECTIVES DISPLAY
// ===================================

function OkrObjectivesDisplay({
  objectives,
  onUpdate,
}: {
  objectives: OkrObjective[]
  onUpdate: (id: string, updates: Partial<OkrObjective>) => void
}) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-sm text-gray-500 mb-4">
        <span className="px-3 py-1 bg-purple-100 text-purple-700 rounded-full font-medium">OKR Format</span>
        <span>{objectives.length} objectives</span>
      </div>

      {objectives.map((obj, index) => (
        <Card key={obj.id} className="bg-purple-50 border border-purple-200">
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-purple-600 text-white flex items-center justify-center font-bold">
                O{index + 1}
              </div>
              <div>
                <input
                  type="text"
                  value={obj.objective}
                  onChange={(e) => onUpdate(obj.id, { objective: e.target.value })}
                  className="text-lg font-bold text-gray-900 bg-transparent border-0 border-b border-transparent hover:border-gray-300 focus:border-purple-500 w-full"
                />
                <p className="text-sm text-gray-600 mt-1">{obj.description}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-1 bg-purple-100 text-purple-700 rounded text-xs font-medium">
                {obj.quarter}
              </span>
              <span className={`px-2 py-1 rounded text-xs font-medium ${
                obj.priority === 'High' ? 'bg-red-100 text-red-700' :
                obj.priority === 'Medium' ? 'bg-yellow-100 text-yellow-700' :
                'bg-gray-100 text-gray-700'
              }`}>
                {obj.priority}
              </span>
            </div>
          </div>

          {/* Key Results */}
          <div className="space-y-3">
            <h5 className="text-sm font-semibold text-gray-700">Key Results</h5>
            {obj.keyResults.map((kr, krIndex) => (
              <div key={kr.id} className="bg-white/60 rounded-lg p-4 border border-purple-100">
                <div className="flex items-start gap-3">
                  <span className="w-8 h-8 rounded-lg bg-purple-100 text-purple-600 flex items-center justify-center text-sm font-bold flex-shrink-0">
                    KR{krIndex + 1}
                  </span>
                  <div className="flex-1">
                    <p className="font-medium text-gray-900 mb-2">{kr.result}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-4 text-sm">
                      <div>
                        <span className="text-gray-500">Baseline:</span>
                        <span className="ml-2 font-medium">{kr.baseline}</span>
                      </div>
                      <div>
                        <span className="text-gray-500">Target:</span>
                        <span className="ml-2 font-medium text-green-600">{kr.target}</span>
                      </div>
                      <div>
                        <span className="text-gray-500">Progress:</span>
                        <span className="ml-2 font-medium">{kr.progress}%</span>
                      </div>
                    </div>
                    {/* Progress bar */}
                    <div className="mt-2 w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-purple-600 h-2 rounded-full transition-all"
                        style={{ width: `${kr.progress}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between text-xs text-gray-500 pt-3 mt-4 border-t border-purple-200">
            <span>Owner: {obj.owner}</span>
            <span className="text-purple-600">{obj.strategicAlignment}</span>
          </div>
        </Card>
      ))}
    </div>
  )
}
