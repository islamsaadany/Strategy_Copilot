'use client'

import { useState } from 'react'

interface AnalysisLandingViewProps {
  onSelectMode: (mode: 'guided' | 'expert') => void
  hasExistingSwot?: boolean
  onViewResults?: () => void
}

// Compact horizontal flow phases — 2-line labels
const FLOW_PHASES = [
  {
    id: 'swot',
    line1: 'SWOT',
    line2: 'Analysis',
    tooltip: 'Strengths, Weaknesses, Opportunities & Threats — 4 guided question sets',
    type: 'required' as const,
  },
  {
    id: 'micro',
    line1: 'Micro',
    line2: 'Analysis',
    tooltip: "Porter's 5 Forces — 5 questions on competitive landscape",
    type: 'recommended' as const,
  },
  {
    id: 'macro',
    line1: 'Macro',
    line2: 'Analysis',
    tooltip: 'DESTEP — 6 questions on external environment',
    type: 'recommended' as const,
  },
  {
    id: 'functional',
    line1: 'Functional',
    line2: 'Analysis',
    tooltip: 'Per-department strengths & weaknesses analysis',
    type: 'optional' as const,
  },
  {
    id: 'documents',
    line1: 'Reports &',
    line2: 'Documents',
    tooltip: 'Upload strategic docs for richer AI analysis',
    type: 'optional' as const,
  },
  {
    id: 'generate',
    line1: 'Final',
    line2: 'Outcome',
    tooltip: 'AI generates your Situational Analysis from all inputs',
    type: 'required' as const,
  },
]

export function AnalysisLandingView({ onSelectMode, hasExistingSwot, onViewResults }: AnalysisLandingViewProps) {
  const [hoveredMode, setHoveredMode] = useState<'guided' | 'expert' | null>(null)
  const [hoveredPhase, setHoveredPhase] = useState<string | null>(null)

  return (
    <div className="min-h-[calc(100vh-4rem)] flex flex-col items-center justify-center p-8">
      <div className="max-w-3xl w-full">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl mb-4 shadow-lg">
            <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
          </div>
          <h1 className="text-3xl font-bold text-slate-900 mb-2">Situational Analysis</h1>
          <p className="text-slate-600">
            Understand your organization's position through SWOT analysis
          </p>
        </div>

        {/* Horizontal Flow Stepper */}
        <div className="bg-gradient-to-br from-indigo-50 via-white to-purple-50 rounded-2xl p-5 mb-8 border border-indigo-100">
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm font-bold text-slate-700">The Flow</p>
            <div className="flex items-center gap-3 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-indigo-600" /> Required</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-violet-500" /> Recommended</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full border border-dashed border-slate-400" /> Optional</span>
            </div>
          </div>

          {/* Horizontal stepper */}
          <div className="flex items-center justify-between">
            {FLOW_PHASES.map((phase, idx) => (
              <div key={phase.id} className="flex items-center flex-1 last:flex-none">
                {/* Phase node */}
                <div
                  className="relative flex flex-col items-center group"
                  onMouseEnter={() => setHoveredPhase(phase.id)}
                  onMouseLeave={() => setHoveredPhase(null)}
                >
                  <div
                    className={`w-9 h-9 rounded-full flex items-center justify-center text-[10px] font-bold transition-all cursor-default ${
                      phase.type === 'required'
                        ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200'
                        : phase.type === 'recommended'
                        ? 'bg-violet-500 text-white shadow-md shadow-violet-200'
                        : 'bg-white border-[1.5px] border-dashed border-slate-300 text-slate-400'
                    }`}
                  >
                    {idx + 1}
                  </div>
                  {/* 2-line label */}
                  <div className="mt-1.5 text-center leading-tight">
                    <span className={`block text-[11px] font-semibold ${
                      phase.type === 'required'
                        ? 'text-indigo-700'
                        : phase.type === 'recommended'
                        ? 'text-violet-600'
                        : 'text-slate-400'
                    }`}>
                      {phase.line1}
                    </span>
                    <span className={`block text-[10px] font-medium ${
                      phase.type === 'required'
                        ? 'text-indigo-500'
                        : phase.type === 'recommended'
                        ? 'text-violet-400'
                        : 'text-slate-300'
                    }`}>
                      {phase.line2}
                    </span>
                  </div>

                  {/* Tooltip on hover */}
                  {hoveredPhase === phase.id && (
                    <div className="absolute top-full mt-6 z-10 w-48 px-3 py-2 bg-slate-800 text-white text-xs rounded-lg shadow-lg pointer-events-none">
                      <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-slate-800 rotate-45" />
                      <p className="font-semibold mb-0.5">{phase.line1} {phase.line2}</p>
                      <p className="text-slate-300 leading-relaxed">{phase.tooltip}</p>
                      <span className={`mt-1 inline-block text-[9px] font-bold uppercase tracking-wider ${
                        phase.type === 'required' ? 'text-indigo-300'
                        : phase.type === 'recommended' ? 'text-violet-300'
                        : 'text-slate-400'
                      }`}>
                        {phase.type}
                      </span>
                    </div>
                  )}
                </div>

                {/* Connector line */}
                {idx < FLOW_PHASES.length - 1 && (
                  <div className="flex-1 h-[2px] mx-1.5 bg-slate-200 relative top-[-14px]" />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* View Results Banner (if existing SWOT) */}
        {hasExistingSwot && onViewResults && (
          <div className="mb-8 p-4 bg-emerald-50 border border-emerald-200 rounded-xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center">
                  <svg className="w-5 h-5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div>
                  <p className="font-semibold text-emerald-900">You have an existing SWOT analysis</p>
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
          {/* Guided Mode */}
          <button
            onClick={() => onSelectMode('guided')}
            onMouseEnter={() => setHoveredMode('guided')}
            onMouseLeave={() => setHoveredMode(null)}
            className={`relative text-left p-6 rounded-2xl border-2 transition-all duration-200 ${
              hoveredMode === 'guided'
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
              hoveredMode === 'guided' ? 'bg-indigo-600' : 'bg-indigo-100'
            }`}>
              <svg className={`w-7 h-7 ${hoveredMode === 'guided' ? 'text-white' : 'text-indigo-600'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
            </div>

            <h3 className="text-xl font-bold text-slate-900 mb-2">Guided Mode</h3>
            <p className="text-slate-500 text-sm mb-4">
              Answer guided questions step by step
            </p>

            <ul className="space-y-2.5 mb-6">
              <li className="flex items-start gap-2.5">
                <span className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${
                  hoveredMode === 'guided' ? 'bg-indigo-500 text-white' : 'bg-slate-200 text-slate-500'
                }`}>
                  <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                </span>
                <span className="text-sm text-slate-600">Answer guided SWOT & analysis questions</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${
                  hoveredMode === 'guided' ? 'bg-indigo-500 text-white' : 'bg-slate-200 text-slate-500'
                }`}>
                  <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                </span>
                <span className="text-sm text-slate-600">Optionally upload supporting documents</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${
                  hoveredMode === 'guided' ? 'bg-indigo-500 text-white' : 'bg-slate-200 text-slate-500'
                }`}>
                  <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                </span>
                <span className="text-sm text-slate-600">AI generates your Situational Analysis</span>
              </li>
            </ul>

            <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold mb-4 ${
              hoveredMode === 'guided'
                ? 'bg-indigo-100 text-indigo-700'
                : 'bg-slate-100 text-slate-500'
            }`}>
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Best for those who need guidance on what to share
            </div>

            <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
              <span className="text-indigo-600 font-semibold text-sm">Start Guided</span>
              <svg className={`w-4 h-4 text-indigo-600 transition-transform ${hoveredMode === 'guided' ? 'translate-x-1' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
              </svg>
            </div>
          </button>

          {/* Expert Mode */}
          <button
            onClick={() => onSelectMode('expert')}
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
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>

            <h3 className="text-xl font-bold text-slate-900 mb-2">Expert Mode</h3>
            <p className="text-slate-500 text-sm mb-4">
              I have interview data and analysis documents
            </p>

            <ul className="space-y-2.5 mb-6">
              <li className="flex items-start gap-2.5">
                <span className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${
                  hoveredMode === 'expert' ? 'bg-slate-600 text-white' : 'bg-slate-200 text-slate-500'
                }`}>
                  <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                </span>
                <span className="text-sm text-slate-600">Upload interview templates & documents</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${
                  hoveredMode === 'expert' ? 'bg-slate-600 text-white' : 'bg-slate-200 text-slate-500'
                }`}>
                  <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                </span>
                <span className="text-sm text-slate-600">AI validates coverage across 3 categories</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${
                  hoveredMode === 'expert' ? 'bg-slate-600 text-white' : 'bg-slate-200 text-slate-500'
                }`}>
                  <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                </span>
                <span className="text-sm text-slate-600">Generates complete situational analysis</span>
              </li>
            </ul>

            <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold mb-4 ${
              hoveredMode === 'expert'
                ? 'bg-slate-200 text-slate-700'
                : 'bg-slate-100 text-slate-500'
            }`}>
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Best for consultants with existing analysis data
            </div>

            <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
              <span className="text-slate-600 font-semibold text-sm">Start Expert</span>
              <svg className={`w-4 h-4 text-slate-600 transition-transform ${hoveredMode === 'expert' ? 'translate-x-1' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
              </svg>
            </div>
          </button>
        </div>

        {/* Help Text */}
        <p className="text-center text-sm text-slate-500">
          Not sure? <span className="font-medium text-indigo-600">Guided Mode</span> works best for most users
        </p>
      </div>
    </div>
  )
}
