'use client'

import { useState } from 'react'

interface MergePromptModalProps {
  isOpen: boolean
  onClose: () => void
  analysisType: 'micro' | 'macro' | 'department'
  insightCount?: number
  onMerge: (mode: 'new_version' | 'update_current') => void
  isMerging?: boolean
}

const ANALYSIS_LABELS: Record<string, { name: string; description: string; color: string; bgColor: string }> = {
  micro: {
    name: "Porter's 5 Forces",
    description: 'competitive landscape insights',
    color: 'text-violet-700',
    bgColor: 'bg-violet-50',
  },
  macro: {
    name: 'DESTEP Analysis',
    description: 'macro-environment trends',
    color: 'text-cyan-700',
    bgColor: 'bg-cyan-50',
  },
  department: {
    name: 'Department Analysis',
    description: 'functional capabilities and gaps',
    color: 'text-orange-700',
    bgColor: 'bg-orange-50',
  },
}

export function MergePromptModal({
  isOpen,
  onClose,
  analysisType,
  insightCount,
  onMerge,
  isMerging = false,
}: MergePromptModalProps) {
  const [selectedMode, setSelectedMode] = useState<'new_version' | 'update_current'>('new_version')

  if (!isOpen) return null

  const label = ANALYSIS_LABELS[analysisType]

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />

      {/* Modal */}
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4 p-6 animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center gap-3 mb-4">
          <div className={`w-12 h-12 rounded-xl ${label.bgColor} flex items-center justify-center`}>
            <svg className={`w-6 h-6 ${label.color}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900">Update SWOT Analysis?</h3>
            <p className="text-sm text-slate-500">
              {label.name} generated{insightCount ? ` ${insightCount} insights` : ''}
            </p>
          </div>
        </div>

        {/* Description */}
        <p className="text-sm text-slate-600 mb-6 leading-relaxed">
          Your {label.name} has new {label.description} that can enrich your General SWOT analysis.
          How would you like to proceed?
        </p>

        {/* Options */}
        <div className="space-y-3 mb-6">
          <button
            onClick={() => setSelectedMode('new_version')}
            className={`w-full text-left p-4 rounded-xl border-2 transition-all ${
              selectedMode === 'new_version'
                ? 'border-indigo-500 bg-indigo-50'
                : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className="flex items-start gap-3">
              <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 mt-0.5 ${
                selectedMode === 'new_version' ? 'border-indigo-600' : 'border-slate-300'
              }`}>
                {selectedMode === 'new_version' && (
                  <div className="w-2.5 h-2.5 rounded-full bg-indigo-600" />
                )}
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">Create New Version</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Generate a new SWOT version that incorporates these insights. Your current version is preserved.
                </p>
              </div>
            </div>
          </button>

          <button
            onClick={() => setSelectedMode('update_current')}
            className={`w-full text-left p-4 rounded-xl border-2 transition-all ${
              selectedMode === 'update_current'
                ? 'border-indigo-500 bg-indigo-50'
                : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className="flex items-start gap-3">
              <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 mt-0.5 ${
                selectedMode === 'update_current' ? 'border-indigo-600' : 'border-slate-300'
              }`}>
                {selectedMode === 'update_current' && (
                  <div className="w-2.5 h-2.5 rounded-full bg-indigo-600" />
                )}
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">Update Current Version</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Regenerate the current SWOT version with these new insights. This replaces the current analysis.
                </p>
              </div>
            </div>
          </button>
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          <button
            onClick={onClose}
            disabled={isMerging}
            className="flex-1 py-3 text-slate-600 font-medium bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors disabled:opacity-50"
          >
            Not Now
          </button>
          <button
            onClick={() => onMerge(selectedMode)}
            disabled={isMerging}
            className="flex-1 py-3 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {isMerging ? (
              <>
                <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Merging...
              </>
            ) : (
              'Merge into SWOT'
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
