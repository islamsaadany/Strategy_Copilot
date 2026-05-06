'use client'

import { useRouter } from 'next/navigation'

interface FoundationCelebrationProps {
  isOpen: boolean
  onClose: () => void
  projectId: string
  componentStates?: Record<string, 'completed' | 'in_progress' | null>
}

const FOUNDATION_COMPONENTS = [
  { id: 'who-we-are', label: 'Who We Are' },
  { id: 'purpose', label: 'Purpose' },
  { id: 'winning-aspiration', label: 'Winning Aspiration' },
  { id: 'north-star', label: 'North Star' },
  { id: 'core-values', label: 'Core Values' },
]

export function FoundationCelebration({
  isOpen,
  onClose,
  projectId,
  componentStates = {},
}: FoundationCelebrationProps) {
  const router = useRouter()

  if (!isOpen) return null

  const handleReviewFoundation = () => {
    onClose()
    // Just close the modal to show the Foundation page
  }

  const handleContinueToAnalysis = () => {
    onClose()
    router.push(`/projects/${projectId}/analysis`)
  }

  return (
    <div className="fixed inset-0 z-[10001] flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative bg-white rounded-3xl shadow-2xl max-w-md w-full mx-4 p-8 animate-in fade-in zoom-in-95 duration-300">
        {/* Celebration Icon */}
        <div className="flex justify-center mb-6">
          <div className="relative">
            <div className="w-20 h-20 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-full flex items-center justify-center shadow-lg shadow-emerald-200/50">
              <span className="text-4xl" role="img" aria-label="celebration">🎉</span>
            </div>
            {/* Animated rings */}
            <div className="absolute inset-0 w-20 h-20 rounded-full bg-emerald-400/30 animate-ping" />
          </div>
        </div>

        {/* Title */}
        <h2 className="text-2xl font-black text-center text-slate-900 mb-2">
          Foundation Complete!
        </h2>
        <p className="text-center text-slate-500 mb-6">
          You've successfully defined your Strategic Foundation.
        </p>

        {/* Checklist */}
        <div className="bg-slate-50 rounded-2xl p-4 mb-6 border border-slate-100">
          <div className="space-y-3">
            {FOUNDATION_COMPONENTS.map((component) => {
              const isCompleted = componentStates[component.id] === 'completed' || true // Default to completed in celebration
              return (
                <div
                  key={component.id}
                  className="flex items-center gap-3"
                >
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center ${
                    isCompleted
                      ? 'bg-emerald-500 text-white'
                      : 'bg-slate-200 text-slate-400'
                  }`}>
                    {isCompleted ? (
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    ) : (
                      <span className="text-xs font-bold">○</span>
                    )}
                  </div>
                  <span className={`text-sm font-medium ${
                    isCompleted ? 'text-slate-800' : 'text-slate-400'
                  }`}>
                    {component.label}
                  </span>
                </div>
              )
            })}
          </div>
        </div>

        {/* Actions */}
        <div className="space-y-3">
          <button
            onClick={handleContinueToAnalysis}
            className="w-full px-6 py-3.5 bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-semibold rounded-xl hover:from-indigo-700 hover:to-purple-700 transition-all shadow-lg shadow-indigo-200/50 flex items-center justify-center gap-2"
          >
            Continue to Situational Analysis
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
            </svg>
          </button>

          <button
            onClick={handleReviewFoundation}
            className="w-full px-6 py-3 text-slate-600 font-medium rounded-xl border-2 border-slate-200 hover:bg-slate-50 hover:border-slate-300 transition-colors"
          >
            Review Foundation
          </button>
        </div>

        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  )
}

export default FoundationCelebration
