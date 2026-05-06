'use client'

import React, { useState, useEffect } from 'react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Alert } from '@/components/ui/Alert'

interface FunctionalObjectivesProps {
  projectId: string
  companyFormat: 'smart' | 'bsc' | 'okr'
}

type ObjectiveFormat = 'smart' | 'bsc' | 'okr'

// Initiative source types
interface InitiativeSource {
  type: 'direction_tactic' | 'swot_strength' | 'swot_weakness' | 'competitive_strategy'
  reference: string
  sourceId?: string
}

// Initiative structure
interface FunctionalInitiative {
  id: string
  name: string
  description: string
  source: InitiativeSource
  priority: 'High' | 'Medium' | 'Low'
  timeline: string
  owner: string
}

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

interface DepartmentObjectives {
  departmentName: string
  objectives: SmartObjective[] | BscObjective[] | OkrObjective[]
  initiatives: FunctionalInitiative[]
}

interface FunctionalObjectivesData {
  [departmentId: string]: DepartmentObjectives
}

interface FunctionalObjectivesIteration {
  id: string
  version: number
  format: ObjectiveFormat
  functionalObjectives: FunctionalObjectivesData | null
  createdAt: string
}

interface Department {
  id: string
  name: string
  description?: string
}

export function FunctionalObjectives({ projectId, companyFormat }: FunctionalObjectivesProps) {
  const [iterations, setIterations] = useState<FunctionalObjectivesIteration[]>([])
  const [selectedVersion, setSelectedVersion] = useState<number | null>(null)
  const [departments, setDepartments] = useState<Department[]>([])
  const [selectedDepartment, setSelectedDepartment] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isGenerating, setIsGenerating] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  // Format selection - inherits from company objectives by default
  const [selectedFormat, setSelectedFormat] = useState<ObjectiveFormat>(companyFormat)
  const [showFormatSelector, setShowFormatSelector] = useState(false)

  // Streaming progress state
  const [progressMessage, setProgressMessage] = useState<string>('')
  const [progressPercent, setProgressPercent] = useState<number>(0)

  // Tooltip state for source info
  const [activeTooltip, setActiveTooltip] = useState<string | null>(null)

  const currentIteration = selectedVersion !== null
    ? iterations.find(i => i.version === selectedVersion)
    : iterations[0]

  const functionalObjectives = currentIteration?.functionalObjectives || {}
  const currentFormat = currentIteration?.format || selectedFormat

  useEffect(() => {
    fetchDepartments()
    fetchFunctionalObjectives()
  }, [projectId])

  useEffect(() => {
    // Select first department by default
    if (departments.length > 0 && !selectedDepartment) {
      setSelectedDepartment(departments[0].id)
    }
  }, [departments])

  const fetchDepartments = async () => {
    try {
      const response = await fetch(`/api/project-settings/${projectId}`)
      const data = await response.json()

      if (data.success && data.data?.settings?.departments) {
        setDepartments(data.data.settings.departments)
      }
    } catch (err) {
      console.error('Failed to fetch departments:', err)
    }
  }

  const fetchFunctionalObjectives = async () => {
    try {
      setIsLoading(true)
      const response = await fetch(`/api/objectives/functional/${projectId}`)
      const data = await response.json()

      if (data.success) {
        setIterations(data.data.iterations || [])
        if (data.data.latestIteration) {
          setSelectedVersion(data.data.latestIteration.version)
          if (data.data.latestIteration.format) {
            setSelectedFormat(data.data.latestIteration.format)
          }
        }
      }
    } catch (err) {
      console.error('Failed to fetch functional objectives:', err)
    } finally {
      setIsLoading(false)
    }
  }

  const generateFunctionalObjectivesStream = async (skipCache = false) => {
    if (departments.length === 0) {
      setError('No departments configured. Please add departments in project settings first.')
      return
    }

    try {
      setIsGenerating(true)
      setError(null)
      setProgressMessage('Starting functional objectives generation...')
      setProgressPercent(0)

      const response = await fetch('/api/objectives/functional/generate-stream', {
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
                await fetchFunctionalObjectives()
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

  const saveFunctionalObjectives = async () => {
    if (!currentIteration) return

    try {
      setIsSaving(true)
      setError(null)

      const response = await fetch(`/api/objectives/functional/${projectId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          version: currentIteration.version,
          functionalObjectives,
        }),
      })

      const data = await response.json()

      if (data.success) {
        setSuccess('Functional objectives saved successfully')
        setTimeout(() => setSuccess(null), 5000)
      } else {
        setError(data.error || 'Failed to save functional objectives')
      }
    } catch (err) {
      setError('Failed to connect to server')
    } finally {
      setIsSaving(false)
    }
  }

  const getSourceIcon = (type: InitiativeSource['type']) => {
    switch (type) {
      case 'direction_tactic':
        return '🎯'
      case 'swot_strength':
        return '💪'
      case 'swot_weakness':
        return '⚠️'
      case 'competitive_strategy':
        return '🏆'
      default:
        return '📌'
    }
  }

  const getSourceLabel = (type: InitiativeSource['type']) => {
    switch (type) {
      case 'direction_tactic':
        return 'Direction Tactic'
      case 'swot_strength':
        return 'SWOT Strength'
      case 'swot_weakness':
        return 'SWOT Weakness'
      case 'competitive_strategy':
        return 'Competitive Strategy'
      default:
        return 'Source'
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'High':
        return 'bg-red-100 text-red-800'
      case 'Medium':
        return 'bg-yellow-100 text-yellow-800'
      case 'Low':
        return 'bg-green-100 text-green-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      </div>
    )
  }

  if (departments.length === 0) {
    return (
      <Card className="py-12 text-center">
        <div className="w-16 h-16 bg-amber-50 rounded-2xl flex items-center justify-center text-3xl mx-auto mb-4">
          ⚙️
        </div>
        <h3 className="text-xl font-semibold text-gray-900 mb-2">No Departments Configured</h3>
        <p className="text-gray-600 mb-4">
          Please add departments in project settings before generating functional objectives.
        </p>
        <Button variant="outline" onClick={() => window.location.href = `/projects/${projectId}/settings`}>
          Go to Settings
        </Button>
      </Card>
    )
  }

  const currentDeptData = selectedDepartment ? functionalObjectives[selectedDepartment] : null

  const formatOptions = [
    { id: 'smart' as const, name: 'SMART', icon: '🎯' },
    { id: 'bsc' as const, name: 'BSC', icon: '📊' },
    { id: 'okr' as const, name: 'OKR', icon: '🚀' },
  ]

  return (
    <div className="space-y-6">
      {error && <Alert type="error" message={error} onClose={() => setError(null)} />}
      {success && <Alert type="success" message={success} onClose={() => setSuccess(null)} />}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Functional Objectives</h3>
          <p className="text-sm text-gray-500">
            Department-level objectives and Year 1 initiatives derived from company strategy
          </p>
        </div>
        <div className="flex gap-2">
          {Object.keys(functionalObjectives).length > 0 && (
            <>
              <Button
                variant="outline"
                onClick={() => generateFunctionalObjectivesStream(true)}
                isLoading={isGenerating}
                size="sm"
              >
                Regenerate
              </Button>
              <Button
                onClick={saveFunctionalObjectives}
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

      {/* Empty state or Format selector */}
      {Object.keys(functionalObjectives).length === 0 ? (
        <Card className="py-8">
          <div className="max-w-2xl mx-auto text-center">
            <div className="w-16 h-16 bg-indigo-50 rounded-2xl flex items-center justify-center text-3xl mx-auto mb-4">
              🏢
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              Generate Functional Objectives
            </h3>
            <p className="text-gray-600 mb-6">
              Create department-specific objectives and Year 1 initiatives based on company objectives,
              departmental SWOT analysis, and directional strategy tactics.
            </p>

            {/* Format Selection */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Select Objectives Format
              </label>
              <div className="flex justify-center gap-3">
                {formatOptions.map((option) => (
                  <button
                    key={option.id}
                    onClick={() => setSelectedFormat(option.id)}
                    className={`px-4 py-2 rounded-lg border-2 transition-all flex items-center gap-2 ${
                      selectedFormat === option.id
                        ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <span>{option.icon}</span>
                    {option.name}
                  </button>
                ))}
              </div>
              <p className="text-xs text-gray-500 mt-2">
                Using same format as company objectives is recommended
              </p>
            </div>

            <Button
              onClick={() => generateFunctionalObjectivesStream()}
              isLoading={isGenerating}
            >
              Generate Functional Objectives
            </Button>
          </div>
        </Card>
      ) : (
        <>
          {/* Department Tabs */}
          <div className="border-b border-gray-200">
            <nav className="flex space-x-4 overflow-x-auto">
              {departments.map((dept) => (
                <button
                  key={dept.id}
                  onClick={() => setSelectedDepartment(dept.id)}
                  className={`py-2 px-4 border-b-2 font-medium text-sm whitespace-nowrap transition-colors ${
                    selectedDepartment === dept.id
                      ? 'border-indigo-500 text-indigo-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  {dept.name}
                  {functionalObjectives[dept.id] && (
                    <span className="ml-2 bg-indigo-100 text-indigo-600 text-xs px-2 py-0.5 rounded-full">
                      {functionalObjectives[dept.id]?.objectives?.length || 0}
                    </span>
                  )}
                </button>
              ))}
            </nav>
          </div>

          {/* Department Content */}
          {currentDeptData ? (
            <div className="space-y-8">
              {/* Objectives Section */}
              <div>
                <h4 className="text-md font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <span className="w-8 h-8 bg-indigo-100 rounded-lg flex items-center justify-center text-lg">
                    🎯
                  </span>
                  Functional Objectives
                </h4>

                {currentFormat === 'smart' && (
                  <SmartObjectivesDisplay
                    objectives={currentDeptData.objectives as SmartObjective[]}
                  />
                )}
                {currentFormat === 'bsc' && (
                  <BscObjectivesDisplay
                    objectives={currentDeptData.objectives as BscObjective[]}
                  />
                )}
                {currentFormat === 'okr' && (
                  <OkrObjectivesDisplay
                    objectives={currentDeptData.objectives as OkrObjective[]}
                  />
                )}
              </div>

              {/* Initiatives Section */}
              <div>
                <h4 className="text-md font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <span className="w-8 h-8 bg-emerald-100 rounded-lg flex items-center justify-center text-lg">
                    🚀
                  </span>
                  Year 1 Initiatives
                </h4>

                <div className="grid gap-4">
                  {currentDeptData.initiatives?.map((initiative) => (
                    <Card key={initiative.id} className="p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <h5 className="font-semibold text-gray-900">{initiative.name}</h5>
                            <span className={`text-xs px-2 py-0.5 rounded-full ${getPriorityColor(initiative.priority)}`}>
                              {initiative.priority}
                            </span>
                          </div>
                          <p className="text-sm text-gray-600 mb-3">{initiative.description}</p>
                          <div className="flex items-center gap-4 text-xs text-gray-500">
                            <span>📅 {initiative.timeline}</span>
                            <span>👤 {initiative.owner}</span>
                          </div>
                        </div>

                        {/* Source Info Icon */}
                        <div className="relative">
                          <button
                            className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition-colors"
                            onMouseEnter={() => setActiveTooltip(initiative.id)}
                            onMouseLeave={() => setActiveTooltip(null)}
                            onClick={() => setActiveTooltip(activeTooltip === initiative.id ? null : initiative.id)}
                          >
                            <svg className="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                          </button>

                          {/* Tooltip */}
                          {activeTooltip === initiative.id && (
                            <div className="absolute right-0 top-10 z-10 w-72 bg-white border border-gray-200 rounded-lg shadow-lg p-3">
                              <div className="flex items-center gap-2 mb-2">
                                <span className="text-lg">{getSourceIcon(initiative.source.type)}</span>
                                <span className="text-sm font-medium text-gray-900">
                                  {getSourceLabel(initiative.source.type)}
                                </span>
                              </div>
                              <p className="text-xs text-gray-600 bg-gray-50 p-2 rounded">
                                "{initiative.source.reference}"
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    </Card>
                  ))}

                  {(!currentDeptData.initiatives || currentDeptData.initiatives.length === 0) && (
                    <div className="text-center py-8 text-gray-500">
                      No initiatives generated for this department yet.
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-12 text-gray-500">
              No objectives generated for this department yet.
            </div>
          )}
        </>
      )}
    </div>
  )
}

// SMART Objectives Display Component
function SmartObjectivesDisplay({ objectives }: { objectives: SmartObjective[] }) {
  if (!objectives || objectives.length === 0) {
    return <div className="text-gray-500 text-center py-4">No objectives available</div>
  }

  return (
    <div className="space-y-4">
      {objectives.map((obj, index) => (
        <Card key={obj.id} className="p-4">
          <div className="flex items-start gap-3">
            <span className="w-8 h-8 bg-blue-100 text-blue-700 rounded-lg flex items-center justify-center font-bold text-sm">
              {index + 1}
            </span>
            <div className="flex-1">
              <h5 className="font-semibold text-gray-900 mb-2">{obj.objective}</h5>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 text-xs">
                <div className="bg-gray-50 p-2 rounded">
                  <span className="font-medium text-gray-700">S:</span>
                  <span className="text-gray-600 ml-1">{obj.specific}</span>
                </div>
                <div className="bg-gray-50 p-2 rounded">
                  <span className="font-medium text-gray-700">M:</span>
                  <span className="text-gray-600 ml-1">{obj.measurable}</span>
                </div>
                <div className="bg-gray-50 p-2 rounded">
                  <span className="font-medium text-gray-700">A:</span>
                  <span className="text-gray-600 ml-1">{obj.achievable}</span>
                </div>
                <div className="bg-gray-50 p-2 rounded">
                  <span className="font-medium text-gray-700">R:</span>
                  <span className="text-gray-600 ml-1">{obj.relevant}</span>
                </div>
                <div className="bg-gray-50 p-2 rounded">
                  <span className="font-medium text-gray-700">T:</span>
                  <span className="text-gray-600 ml-1">{obj.timeBound}</span>
                </div>
              </div>
              <div className="mt-2 flex items-center gap-4 text-xs text-gray-500">
                <span>👤 {obj.owner}</span>
                <span className={`px-2 py-0.5 rounded-full ${
                  obj.priority === 'High' ? 'bg-red-100 text-red-700' :
                  obj.priority === 'Medium' ? 'bg-yellow-100 text-yellow-700' :
                  'bg-green-100 text-green-700'
                }`}>
                  {obj.priority}
                </span>
              </div>
            </div>
          </div>
        </Card>
      ))}
    </div>
  )
}

// BSC Objectives Display Component
function BscObjectivesDisplay({ objectives }: { objectives: BscObjective[] }) {
  if (!objectives || objectives.length === 0) {
    return <div className="text-gray-500 text-center py-4">No objectives available</div>
  }

  const perspectives = ['Financial', 'Customer', 'Internal Process', 'Learning & Growth'] as const
  const perspectiveColors = {
    'Financial': 'bg-emerald-50 border-emerald-200',
    'Customer': 'bg-blue-50 border-blue-200',
    'Internal Process': 'bg-purple-50 border-purple-200',
    'Learning & Growth': 'bg-amber-50 border-amber-200',
  }

  return (
    <div className="grid md:grid-cols-2 gap-4">
      {perspectives.map((perspective) => {
        const perspectiveObjectives = objectives.filter(o => o.category === perspective)
        return (
          <Card key={perspective} className={`p-4 border ${perspectiveColors[perspective]}`}>
            <h5 className="font-semibold text-gray-900 mb-3">{perspective}</h5>
            <div className="space-y-3">
              {perspectiveObjectives.map((obj) => (
                <div key={obj.id} className="bg-white p-3 rounded-lg border border-gray-100">
                  <p className="font-medium text-sm text-gray-900 mb-2">{obj.objective}</p>
                  {obj.kpis && obj.kpis.length > 0 && (
                    <div className="text-xs text-gray-600">
                      <span className="font-medium">KPIs:</span>
                      <ul className="mt-1 space-y-1">
                        {obj.kpis.map((kpi, i) => (
                          <li key={i}>• {kpi.name}: {kpi.target}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ))}
              {perspectiveObjectives.length === 0 && (
                <p className="text-xs text-gray-400">No objectives</p>
              )}
            </div>
          </Card>
        )
      })}
    </div>
  )
}

// OKR Objectives Display Component
function OkrObjectivesDisplay({ objectives }: { objectives: OkrObjective[] }) {
  if (!objectives || objectives.length === 0) {
    return <div className="text-gray-500 text-center py-4">No objectives available</div>
  }

  return (
    <div className="space-y-4">
      {objectives.map((obj, index) => (
        <Card key={obj.id} className="p-4">
          <div className="flex items-start gap-3">
            <span className="w-8 h-8 bg-purple-100 text-purple-700 rounded-lg flex items-center justify-center font-bold text-sm">
              O{index + 1}
            </span>
            <div className="flex-1">
              <h5 className="font-semibold text-gray-900 mb-2">{obj.objective}</h5>
              <p className="text-sm text-gray-600 mb-3">{obj.description}</p>

              {obj.keyResults && obj.keyResults.length > 0 && (
                <div className="space-y-2">
                  {obj.keyResults.map((kr, i) => (
                    <div key={kr.id} className="flex items-center gap-2 bg-gray-50 p-2 rounded">
                      <span className="text-xs font-medium text-gray-500">KR{i + 1}</span>
                      <span className="flex-1 text-sm text-gray-700">{kr.result}</span>
                      <span className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded">
                        Target: {kr.target}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-2 flex items-center gap-4 text-xs text-gray-500">
                <span>👤 {obj.owner}</span>
                <span>📅 {obj.quarter}</span>
              </div>
            </div>
          </div>
        </Card>
      ))}
    </div>
  )
}
