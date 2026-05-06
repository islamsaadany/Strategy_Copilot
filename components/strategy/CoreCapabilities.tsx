'use client'

import React, { useState, useEffect } from 'react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Alert } from '@/components/ui/Alert'

interface CoreCapabilitiesProps {
  projectId: string
}

interface CoreCapability {
  id: string
  name: string
  description: string
  keyMeasures: string[]
  keyTactics: string[]
  responsibleFunction: string
  responsibleFunctionNote?: string
  rationale: {
    strategiesEnabled: string[]
    weaknessesAddressed: string[]
  }
  selected?: boolean // For priority selection
}

interface CapabilitiesIteration {
  id: string
  version: number
  capabilities: CoreCapability[] | null
  createdAt: string
}

type ActiveSubTab = 'suggest' | 'measures'

export function CoreCapabilities({ projectId }: CoreCapabilitiesProps) {
  const [iterations, setIterations] = useState<CapabilitiesIteration[]>([])
  const [selectedVersion, setSelectedVersion] = useState<number | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isGenerating, setIsGenerating] = useState(false)
  const [isGeneratingMeasures, setIsGeneratingMeasures] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [editingCapability, setEditingCapability] = useState<string | null>(null)

  // Streaming progress state
  const [progressMessage, setProgressMessage] = useState<string>('')
  const [progressPercent, setProgressPercent] = useState<number>(0)

  // Two-step flow state
  const [activeSubTab, setActiveSubTab] = useState<ActiveSubTab>('suggest')
  const [hasSelectedPriorities, setHasSelectedPriorities] = useState(false)

  // Get the currently displayed iteration
  const currentIteration = selectedVersion !== null
    ? iterations.find(i => i.version === selectedVersion)
    : iterations[0]

  const capabilities = currentIteration?.capabilities || []
  const selectedCapabilities = capabilities.filter(c => c.selected)

  useEffect(() => {
    fetchCapabilities()
  }, [projectId])

  // Check if priorities have been selected
  useEffect(() => {
    setHasSelectedPriorities(selectedCapabilities.length > 0)
  }, [capabilities])

  const fetchCapabilities = async () => {
    try {
      setIsLoading(true)
      const response = await fetch(`/api/strategies/capabilities/${projectId}`)
      const data = await response.json()

      if (data.success) {
        setIterations(data.data.iterations || [])
        if (data.data.latestIteration) {
          setSelectedVersion(data.data.latestIteration.version)
        }
      }
    } catch (err) {
      console.error('Failed to fetch capabilities:', err)
    } finally {
      setIsLoading(false)
    }
  }

  const generateCapabilitiesStream = async (skipCache = false) => {
    try {
      setIsGenerating(true)
      setError(null)
      setProgressMessage('Starting generation...')
      setProgressPercent(0)

      const response = await fetch('/api/strategies/capabilities/generate-stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId, skipCache }),
      })

      if (!response.ok) {
        throw new Error('Failed to start generation')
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
                await fetchCapabilities()
                setSelectedVersion(data.data.iteration.version)
                setActiveSubTab('suggest') // Reset to suggest tab after generation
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

  const toggleCapabilitySelection = (capId: string) => {
    if (!currentIteration) return

    const updatedCapabilities = capabilities.map(cap =>
      cap.id === capId ? { ...cap, selected: !cap.selected } : cap
    )

    setIterations(prev =>
      prev.map(iter =>
        iter.version === currentIteration.version
          ? { ...iter, capabilities: updatedCapabilities }
          : iter
      )
    )
  }

  const generateMeasuresAndTactics = async () => {
    if (selectedCapabilities.length === 0) {
      setError('Please select at least one capability first')
      return
    }

    try {
      setIsGeneratingMeasures(true)
      setError(null)
      setProgressMessage('Generating measures and tactics for selected capabilities...')
      setProgressPercent(0)

      const response = await fetch('/api/strategies/capabilities/generate-measures', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId,
          selectedCapabilityIds: selectedCapabilities.map(c => c.id),
        }),
      })

      const data = await response.json()

      if (data.success) {
        setSuccess('Measures and tactics generated successfully')
        setTimeout(() => setSuccess(null), 5000)
        await fetchCapabilities()
      } else {
        setError(data.error || 'Failed to generate measures and tactics')
      }
    } catch (err) {
      setError('Failed to connect to server')
    } finally {
      setIsGeneratingMeasures(false)
      setProgressMessage('')
      setProgressPercent(0)
    }
  }

  const saveCapabilities = async () => {
    if (!currentIteration) return

    try {
      setIsSaving(true)
      setError(null)

      const response = await fetch(`/api/strategies/capabilities/${projectId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          version: currentIteration.version,
          capabilities,
        }),
      })

      const data = await response.json()

      if (data.success) {
        setSuccess('Capabilities saved successfully')
        setTimeout(() => setSuccess(null), 5000)
      } else {
        setError(data.error || 'Failed to save capabilities')
      }
    } catch (err) {
      setError('Failed to connect to server')
    } finally {
      setIsSaving(false)
    }
  }

  const updateCapability = (capId: string, updates: Partial<CoreCapability>) => {
    if (!currentIteration) return

    const updatedCapabilities = capabilities.map(cap =>
      cap.id === capId ? { ...cap, ...updates } : cap
    )

    setIterations(prev =>
      prev.map(iter =>
        iter.version === currentIteration.version
          ? { ...iter, capabilities: updatedCapabilities }
          : iter
      )
    )
  }

  const removeCapability = (capId: string) => {
    if (!currentIteration || capabilities.length <= 1) return

    const updatedCapabilities = capabilities.filter(cap => cap.id !== capId)

    setIterations(prev =>
      prev.map(iter =>
        iter.version === currentIteration.version
          ? { ...iter, capabilities: updatedCapabilities }
          : iter
      )
    )
  }

  const addCapability = () => {
    if (!currentIteration) return

    const newCapability: CoreCapability = {
      id: `cap_${Date.now()}`,
      name: 'New Core Capability',
      description: 'Describe the capability and its strategic importance',
      keyMeasures: [],
      keyTactics: [],
      responsibleFunction: '',
      rationale: {
        strategiesEnabled: [],
        weaknessesAddressed: [],
      },
      selected: false,
    }

    const updatedCapabilities = [...capabilities, newCapability]

    setIterations(prev =>
      prev.map(iter =>
        iter.version === currentIteration.version
          ? { ...iter, capabilities: updatedCapabilities }
          : iter
      )
    )

    setEditingCapability(newCapability.id)
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      </div>
    )
  }

  // Subtabs for the two-step flow
  const subTabs = [
    { id: 'suggest' as const, label: 'Suggest & Select', count: capabilities.length },
    { id: 'measures' as const, label: 'Measures & Tactics', count: selectedCapabilities.length, disabled: selectedCapabilities.length === 0 },
  ]

  return (
    <div className="space-y-6">
      {error && <Alert type="error" message={error} onClose={() => setError(null)} />}
      {success && <Alert type="success" message={success} onClose={() => setSuccess(null)} />}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Core Capabilities</h3>
          <p className="text-sm text-gray-500">
            Internal focus areas to build for strategic success
          </p>
        </div>
        <div className="flex gap-2">
          {capabilities.length > 0 && (
            <>
              <Button
                variant="outline"
                onClick={() => generateCapabilitiesStream(true)}
                isLoading={isGenerating}
                size="sm"
              >
                Regenerate
              </Button>
              <Button
                onClick={saveCapabilities}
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
      {(isGenerating || isGeneratingMeasures) && (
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
      {capabilities.length === 0 ? (
        <Card className="text-center py-16">
          <div className="max-w-md mx-auto">
            <div className="w-20 h-20 bg-indigo-50 rounded-2xl flex items-center justify-center text-4xl mx-auto mb-6">
              🎯
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              Generate Core Capabilities
            </h3>
            <p className="text-gray-600 mb-6">
              Based on your competitive discipline, directional strategies, and identified
              weaknesses, AI will recommend 3-5 core capabilities your organization should build.
            </p>
            <Button
              onClick={() => generateCapabilitiesStream()}
              isLoading={isGenerating}
              size="lg"
            >
              Generate Capabilities
            </Button>
          </div>
        </Card>
      ) : (
        <>
          {/* Subtab Navigation */}
          <div className="flex gap-2 border-b border-gray-200 pb-2">
            {subTabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => !tab.disabled && setActiveSubTab(tab.id)}
                disabled={tab.disabled}
                className={`
                  px-4 py-2 rounded-t-lg font-medium text-sm transition-all flex items-center gap-2
                  ${
                    activeSubTab === tab.id
                      ? 'bg-indigo-600 text-white'
                      : tab.disabled
                      ? 'bg-gray-50 text-gray-400 cursor-not-allowed'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }
                `}
              >
                {tab.label}
                <span className={`
                  px-2 py-0.5 rounded-full text-xs
                  ${activeSubTab === tab.id ? 'bg-indigo-500' : 'bg-gray-200'}
                `}>
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          {/* Tab Content */}
          {activeSubTab === 'suggest' && (
            <SuggestAndSelectTab
              capabilities={capabilities}
              onToggleSelection={toggleCapabilitySelection}
              onUpdate={updateCapability}
              onRemove={removeCapability}
              onAdd={addCapability}
              editingCapability={editingCapability}
              setEditingCapability={setEditingCapability}
              selectedCount={selectedCapabilities.length}
              onProceedToMeasures={() => {
                if (selectedCapabilities.length > 0) {
                  setActiveSubTab('measures')
                } else {
                  setError('Please select at least one capability to proceed')
                }
              }}
            />
          )}

          {activeSubTab === 'measures' && (
            <MeasuresAndTacticsTab
              capabilities={selectedCapabilities}
              allCapabilities={capabilities}
              onUpdate={updateCapability}
              isGenerating={isGeneratingMeasures}
              onGenerateMeasures={generateMeasuresAndTactics}
            />
          )}
        </>
      )}
    </div>
  )
}

// ===================================
// SUGGEST AND SELECT TAB
// ===================================

interface SuggestAndSelectTabProps {
  capabilities: CoreCapability[]
  onToggleSelection: (capId: string) => void
  onUpdate: (capId: string, updates: Partial<CoreCapability>) => void
  onRemove: (capId: string) => void
  onAdd: () => void
  editingCapability: string | null
  setEditingCapability: (id: string | null) => void
  selectedCount: number
  onProceedToMeasures: () => void
}

function SuggestAndSelectTab({
  capabilities,
  onToggleSelection,
  onUpdate,
  onRemove,
  onAdd,
  editingCapability,
  setEditingCapability,
  selectedCount,
  onProceedToMeasures,
}: SuggestAndSelectTabProps) {
  return (
    <div className="space-y-6">
      {/* Instructions */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
        <div className="flex items-start gap-3">
          <span className="text-xl">💡</span>
          <div>
            <p className="text-sm font-medium text-amber-900">Select Priority Capabilities</p>
            <p className="text-sm text-amber-700 mt-1">
              Review the suggested capabilities below. Select the ones that are most critical
              for your organization to develop. Then proceed to define key measures and tactics
              for your selected priorities.
            </p>
          </div>
        </div>
      </div>

      {/* Selection Summary */}
      <div className="flex items-center justify-between bg-gray-50 rounded-xl p-4">
        <div className="flex items-center gap-3">
          <span className="text-2xl font-bold text-indigo-600">{selectedCount}</span>
          <span className="text-gray-600">capabilities selected</span>
        </div>
        <Button
          onClick={onProceedToMeasures}
          disabled={selectedCount === 0}
          size="sm"
        >
          Proceed to Measures & Tactics →
        </Button>
      </div>

      {/* Capabilities grid */}
      <div className="grid grid-cols-1 gap-4">
        {capabilities.map((cap, index) => (
          <SuggestCapabilityCard
            key={cap.id}
            capability={cap}
            index={index}
            isEditing={editingCapability === cap.id}
            onEdit={() => setEditingCapability(cap.id)}
            onStopEditing={() => setEditingCapability(null)}
            onUpdate={(updates) => onUpdate(cap.id, updates)}
            onRemove={() => onRemove(cap.id)}
            onToggleSelection={() => onToggleSelection(cap.id)}
            canRemove={capabilities.length > 1}
          />
        ))}
      </div>

      {/* Add capability button */}
      {capabilities.length < 6 && (
        <button
          onClick={onAdd}
          className="w-full py-4 border-2 border-dashed border-gray-300 rounded-xl text-gray-500 hover:border-indigo-400 hover:text-indigo-600 transition-all flex items-center justify-center gap-2"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Add Capability
        </button>
      )}
    </div>
  )
}

// ===================================
// SUGGEST CAPABILITY CARD
// ===================================

interface SuggestCapabilityCardProps {
  capability: CoreCapability
  index: number
  isEditing: boolean
  onEdit: () => void
  onStopEditing: () => void
  onUpdate: (updates: Partial<CoreCapability>) => void
  onRemove: () => void
  onToggleSelection: () => void
  canRemove: boolean
}

function SuggestCapabilityCard({
  capability,
  index,
  isEditing,
  onEdit,
  onStopEditing,
  onUpdate,
  onRemove,
  onToggleSelection,
  canRemove,
}: SuggestCapabilityCardProps) {
  const colors = [
    { bg: 'bg-blue-50', border: 'border-blue-200', accent: 'text-blue-600', badge: 'bg-blue-600', selectedBg: 'bg-blue-100', selectedBorder: 'border-blue-400' },
    { bg: 'bg-emerald-50', border: 'border-emerald-200', accent: 'text-emerald-600', badge: 'bg-emerald-600', selectedBg: 'bg-emerald-100', selectedBorder: 'border-emerald-400' },
    { bg: 'bg-purple-50', border: 'border-purple-200', accent: 'text-purple-600', badge: 'bg-purple-600', selectedBg: 'bg-purple-100', selectedBorder: 'border-purple-400' },
    { bg: 'bg-amber-50', border: 'border-amber-200', accent: 'text-amber-600', badge: 'bg-amber-600', selectedBg: 'bg-amber-100', selectedBorder: 'border-amber-400' },
    { bg: 'bg-rose-50', border: 'border-rose-200', accent: 'text-rose-600', badge: 'bg-rose-600', selectedBg: 'bg-rose-100', selectedBorder: 'border-rose-400' },
  ]

  const color = colors[index % colors.length]
  const isSelected = capability.selected

  return (
    <div
      className={`
        rounded-xl border-2 p-5 relative group transition-all cursor-pointer
        ${isSelected ? `${color.selectedBg} ${color.selectedBorder} ring-2 ring-offset-2 ring-${color.accent.replace('text-', '')}` : `${color.bg} ${color.border} hover:${color.selectedBorder}`}
      `}
      onClick={() => onToggleSelection()}
    >
      {/* Selection checkbox */}
      <div className="absolute top-4 right-4 flex items-center gap-2">
        <div className={`
          w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all
          ${isSelected ? `${color.badge} border-transparent` : 'border-gray-300 bg-white'}
        `}>
          {isSelected && (
            <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
            </svg>
          )}
        </div>
        {canRemove && (
          <button
            onClick={(e) => { e.stopPropagation(); onRemove(); }}
            className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-red-500 transition-opacity"
            title="Remove capability"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>

      {/* Header */}
      <div className="flex items-start gap-4 mb-4 pr-16">
        <div className={`w-10 h-10 rounded-xl ${color.badge} text-white flex items-center justify-center font-bold text-lg flex-shrink-0`}>
          {index + 1}
        </div>
        <div className="flex-1">
          {isEditing ? (
            <input
              type="text"
              value={capability.name}
              onChange={e => { e.stopPropagation(); onUpdate({ name: e.target.value }); }}
              onBlur={onStopEditing}
              onClick={e => e.stopPropagation()}
              className="w-full text-xl font-bold text-gray-900 bg-white border rounded-lg px-3 py-1"
              autoFocus
            />
          ) : (
            <h4
              className={`text-xl font-bold text-gray-900 cursor-text hover:${color.accent}`}
              onClick={(e) => { e.stopPropagation(); onEdit(); }}
            >
              {capability.name}
            </h4>
          )}
          {capability.responsibleFunction && (
            <div className="flex items-center gap-2 mt-1">
              <span className="text-xs font-medium text-gray-500">Responsible:</span>
              <span className={`text-sm font-semibold ${color.accent}`}>
                {capability.responsibleFunction}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Description */}
      <div className="mb-4" onClick={e => e.stopPropagation()}>
        <textarea
          value={capability.description}
          onChange={e => onUpdate({ description: e.target.value })}
          className="w-full text-gray-700 bg-white/50 border border-gray-200 rounded-lg px-3 py-2 text-sm min-h-[60px] resize-none focus:border-indigo-300 focus:ring-2 focus:ring-indigo-100"
          placeholder="Describe the capability..."
        />
      </div>

      {/* Rationale */}
      <div className="bg-white/60 rounded-lg p-3">
        <h5 className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">
          Strategic Rationale
        </h5>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 text-sm">
          <div>
            <span className="text-gray-500 text-xs">Enables:</span>
            <div className="mt-1 flex flex-wrap gap-1">
              {capability.rationale.strategiesEnabled.map((strategy, idx) => (
                <span
                  key={idx}
                  className={`px-2 py-0.5 rounded-full text-xs ${color.bg} ${color.accent} font-medium`}
                >
                  {strategy}
                </span>
              ))}
            </div>
          </div>
          <div>
            <span className="text-gray-500 text-xs">Addresses:</span>
            <div className="mt-1 flex flex-wrap gap-1">
              {capability.rationale.weaknessesAddressed.map((weakness, idx) => (
                <span
                  key={idx}
                  className="px-2 py-0.5 rounded-full text-xs bg-gray-100 text-gray-600 font-medium"
                >
                  {weakness}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

// ===================================
// MEASURES AND TACTICS TAB
// ===================================

interface MeasuresAndTacticsTabProps {
  capabilities: CoreCapability[]
  allCapabilities: CoreCapability[]
  onUpdate: (capId: string, updates: Partial<CoreCapability>) => void
  isGenerating: boolean
  onGenerateMeasures: () => void
}

function MeasuresAndTacticsTab({
  capabilities,
  allCapabilities,
  onUpdate,
  isGenerating,
  onGenerateMeasures,
}: MeasuresAndTacticsTabProps) {
  const hasMeasuresOrTactics = capabilities.some(
    c => (c.keyMeasures && c.keyMeasures.length > 0) || (c.keyTactics && c.keyTactics.length > 0)
  )

  return (
    <div className="space-y-6">
      {/* Instructions */}
      <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-4">
        <div className="flex items-start gap-3">
          <span className="text-xl">📊</span>
          <div className="flex-1">
            <p className="text-sm font-medium text-indigo-900">Define Measures & Tactics</p>
            <p className="text-sm text-indigo-700 mt-1">
              For each selected capability, define key measures (how you'll track success)
              and key tactics (actions to build the capability).
            </p>
          </div>
          {!hasMeasuresOrTactics && (
            <Button
              onClick={onGenerateMeasures}
              isLoading={isGenerating}
              size="sm"
            >
              Generate AI Suggestions
            </Button>
          )}
        </div>
      </div>

      {/* Capabilities with measures/tactics */}
      <div className="grid grid-cols-1 gap-6">
        {capabilities.map((cap, index) => (
          <MeasuresTacticsCard
            key={cap.id}
            capability={cap}
            index={allCapabilities.findIndex(c => c.id === cap.id)}
            onUpdate={(updates) => onUpdate(cap.id, updates)}
          />
        ))}
      </div>
    </div>
  )
}

// ===================================
// MEASURES & TACTICS CARD
// ===================================

interface MeasuresTacticsCardProps {
  capability: CoreCapability
  index: number
  onUpdate: (updates: Partial<CoreCapability>) => void
}

function MeasuresTacticsCard({
  capability,
  index,
  onUpdate,
}: MeasuresTacticsCardProps) {
  const colors = [
    { bg: 'bg-blue-50', border: 'border-blue-200', accent: 'text-blue-600', badge: 'bg-blue-600' },
    { bg: 'bg-emerald-50', border: 'border-emerald-200', accent: 'text-emerald-600', badge: 'bg-emerald-600' },
    { bg: 'bg-purple-50', border: 'border-purple-200', accent: 'text-purple-600', badge: 'bg-purple-600' },
    { bg: 'bg-amber-50', border: 'border-amber-200', accent: 'text-amber-600', badge: 'bg-amber-600' },
    { bg: 'bg-rose-50', border: 'border-rose-200', accent: 'text-rose-600', badge: 'bg-rose-600' },
  ]

  const color = colors[index % colors.length]

  return (
    <Card className={`${color.bg} border ${color.border}`}>
      {/* Header */}
      <div className="flex items-start gap-4 mb-6">
        <div className={`w-10 h-10 rounded-xl ${color.badge} text-white flex items-center justify-center font-bold text-lg flex-shrink-0`}>
          {index + 1}
        </div>
        <div className="flex-1">
          <h4 className="text-xl font-bold text-gray-900">{capability.name}</h4>
          {capability.responsibleFunction && (
            <div className="flex items-center gap-2 mt-1">
              <span className="text-xs font-medium text-gray-500">Responsible:</span>
              <span className={`text-sm font-semibold ${color.accent}`}>
                {capability.responsibleFunction}
              </span>
            </div>
          )}
          <p className="text-sm text-gray-600 mt-2">{capability.description}</p>
        </div>
      </div>

      {/* Measures and Tactics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Key Measures */}
        <div className="bg-white/60 rounded-lg p-4">
          <h5 className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-3 flex items-center gap-2">
            <span className="w-5 h-5 rounded bg-green-100 text-green-600 flex items-center justify-center text-xs">📏</span>
            Key Measures
          </h5>
          <div className="space-y-2">
            {(capability.keyMeasures || []).map((measure, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full ${color.badge} flex-shrink-0`} />
                <input
                  type="text"
                  value={measure}
                  onChange={e => {
                    const newMeasures = [...(capability.keyMeasures || [])]
                    newMeasures[idx] = e.target.value
                    onUpdate({ keyMeasures: newMeasures })
                  }}
                  className="flex-1 text-sm text-gray-700 bg-white border border-gray-200 rounded px-2 py-1"
                />
                {(capability.keyMeasures || []).length > 1 && (
                  <button
                    onClick={() => {
                      const newMeasures = (capability.keyMeasures || []).filter((_, i) => i !== idx)
                      onUpdate({ keyMeasures: newMeasures })
                    }}
                    className="text-gray-400 hover:text-red-500"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                )}
              </div>
            ))}
            <button
              onClick={() => onUpdate({ keyMeasures: [...(capability.keyMeasures || []), ''] })}
              className="text-xs text-indigo-600 hover:text-indigo-800 mt-2"
            >
              + Add measure
            </button>
          </div>
        </div>

        {/* Key Tactics */}
        <div className="bg-white/60 rounded-lg p-4">
          <h5 className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-3 flex items-center gap-2">
            <span className="w-5 h-5 rounded bg-blue-100 text-blue-600 flex items-center justify-center text-xs">⚡</span>
            Key Tactics
          </h5>
          <div className="space-y-2">
            {(capability.keyTactics || []).map((tactic, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <span className="text-gray-400 flex-shrink-0">→</span>
                <input
                  type="text"
                  value={tactic}
                  onChange={e => {
                    const newTactics = [...(capability.keyTactics || [])]
                    newTactics[idx] = e.target.value
                    onUpdate({ keyTactics: newTactics })
                  }}
                  className="flex-1 text-sm text-gray-700 bg-white border border-gray-200 rounded px-2 py-1"
                />
                {(capability.keyTactics || []).length > 1 && (
                  <button
                    onClick={() => {
                      const newTactics = (capability.keyTactics || []).filter((_, i) => i !== idx)
                      onUpdate({ keyTactics: newTactics })
                    }}
                    className="text-gray-400 hover:text-red-500"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                )}
              </div>
            ))}
            <button
              onClick={() => onUpdate({ keyTactics: [...(capability.keyTactics || []), ''] })}
              className="text-xs text-indigo-600 hover:text-indigo-800 mt-2"
            >
              + Add tactic
            </button>
          </div>
        </div>
      </div>
    </Card>
  )
}
