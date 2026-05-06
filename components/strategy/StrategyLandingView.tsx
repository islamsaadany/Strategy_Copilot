'use client'

import { useState } from 'react'

interface StrategyLandingViewProps {
  onSelectMode: (mode: 'guided' | 'expert', subMode?: 'pillars' | 'expert', expertSubMode?: 'ai' | 'manual') => void
  hasExistingData?: boolean
  onViewResults?: () => void
}

const PILLARS_FLOW = [
  { id: 'competitive', label: 'Competitive Focus' },
  { id: 'pillars', label: 'Pillars' },
  { id: 'years', label: 'Year Allocation' },
  { id: 'tactics', label: 'Tactics' },
  { id: 'review', label: 'Review' },
]

const EXPERT_FLOW = [
  { id: 'corporate', label: 'Portfolio' },
  { id: 'competitive', label: 'Competitive' },
  { id: 'directional', label: 'Directional' },
  { id: 'capabilities', label: 'Capabilities' },
]

export function StrategyLandingView({ onSelectMode, hasExistingData, onViewResults }: StrategyLandingViewProps) {
  const [hoveredMode, setHoveredMode] = useState<'pillars' | 'expert' | null>(null)
  const [hoveredPhase, setHoveredPhase] = useState<string | null>(null)

  // Which flow to show in stepper: pillars when hovering guided, expert when hovering expert, pillars by default
  const activeFlow = hoveredMode === 'expert' ? EXPERT_FLOW : PILLARS_FLOW
  const flowLabel = hoveredMode === 'expert' ? 'Expert Flow — Full Academic Framework' : 'Guided Flow — Strategic Pillars'

  return (
    <div className="min-h-[calc(100vh-4rem)] flex flex-col items-center justify-center p-8">
      <div className="max-w-3xl w-full">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl mb-4 shadow-lg">
            <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
            </svg>
          </div>
          <h1 className="text-3xl font-bold text-slate-900 mb-2">Strategy Selection</h1>
          <p className="text-slate-600">
            Define your strategic direction based on your situational analysis
          </p>
        </div>

        {/* Dynamic Flow Stepper */}
        <div className="bg-gradient-to-br from-indigo-50 via-white to-purple-50 rounded-2xl p-5 mb-8 border border-indigo-100">
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm font-bold text-slate-700 transition-all duration-200">{flowLabel}</p>
            <div className="flex items-center gap-1 text-[10px] font-semibold text-slate-400">
              <span className="w-2 h-2 rounded-full bg-indigo-600" />
              {activeFlow.length} steps
            </div>
          </div>

          {/* Horizontal stepper */}
          <div className="flex items-center justify-between">
            {activeFlow.map((phase, idx) => (
              <div key={phase.id} className="flex items-center flex-1 last:flex-none">
                <div className="relative flex flex-col items-center">
                  <div className="w-9 h-9 rounded-full flex items-center justify-center text-[10px] font-bold bg-indigo-600 text-white shadow-md shadow-indigo-200">
                    {idx + 1}
                  </div>
                  <div className="mt-1.5 text-center leading-tight">
                    <span className="block text-[11px] font-semibold text-indigo-700 whitespace-nowrap">
                      {phase.label}
                    </span>
                  </div>
                </div>

                {idx < activeFlow.length - 1 && (
                  <div className="flex-1 h-[2px] mx-1.5 bg-slate-200 relative top-[-10px]" />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* View Results Banner (if existing data) */}
        {hasExistingData && onViewResults && (
          <div className="mb-8 p-4 bg-emerald-50 border border-emerald-200 rounded-xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center">
                  <svg className="w-5 h-5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div>
                  <p className="font-semibold text-emerald-900">You already have strategy data</p>
                  <p className="text-sm text-emerald-700">View your results or start fresh below</p>
                </div>
              </div>
              <button
                onClick={onViewResults}
                className="px-5 py-2.5 bg-emerald-600 text-white font-medium rounded-xl hover:bg-emerald-700 transition-colors shadow-sm"
              >
                View Results
              </button>
            </div>
          </div>
        )}

        {/* Mode Selection Cards */}
        <div className="grid md:grid-cols-2 gap-5 mb-8">
          {/* Guided Mode (Pillars) */}
          <button
            onClick={() => onSelectMode('guided', 'pillars')}
            onMouseEnter={() => setHoveredMode('pillars')}
            onMouseLeave={() => setHoveredMode(null)}
            className={`relative text-left p-6 rounded-2xl border-2 transition-all duration-200 ${
              hoveredMode === 'pillars'
                ? 'border-indigo-500 bg-indigo-50 shadow-xl scale-[1.02]'
                : 'border-slate-200 bg-white hover:border-indigo-300 hover:shadow-md'
            }`}
          >
            {/* Recommended Badge */}
            <div className="absolute -top-3 left-6">
              <span className="px-3 py-1 bg-indigo-600 text-white text-xs font-bold rounded-full shadow-sm">
                Recommended
              </span>
            </div>

            <div className={`w-14 h-14 rounded-xl flex items-center justify-center mb-4 transition-colors ${
              hoveredMode === 'pillars' ? 'bg-indigo-600' : 'bg-indigo-100'
            }`}>
              <svg className={`w-7 h-7 ${hoveredMode === 'pillars' ? 'text-white' : 'text-indigo-600'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
              </svg>
            </div>

            <h3 className="text-xl font-bold text-slate-900 mb-2">Guided Mode</h3>
            <p className="text-slate-500 text-sm mb-4">
              AI generates strategic pillars from your SWOT and Foundation, producing a clear 3-year roadmap with actionable tactics.
            </p>

            <ul className="space-y-2.5 mb-6">
              {[
                'AI-generated 4-7 strategic pillars',
                'Simplified competitive discipline focus',
                '3-year roadmap with tactical actions',
                'Automatic coherence check',
              ].map((item, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <span className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${
                    hoveredMode === 'pillars' ? 'bg-indigo-500 text-white' : 'bg-slate-200 text-slate-500'
                  }`}>
                    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  </span>
                  <span className="text-sm text-slate-600">{item}</span>
                </li>
              ))}
            </ul>

            <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold mb-4 ${
              hoveredMode === 'pillars'
                ? 'bg-indigo-100 text-indigo-700'
                : 'bg-slate-100 text-slate-500'
            }`}>
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              ~15 minutes
            </div>

            <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
              <span className="text-indigo-600 font-semibold text-sm">Start Guided</span>
              <svg className={`w-4 h-4 text-indigo-600 transition-transform ${hoveredMode === 'pillars' ? 'translate-x-1' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
              </svg>
            </div>
          </button>

          {/* Expert Mode (Full Framework) */}
          <div
            onMouseEnter={() => setHoveredMode('expert')}
            onMouseLeave={() => setHoveredMode(null)}
            className={`relative text-left p-6 rounded-2xl border-2 transition-all duration-200 ${
              hoveredMode === 'expert'
                ? 'border-slate-500 bg-slate-50 shadow-xl scale-[1.02]'
                : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-md'
            }`}
          >
            <div className={`w-14 h-14 rounded-xl flex items-center justify-center mb-4 transition-colors ${
              hoveredMode === 'expert' ? 'bg-slate-700' : 'bg-slate-100'
            }`}>
              <svg className={`w-7 h-7 ${hoveredMode === 'expert' ? 'text-white' : 'text-slate-600'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
              </svg>
            </div>

            <h3 className="text-xl font-bold text-slate-900 mb-2">Expert Mode</h3>
            <p className="text-slate-500 text-sm mb-4">
              Full academic framework with IFE/EFE matrices, competitive scoring, directional strategies, and capabilities analysis.
            </p>

            <ul className="space-y-2.5 mb-6">
              {[
                'Complete portfolio analysis (IFE/EFE → IE Matrix)',
                'Detailed competitive assessment & scoring',
                'Directional strategy with year roadmap',
                'Capabilities framework with measures',
              ].map((item, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <span className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${
                    hoveredMode === 'expert' ? 'bg-slate-600 text-white' : 'bg-slate-200 text-slate-500'
                  }`}>
                    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  </span>
                  <span className="text-sm text-slate-600">{item}</span>
                </li>
              ))}
            </ul>

            <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold mb-4 ${
              hoveredMode === 'expert'
                ? 'bg-slate-200 text-slate-700'
                : 'bg-slate-100 text-slate-500'
            }`}>
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              Full framework
            </div>

            {/* Two sub-buttons for Expert mode */}
            <div className="flex gap-3 pt-3 border-t border-slate-100">
              <button
                onClick={() => onSelectMode('guided', 'expert', 'ai')}
                className={`flex-1 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                  hoveredMode === 'expert'
                    ? 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm'
                    : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                }`}
              >
                <div className="flex items-center justify-center gap-1.5">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
                  </svg>
                  Generate with AI
                </div>
              </button>
              <button
                onClick={() => onSelectMode('expert', 'expert', 'manual')}
                className={`flex-1 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                  hoveredMode === 'expert'
                    ? 'bg-slate-200 text-slate-800 hover:bg-slate-300'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <div className="flex items-center justify-center gap-1.5">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                  Build Manually
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* Help Text */}
        <p className="text-center text-sm text-slate-500">
          Not sure? <span className="font-medium text-indigo-600">Guided Mode</span> generates strategic pillars directly from your analysis — ideal for most users
        </p>
      </div>
    </div>
  )
}
