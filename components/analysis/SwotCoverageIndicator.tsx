'use client'

import { Check, AlertCircle, Circle } from 'lucide-react'

interface CoverageStatus {
  strengths: 'ready' | 'partial' | 'missing'
  weaknesses: 'ready' | 'partial' | 'missing'
  opportunities: 'ready' | 'partial' | 'missing'
  threats: 'ready' | 'partial' | 'missing'
}

interface SwotCoverageIndicatorProps {
  coverage: CoverageStatus
  onStartSession?: (category: 'strengths' | 'weaknesses' | 'opportunities' | 'threats') => void
}

const CATEGORY_CONFIG = {
  strengths: { label: 'Strengths', shortLabel: 'S', color: 'emerald' },
  weaknesses: { label: 'Weaknesses', shortLabel: 'W', color: 'red' },
  opportunities: { label: 'Opportunities', shortLabel: 'O', color: 'blue' },
  threats: { label: 'Threats', shortLabel: 'T', color: 'amber' },
}

export function SwotCoverageIndicator({ coverage, onStartSession }: SwotCoverageIndicatorProps) {
  const categories = ['strengths', 'weaknesses', 'opportunities', 'threats'] as const

  const getStatusIcon = (status: 'ready' | 'partial' | 'missing') => {
    switch (status) {
      case 'ready':
        return <Check className="h-4 w-4 text-green-600" />
      case 'partial':
        return <AlertCircle className="h-4 w-4 text-yellow-500" />
      case 'missing':
        return <Circle className="h-4 w-4 text-gray-300" />
    }
  }

  const getStatusLabel = (status: 'ready' | 'partial' | 'missing') => {
    switch (status) {
      case 'ready':
        return 'Ready'
      case 'partial':
        return 'Partial'
      case 'missing':
        return 'Missing'
    }
  }

  const missingCategories = categories.filter((c) => coverage[c] === 'missing')
  const partialCategories = categories.filter((c) => coverage[c] === 'partial')

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4">
      <h4 className="font-medium text-gray-900 mb-3">SWOT Coverage</h4>

      {/* Visual indicator grid */}
      <div className="grid grid-cols-4 gap-2 mb-4">
        {categories.map((category) => {
          const config = CATEGORY_CONFIG[category]
          const status = coverage[category]
          const isClickable = status !== 'ready' && onStartSession

          return (
            <button
              key={category}
              onClick={() => isClickable && onStartSession?.(category)}
              disabled={!isClickable}
              className={`flex flex-col items-center justify-center rounded-lg p-3 transition-all ${
                status === 'ready'
                  ? 'bg-green-50 border border-green-200'
                  : status === 'partial'
                  ? 'bg-yellow-50 border border-yellow-200 hover:bg-yellow-100 cursor-pointer'
                  : 'bg-gray-50 border border-gray-200 hover:bg-gray-100 cursor-pointer'
              } ${!isClickable ? 'cursor-default' : ''}`}
            >
              <span
                className={`text-lg font-bold ${
                  status === 'ready'
                    ? 'text-green-700'
                    : status === 'partial'
                    ? 'text-yellow-700'
                    : 'text-gray-400'
                }`}
              >
                {config.shortLabel}
              </span>
              <div className="mt-1">{getStatusIcon(status)}</div>
              <span
                className={`mt-1 text-xs ${
                  status === 'ready'
                    ? 'text-green-600'
                    : status === 'partial'
                    ? 'text-yellow-600'
                    : 'text-gray-400'
                }`}
              >
                {getStatusLabel(status)}
              </span>
            </button>
          )
        })}
      </div>

      {/* Suggestion tip */}
      {(missingCategories.length > 0 || partialCategories.length > 0) && (
        <div className="rounded-lg bg-blue-50 border border-blue-200 px-3 py-2">
          <p className="text-sm text-blue-700">
            <span className="font-medium">Tip:</span>{' '}
            {missingCategories.length > 0
              ? `Complete ${missingCategories.map((c) => CATEGORY_CONFIG[c].label).join(', ')} discovery for comprehensive SWOT`
              : `Continue ${partialCategories.map((c) => CATEGORY_CONFIG[c].label).join(', ')} to improve coverage`}
          </p>
          {onStartSession && missingCategories.length > 0 && (
            <button
              onClick={() => onStartSession(missingCategories[0])}
              className="mt-2 text-sm font-medium text-blue-700 hover:underline"
            >
              Start {CATEGORY_CONFIG[missingCategories[0]].label} Session →
            </button>
          )}
        </div>
      )}

      {/* All ready message */}
      {missingCategories.length === 0 && partialCategories.length === 0 && (
        <div className="rounded-lg bg-green-50 border border-green-200 px-3 py-2">
          <p className="text-sm text-green-700 flex items-center gap-2">
            <Check className="h-4 w-4" />
            All categories have sufficient input for SWOT generation
          </p>
        </div>
      )}
    </div>
  )
}

// Compact inline version
export function SwotCoverageIndicatorCompact({ coverage }: { coverage: CoverageStatus }) {
  const categories = ['strengths', 'weaknesses', 'opportunities', 'threats'] as const
  const readyCount = categories.filter((c) => coverage[c] === 'ready').length

  return (
    <div className="flex items-center gap-2">
      <div className="flex gap-1">
        {categories.map((category) => {
          const status = coverage[category]
          return (
            <div
              key={category}
              className={`h-2 w-2 rounded-full ${
                status === 'ready'
                  ? 'bg-green-500'
                  : status === 'partial'
                  ? 'bg-yellow-500'
                  : 'bg-gray-300'
              }`}
              title={`${CATEGORY_CONFIG[category].label}: ${status}`}
            />
          )
        })}
      </div>
      <span className="text-xs text-gray-500">{readyCount}/4 ready</span>
    </div>
  )
}
