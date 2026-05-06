'use client'

import { useState } from 'react'

interface ModeChoiceScreenProps {
  onSelectExpert: () => void
  onSelectCopilot: () => void
}

const FOUNDATION_COMPONENTS = [
  { id: 'who-we-are', label: 'Who We Are' },
  { id: 'purpose', label: 'Purpose' },
  { id: 'winning-aspiration', label: 'Winning Aspiration' },
  { id: 'north-star', label: 'North Star' },
  { id: 'core-values', label: 'Core Values' },
]

export function ModeChoiceScreen({
  onSelectExpert,
  onSelectCopilot,
}: ModeChoiceScreenProps) {
  const [hoveredMode, setHoveredMode] = useState<'expert' | 'guided' | null>(null)

  return (
    <div className="min-h-[calc(100vh-4rem)] flex flex-col items-center justify-center p-8">
      <div className="max-w-3xl w-full">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl mb-4 shadow-lg">
            <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
            </svg>
          </div>
          <h1 className="text-3xl font-bold text-slate-900 mb-2">Strategic Foundation</h1>
          <p className="text-slate-600">
            Define your organization&apos;s identity through 5 key components
          </p>
        </div>

        {/* Horizontal Flow Stepper — 5 components, all required */}
        <div className="bg-gradient-to-br from-indigo-50 via-white to-purple-50 rounded-2xl p-5 mb-8 border border-indigo-100">
          <p className="text-sm font-bold text-slate-700 mb-4">The Flow</p>

          <div className="flex items-center">
            {FOUNDATION_COMPONENTS.map((comp, idx) => (
              <div key={comp.id} className="flex items-center" style={{ flex: idx < FOUNDATION_COMPONENTS.length - 1 ? 1 : 'none' }}>
                <div className="relative flex flex-col items-center" style={{ minWidth: '70px' }}>
                  <div className="w-9 h-9 rounded-full flex items-center justify-center text-[10px] font-bold bg-indigo-600 text-white shadow-md shadow-indigo-200">
                    {idx + 1}
                  </div>
                  <div className="mt-1.5 text-center leading-tight">
                    <span className="block text-[11px] font-semibold text-indigo-700">
                      {comp.label}
                    </span>
                  </div>
                </div>

                {idx < FOUNDATION_COMPONENTS.length - 1 && (
                  <div className="flex-1 h-[2px] mx-1 bg-slate-200 relative top-[-10px]" />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Mode Selection Cards — Guided first */}
        <div className="grid md:grid-cols-2 gap-5 mb-8">
          {/* Guided Mode */}
          <button
            onClick={onSelectCopilot}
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
                <span className="text-sm text-slate-600">Answer guided strategic questions</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${
                  hoveredMode === 'guided' ? 'bg-indigo-500 text-white' : 'bg-slate-200 text-slate-500'
                }`}>
                  <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                </span>
                <span className="text-sm text-slate-600">AI generates from your answers</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${
                  hoveredMode === 'guided' ? 'bg-indigo-500 text-white' : 'bg-slate-200 text-slate-500'
                }`}>
                  <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                </span>
                <span className="text-sm text-slate-600">Component by component</span>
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
            onClick={onSelectExpert}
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
              I have client interview data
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
                <span className="text-sm text-slate-600">Download Excel template</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${
                  hoveredMode === 'expert' ? 'bg-slate-600 text-white' : 'bg-slate-200 text-slate-500'
                }`}>
                  <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                </span>
                <span className="text-sm text-slate-600">Paste interview answers</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${
                  hoveredMode === 'expert' ? 'bg-slate-600 text-white' : 'bg-slate-200 text-slate-500'
                }`}>
                  <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                </span>
                <span className="text-sm text-slate-600">AI synthesizes & enhances</span>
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
              Best for consultants with existing client data
            </div>

            <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
              <span className="text-slate-600 font-semibold text-sm">Start Expert</span>
              <svg className={`w-4 h-4 text-slate-600 transition-transform ${hoveredMode === 'expert' ? 'translate-x-1' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
              </svg>
            </div>
          </button>
        </div>

        {/* Footer */}
        <p className="text-center text-sm text-slate-500">
          Not sure? <span className="font-medium text-indigo-600">Guided Mode</span> works best for most users
        </p>
      </div>
    </div>
  )
}

export default ModeChoiceScreen
