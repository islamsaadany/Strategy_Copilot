'use client'

import { useEffect, use } from 'react'
import { useRouter } from 'next/navigation'

const phases = [
  { num: 1, label: 'Foundation', icon: '1', description: 'Define who you are, your purpose, and core values' },
  { num: 2, label: 'Analysis', icon: '2', description: 'Understand your environment through SWOT and market analysis' },
  { num: 3, label: 'Strategy', icon: '3', description: 'Develop competitive and directional strategies' },
  { num: 4, label: 'Action', icon: '4', description: 'Create objectives and tactical plans' }
]

export default function OnboardingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: projectId } = use(params)
  const router = useRouter()

  // Handle Cmd+Enter shortcut
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        handleStart()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [projectId])

  const handleStart = async () => {
    // Mark onboarding as completed
    await fetch(`/api/projects/${projectId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ onboardingCompleted: true })
    })

    // Navigate to Foundation
    router.push(`/projects/${projectId}/foundation`)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-indigo-50 flex items-center justify-center p-8">
      <div className="max-w-3xl text-center">
        {/* Logo/Icon */}
        <div className="w-20 h-20 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl flex items-center justify-center mx-auto mb-8 shadow-xl shadow-indigo-200">
          <svg className="w-10 h-10 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
          </svg>
        </div>

        <h1 className="text-4xl font-black text-slate-900 mb-4">
          Welcome to Strategy Copilot
        </h1>

        <p className="text-lg text-slate-600 mb-12 max-w-xl mx-auto">
          Your strategic planning journey has 4 phases. Strategy Copilot will
          guide you through each one to ensure your outcomes match your needs.
        </p>

        {/* 4 Phases Visual */}
        <div className="flex items-center justify-center gap-4 mb-12">
          {phases.map((phase, index) => (
            <div key={phase.num} className="flex items-center">
              <div className="group relative">
                <div className={`w-16 h-16 rounded-2xl flex items-center justify-center shadow-lg transition-transform hover:scale-105 ${
                  phase.num === 1
                    ? 'bg-gradient-to-br from-indigo-500 to-purple-600 shadow-indigo-200'
                    : 'bg-white shadow-slate-200'
                }`}>
                  <span className={`text-2xl font-black ${phase.num === 1 ? 'text-white' : 'text-slate-400'}`}>
                    {phase.num}
                  </span>
                </div>
                <p className={`mt-3 text-sm font-semibold ${phase.num === 1 ? 'text-indigo-600' : 'text-slate-500'}`}>
                  {phase.label}
                </p>
                {/* Tooltip on hover */}
                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 p-2 bg-slate-800 text-white text-xs rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
                  {phase.description}
                  <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-800"></div>
                </div>
              </div>
              {index < phases.length - 1 && (
                <div className="w-8 h-0.5 bg-slate-200 mx-2" />
              )}
            </div>
          ))}
        </div>

        {/* What you'll define section */}
        <div className="bg-white rounded-2xl p-6 mb-8 shadow-sm border border-slate-100">
          <h2 className="text-lg font-bold text-slate-800 mb-4">
            You'll start with Foundation, defining:
          </h2>
          <div className="flex flex-wrap justify-center gap-3">
            {[
              'Who We Are',
              'Purpose',
              'Winning Aspiration',
              'North Star',
              'Core Values'
            ].map((item, i) => (
              <div
                key={item}
                className="flex items-center gap-2 px-4 py-2 bg-slate-50 rounded-full"
              >
                <span className="w-5 h-5 bg-indigo-600 text-white text-xs font-bold rounded-full flex items-center justify-center">
                  {i + 1}
                </span>
                <span className="text-sm font-medium text-slate-700">{item}</span>
              </div>
            ))}
          </div>
        </div>

        {/* CTA Button */}
        <button
          onClick={handleStart}
          className="group px-8 py-4 bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-bold text-lg rounded-xl hover:from-indigo-700 hover:to-purple-700 transition-all shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
        >
          <span className="flex items-center justify-center gap-2">
            Begin Your Journey
            <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
            </svg>
          </span>
        </button>

        {/* Keyboard shortcut hint */}
        <p className="text-sm text-slate-400 mt-4">
          Press <kbd className="px-2 py-1 bg-slate-100 rounded text-slate-600 font-mono text-xs">Cmd</kbd> + <kbd className="px-2 py-1 bg-slate-100 rounded text-slate-600 font-mono text-xs">Enter</kbd> to start
        </p>
      </div>
    </div>
  )
}
