'use client'

import { useState } from 'react'

interface VersionInfo {
  id: string
  version: number
  createdAt: string
  itemCounts?: {
    strengths: number
    weaknesses: number
    opportunities?: number
    threats?: number
  }
}

interface SwotVersionHistoryProps {
  versions: VersionInfo[]
  selectedIndex: number
  onSelect: (index: number) => void
  type: 'general' | 'department'
  isCompact?: boolean
}

export function SwotVersionHistory({
  versions,
  selectedIndex,
  onSelect,
  type,
  isCompact = false,
}: SwotVersionHistoryProps) {
  const [isExpanded, setIsExpanded] = useState(false)

  if (versions.length === 0) {
    return null
  }

  const selectedVersion = versions[selectedIndex]
  const isLatest = selectedIndex === versions.length - 1

  // Format date to be more readable
  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  // Compact mode - just version pills
  if (isCompact && versions.length > 1) {
    return (
      <div className="flex gap-2 overflow-x-auto pb-2">
        {versions.map((version, index) => (
          <button
            key={version.id}
            onClick={() => onSelect(index)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap transition-colors ${
              index === selectedIndex
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
            title={formatDate(version.createdAt)}
          >
            v{version.version} {index === versions.length - 1 ? '(Latest)' : ''}
          </button>
        ))}
      </div>
    )
  }

  // Single version display
  if (versions.length === 1) {
    return (
      <p className="text-sm text-slate-500">
        Version {selectedVersion?.version} - Generated {formatDate(selectedVersion?.createdAt || '')}
      </p>
    )
  }

  // Expanded version history panel
  return (
    <div className="relative">
      {/* Current Version Button */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-lg bg-slate-100 hover:bg-slate-200 transition-colors"
      >
        <svg className="w-4 h-4 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <span>
          Version {selectedVersion?.version}
          {isLatest && <span className="ml-1 text-indigo-600">(Latest)</span>}
        </span>
        <svg
          className={`w-4 h-4 text-slate-500 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Dropdown Panel */}
      {isExpanded && (
        <div className="absolute z-20 mt-2 w-80 bg-white rounded-xl border border-slate-200 shadow-lg">
          <div className="p-3 border-b border-slate-200">
            <h4 className="text-sm font-semibold text-slate-900">Version History</h4>
            <p className="text-xs text-slate-500 mt-0.5">
              {versions.length} version{versions.length > 1 ? 's' : ''} available
            </p>
          </div>
          <div className="max-h-64 overflow-y-auto">
            {versions.slice().reverse().map((version, reversedIndex) => {
              const actualIndex = versions.length - 1 - reversedIndex
              const isSelected = actualIndex === selectedIndex
              const isLatestVersion = actualIndex === versions.length - 1

              return (
                <button
                  key={version.id}
                  onClick={() => {
                    onSelect(actualIndex)
                    setIsExpanded(false)
                  }}
                  className={`w-full px-3 py-2.5 text-left hover:bg-slate-50 transition-colors ${
                    isSelected ? 'bg-indigo-50' : ''
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {isSelected && (
                        <svg className="w-4 h-4 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                      )}
                      <span className={`text-sm font-medium ${isSelected ? 'text-indigo-600' : 'text-slate-900'}`}>
                        Version {version.version}
                      </span>
                      {isLatestVersion && (
                        <span className="px-1.5 py-0.5 text-[10px] font-medium bg-indigo-100 text-indigo-700 rounded">
                          Latest
                        </span>
                      )}
                    </div>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5 ml-6">
                    {formatDate(version.createdAt)}
                  </p>
                  {version.itemCounts && (
                    <div className="flex gap-2 mt-1 ml-6">
                      {type === 'general' ? (
                        <>
                          <span className="text-[10px] text-emerald-600">S: {version.itemCounts.strengths}</span>
                          <span className="text-[10px] text-rose-600">W: {version.itemCounts.weaknesses}</span>
                          <span className="text-[10px] text-indigo-600">O: {version.itemCounts.opportunities}</span>
                          <span className="text-[10px] text-amber-600">T: {version.itemCounts.threats}</span>
                        </>
                      ) : (
                        <>
                          <span className="text-[10px] text-emerald-600">S: {version.itemCounts.strengths}</span>
                          <span className="text-[10px] text-rose-600">W: {version.itemCounts.weaknesses}</span>
                        </>
                      )}
                    </div>
                  )}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
