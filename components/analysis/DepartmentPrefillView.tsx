'use client'

import { useState } from 'react'
import { Check, X, Plus, Edit2, Loader2, AlertCircle, ChevronDown, ChevronUp } from 'lucide-react'

interface SwotItem {
  title: string
  description: string
  evidence?: string
  selected?: boolean
}

interface DepartmentPrefillViewProps {
  departmentName: string
  suggestedStrengths: SwotItem[]
  suggestedWeaknesses: SwotItem[]
  confidence: 'high' | 'medium' | 'low'
  reasoning: string
  isLoading?: boolean
  onAccept: (strengths: SwotItem[], weaknesses: SwotItem[]) => void
  onAdjust: () => void
  onAddMore: () => void
}

const CONFIDENCE_CONFIG = {
  high: {
    label: 'High Confidence',
    bgClass: 'bg-green-50',
    textClass: 'text-green-700',
    borderClass: 'border-green-200',
  },
  medium: {
    label: 'Medium Confidence',
    bgClass: 'bg-yellow-50',
    textClass: 'text-yellow-700',
    borderClass: 'border-yellow-200',
  },
  low: {
    label: 'Low Confidence',
    bgClass: 'bg-orange-50',
    textClass: 'text-orange-700',
    borderClass: 'border-orange-200',
  },
}

export function DepartmentPrefillView({
  departmentName,
  suggestedStrengths,
  suggestedWeaknesses,
  confidence,
  reasoning,
  isLoading = false,
  onAccept,
  onAdjust,
  onAddMore,
}: DepartmentPrefillViewProps) {
  const [selectedStrengths, setSelectedStrengths] = useState<SwotItem[]>(
    suggestedStrengths.map((s) => ({ ...s, selected: true }))
  )
  const [selectedWeaknesses, setSelectedWeaknesses] = useState<SwotItem[]>(
    suggestedWeaknesses.map((w) => ({ ...w, selected: true }))
  )
  const [showReasoning, setShowReasoning] = useState(false)

  const confidenceConfig = CONFIDENCE_CONFIG[confidence]

  const toggleStrength = (index: number) => {
    setSelectedStrengths((prev) =>
      prev.map((s, i) => (i === index ? { ...s, selected: !s.selected } : s))
    )
  }

  const toggleWeakness = (index: number) => {
    setSelectedWeaknesses((prev) =>
      prev.map((w, i) => (i === index ? { ...w, selected: !w.selected } : w))
    )
  }

  const handleAccept = () => {
    const acceptedStrengths = selectedStrengths.filter((s) => s.selected)
    const acceptedWeaknesses = selectedWeaknesses.filter((w) => w.selected)
    onAccept(acceptedStrengths, acceptedWeaknesses)
  }

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
        <p className="mt-4 text-gray-600">Analyzing SWOT for {departmentName}...</p>
      </div>
    )
  }

  const hasItems = suggestedStrengths.length > 0 || suggestedWeaknesses.length > 0

  if (!hasItems) {
    return (
      <div className="rounded-lg border border-gray-200 bg-gray-50 p-6 text-center">
        <AlertCircle className="mx-auto h-12 w-12 text-gray-400" />
        <h3 className="mt-4 font-medium text-gray-900">No Pre-fill Available</h3>
        <p className="mt-2 text-sm text-gray-600">
          No items from the General SWOT appear to be directly relevant to {departmentName}.
        </p>
        <button
          onClick={onAddMore}
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Add {departmentName} Items Manually
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header with confidence indicator */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">
            Pre-fill for {departmentName}
          </h3>
          <p className="text-sm text-gray-600">
            Based on your General SWOT, these items may be relevant
          </p>
        </div>
        <span
          className={`inline-flex items-center rounded-full px-3 py-1 text-sm font-medium ${confidenceConfig.bgClass} ${confidenceConfig.textClass}`}
        >
          {confidenceConfig.label}
        </span>
      </div>

      {/* AI reasoning (collapsible) */}
      <div className={`rounded-lg border ${confidenceConfig.borderClass} ${confidenceConfig.bgClass}`}>
        <button
          onClick={() => setShowReasoning(!showReasoning)}
          className="flex w-full items-center justify-between p-3"
        >
          <span className={`text-sm font-medium ${confidenceConfig.textClass}`}>
            AI Analysis
          </span>
          {showReasoning ? (
            <ChevronUp className="h-4 w-4 text-gray-500" />
          ) : (
            <ChevronDown className="h-4 w-4 text-gray-500" />
          )}
        </button>
        {showReasoning && (
          <div className="border-t border-gray-200 bg-white p-3">
            <p className="text-sm text-gray-600">{reasoning}</p>
          </div>
        )}
      </div>

      {/* Strengths section */}
      {selectedStrengths.length > 0 && (
        <div>
          <h4 className="mb-3 font-medium text-emerald-700">
            Suggested Strengths ({selectedStrengths.filter((s) => s.selected).length}/{selectedStrengths.length})
          </h4>
          <div className="space-y-2">
            {selectedStrengths.map((item, index) => (
              <div
                key={index}
                className={`rounded-lg border p-3 transition-all ${
                  item.selected
                    ? 'border-emerald-200 bg-emerald-50'
                    : 'border-gray-200 bg-gray-50 opacity-60'
                }`}
              >
                <div className="flex items-start gap-3">
                  <button
                    onClick={() => toggleStrength(index)}
                    className={`mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded border ${
                      item.selected
                        ? 'border-emerald-500 bg-emerald-500 text-white'
                        : 'border-gray-300 bg-white'
                    }`}
                  >
                    {item.selected && <Check className="h-3 w-3" />}
                  </button>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900">{item.title}</p>
                    <p className="mt-1 text-sm text-gray-600">{item.description}</p>
                    {item.evidence && (
                      <p className="mt-1 text-xs text-gray-500 italic">
                        {item.evidence}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Weaknesses section */}
      {selectedWeaknesses.length > 0 && (
        <div>
          <h4 className="mb-3 font-medium text-red-700">
            Suggested Weaknesses ({selectedWeaknesses.filter((w) => w.selected).length}/{selectedWeaknesses.length})
          </h4>
          <div className="space-y-2">
            {selectedWeaknesses.map((item, index) => (
              <div
                key={index}
                className={`rounded-lg border p-3 transition-all ${
                  item.selected
                    ? 'border-red-200 bg-red-50'
                    : 'border-gray-200 bg-gray-50 opacity-60'
                }`}
              >
                <div className="flex items-start gap-3">
                  <button
                    onClick={() => toggleWeakness(index)}
                    className={`mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded border ${
                      item.selected
                        ? 'border-red-500 bg-red-500 text-white'
                        : 'border-gray-300 bg-white'
                    }`}
                  >
                    {item.selected && <Check className="h-3 w-3" />}
                  </button>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900">{item.title}</p>
                    <p className="mt-1 text-sm text-gray-600">{item.description}</p>
                    {item.evidence && (
                      <p className="mt-1 text-xs text-gray-500 italic">
                        {item.evidence}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Action buttons */}
      <div className="flex items-center justify-between border-t pt-4">
        <p className="text-sm text-gray-500">
          Does this look right for {departmentName}?
        </p>
        <div className="flex items-center gap-3">
          <button
            onClick={onAdjust}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            <Edit2 className="h-4 w-4" />
            Adjust These
          </button>
          <button
            onClick={onAddMore}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            <Plus className="h-4 w-4" />
            Add More
          </button>
          <button
            onClick={handleAccept}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            <Check className="h-4 w-4" />
            Looks Good
          </button>
        </div>
      </div>
    </div>
  )
}
