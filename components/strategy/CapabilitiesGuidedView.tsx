'use client'

import { useState, useEffect, useCallback } from 'react'

// ─── Types ──────────────────────────────────────────────────────────────────

interface CapabilityItem {
  id: string
  name: string
  description?: string
  type: string
  category: string
  rationale: string
  responsibleFunction?: string
  keyMeasures?: string[]
  keyTactics?: string[]
  keep?: boolean
}

type SubStep = 'suggest' | 'select' | 'measures'

interface CapabilitiesGuidedViewProps {
  projectId: string
}

// ─── Main Component ─────────────────────────────────────────────────────────

export function CapabilitiesGuidedView({ projectId }: CapabilitiesGuidedViewProps) {
  const [capabilities, setCapabilities] = useState<CapabilityItem[]>([])
  const [subStep, setSubStep] = useState<SubStep>('suggest')
  const [isLoading, setIsLoading] = useState(true)

  // Fetch from DB on mount
  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await fetch(`/api/strategies/capabilities/${projectId}`)
        const result = await response.json()
        if (result.success && result.data?.latestIteration?.capabilities) {
          const caps = result.data.latestIteration.capabilities as CapabilityItem[]
          if (caps.length > 0) {
            setCapabilities(caps)
          }
        }
      } catch (err) {
        console.error('Failed to fetch capabilities data:', err)
      } finally {
        setIsLoading(false)
      }
    }
    fetchData()
  }, [projectId])

  // Listen for copilot events
  const handleCopilotData = useCallback((event: Event) => {
    const detail = (event as CustomEvent).detail
    if (!detail) return

    if (detail.capabilities) setCapabilities(detail.capabilities)
    if (detail.subStep) setSubStep(detail.subStep)
    setIsLoading(false)
  }, [])

  useEffect(() => {
    window.addEventListener('copilot:capabilities-update', handleCopilotData)
    return () => window.removeEventListener('copilot:capabilities-update', handleCopilotData)
  }, [handleCopilotData])

  // Toggle keep/remove and broadcast to copilot
  const handleToggleCapability = (capId: string) => {
    setCapabilities(prev => {
      const updated = prev.map(c => {
        if (c.id !== capId) return c
        return { ...c, keep: c.keep === false ? true : false }
      })
      // Broadcast to copilot
      window.dispatchEvent(new CustomEvent('tab:capabilities-selection', {
        detail: { capabilities: updated },
      }))
      return updated
    })
  }

  if (isLoading && capabilities.length === 0) {
    return (
      <div className="flex items-center justify-center py-16">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600"></div>
      </div>
    )
  }

  if (capabilities.length === 0) {
    return (
      <EmptyState
        title="Core Capabilities"
        description="Your organizational capabilities will appear here once the Strategy Copilot generates them based on your strategic directions."
      />
    )
  }

  const groupedByType = {
    core: capabilities.filter(c => c.type === 'core'),
    internal_pillar: capabilities.filter(c => c.type === 'internal_pillar' || c.type === 'pillar'),
    cross_cutting: capabilities.filter(c => c.type === 'cross_cutting' || c.type === 'cross-cutting' || c.type === 'enabler'),
  }

  const typeLabels: Record<string, { label: string; desc: string }> = {
    core: { label: 'Core Capabilities', desc: 'Reactive — Gap Closing' },
    internal_pillar: { label: 'Internal Pillars', desc: 'Proactive — Transformation' },
    cross_cutting: { label: 'Cross-Cutting Enablers', desc: 'Support Layer' },
  }

  const keptCapabilities = capabilities.filter(c => c.keep !== false)
  const showMeasures = subStep === 'measures'
  const showSelection = subStep === 'select'

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Core Capabilities</h3>
          <p className="text-sm text-gray-500">
            {showMeasures
              ? `${keptCapabilities.length} capabilities with measures and tactics`
              : showSelection
              ? `Review and select capabilities — ${keptCapabilities.length} of ${capabilities.length} kept`
              : `${capabilities.length} capabilities suggested by Strategy Copilot`}
          </p>
        </div>
        <span className="text-xs font-semibold px-3 py-1 bg-indigo-100 text-indigo-700 rounded-full">
          {showMeasures ? 'With Measures' : showSelection ? 'Toggle to keep/remove' : 'AI Generated'}
        </span>
      </div>

      {/* Capability Groups */}
      {Object.entries(groupedByType).map(([type, caps]) => {
        if (caps.length === 0) return null
        const typeInfo = typeLabels[type] || { label: type, desc: '' }
        const displayCaps = showMeasures ? caps.filter(c => c.keep !== false) : caps

        if (displayCaps.length === 0) return null

        return (
          <div key={type}>
            <div className="flex items-center gap-2 mb-3">
              <h4 className="text-sm font-bold text-gray-700 uppercase tracking-wider">{typeInfo.label}</h4>
              {typeInfo.desc && (
                <span className="text-xs text-gray-400">({typeInfo.desc})</span>
              )}
            </div>
            <div className="space-y-3">
              {displayCaps.map(cap => (
                <CapabilityCard
                  key={cap.id}
                  capability={cap}
                  showMeasures={showMeasures}
                  showSelection={showSelection}
                  onToggle={handleToggleCapability}
                />
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}

// ─── Capability Card ────────────────────────────────────────────────────────

function CapabilityCard({
  capability,
  showMeasures,
  showSelection,
  onToggle,
}: {
  capability: CapabilityItem
  showMeasures: boolean
  showSelection: boolean
  onToggle: (id: string) => void
}) {
  const isRemoved = capability.keep === false

  return (
    <div className={`bg-white rounded-lg border p-5 transition-all ${
      isRemoved ? 'border-gray-200 opacity-60' : 'border-gray-200'
    }`}>
      <div className="flex items-start justify-between mb-2">
        <div className="flex items-center gap-2">
          <h5 className={`text-base font-semibold ${isRemoved ? 'text-gray-400 line-through' : 'text-gray-900'}`}>
            {capability.name}
          </h5>
          {showSelection && (
            <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
              isRemoved ? 'bg-red-100 text-red-600' : 'bg-emerald-100 text-emerald-600'
            }`}>
              {isRemoved ? 'Removed' : 'Kept'}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 flex-shrink-0 ml-2">
          <span className="text-xs font-medium text-gray-400 bg-gray-100 rounded px-2 py-0.5">
            {capability.category}
          </span>
          {showSelection && (
            <button
              onClick={() => onToggle(capability.id)}
              className={`px-3 py-1 text-xs font-semibold rounded-full transition-colors ${
                isRemoved
                  ? 'bg-gray-200 text-gray-500 hover:bg-indigo-100 hover:text-indigo-600'
                  : 'bg-emerald-100 text-emerald-700 hover:bg-red-100 hover:text-red-600'
              }`}
            >
              {isRemoved ? 'Restore' : 'Keep'}
            </button>
          )}
        </div>
      </div>

      {!isRemoved && (
        <>
          <p className="text-sm text-gray-600 mb-3">{capability.rationale}</p>

          {capability.responsibleFunction && (
            <p className="text-xs text-gray-500 mb-2">
              <span className="font-semibold">Owner:</span> {capability.responsibleFunction}
            </p>
          )}

          {showMeasures && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3 pt-3 border-t border-gray-100">
              {capability.keyMeasures && capability.keyMeasures.length > 0 && (
                <div>
                  <p className="text-xs font-bold text-emerald-700 mb-1">Key Measures</p>
                  {capability.keyMeasures.map((m, i) => (
                    <p key={i} className="text-sm text-gray-600 leading-relaxed">&bull; {m}</p>
                  ))}
                </div>
              )}
              {capability.keyTactics && capability.keyTactics.length > 0 && (
                <div>
                  <p className="text-xs font-bold text-blue-700 mb-1">Key Tactics</p>
                  {capability.keyTactics.map((t, i) => (
                    <p key={i} className="text-sm text-gray-600 leading-relaxed">&bull; {t}</p>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  )
}

// ─── Empty State ────────────────────────────────────────────────────────────

function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center mb-4">
        <svg className="w-8 h-8 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
        </svg>
      </div>
      <h4 className="text-base font-semibold text-gray-800 mb-1">{title}</h4>
      <p className="text-sm text-gray-500 max-w-sm">{description}</p>
    </div>
  )
}
