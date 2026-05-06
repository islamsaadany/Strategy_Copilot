'use client'

import { useState, useEffect } from 'react'

interface CompletionStats {
  ieMatrixPosition: string
  primaryDiscipline: string
  directionsCount: number
  year1DirectionsCount: number
  capabilitiesCount: number
  alignmentScore: number
}

interface StrategyCelebrationProps {
  isOpen: boolean
  onClose: () => void
  onContinueToPlans: () => void
  onReviewStrategies: () => void
  completionStats: CompletionStats
}

export function StrategyCelebration({
  isOpen,
  onClose,
  onContinueToPlans,
  onReviewStrategies,
  completionStats,
}: StrategyCelebrationProps) {
  const [showContent, setShowContent] = useState(false)
  const [showConfetti, setShowConfetti] = useState(false)

  useEffect(() => {
    if (isOpen) {
      setShowConfetti(true)
      const contentTimer = setTimeout(() => setShowContent(true), 200)
      const confettiTimer = setTimeout(() => setShowConfetti(false), 3000)
      return () => {
        clearTimeout(contentTimer)
        clearTimeout(confettiTimer)
      }
    } else {
      setShowContent(false)
      setShowConfetti(false)
    }
  }, [isOpen])

  if (!isOpen) return null

  const scoreColor = completionStats.alignmentScore >= 80
    ? 'text-emerald-600'
    : completionStats.alignmentScore >= 60
    ? 'text-amber-600'
    : 'text-red-600'

  const scoreLabel = completionStats.alignmentScore >= 80
    ? 'Strong'
    : completionStats.alignmentScore >= 60
    ? 'Moderate'
    : 'Needs Work'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/40">
      {/* Confetti animation */}
      {showConfetti && (
        <div className="pointer-events-none fixed inset-0 overflow-hidden">
          {[...Array(50)].map((_, i) => (
            <div
              key={i}
              className="confetti-piece"
              style={{
                left: `${Math.random() * 100}%`,
                animationDelay: `${Math.random() * 0.5}s`,
                backgroundColor: ['#22c55e', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6'][
                  Math.floor(Math.random() * 5)
                ],
              }}
            />
          ))}
        </div>
      )}

      <div className={`bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden transition-all duration-500 ${
        showContent ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
      }`}>
        {/* Gradient Header */}
        <div className="bg-gradient-to-br from-emerald-500 via-teal-500 to-cyan-500 px-8 py-10 text-center text-white">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-white/20 backdrop-blur-sm rounded-2xl mb-5 shadow-lg">
            <svg className="w-10 h-10 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
            </svg>
          </div>
          <h2 className="text-2xl font-black tracking-tight">Strategy Selection Complete!</h2>
          <p className="text-emerald-100 mt-2">
            Your strategic framework is ready
          </p>
        </div>

        {/* Dynamic Strategic Summary */}
        <div className="px-8 py-6">
          <div className="bg-slate-50 rounded-xl border border-slate-200 p-4 mb-6">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-3">Your Strategic Summary</p>
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-600">Position</span>
                <span className="text-xs font-bold text-slate-800">{completionStats.ieMatrixPosition || 'N/A'}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-600">Focus</span>
                <span className="text-xs font-bold text-slate-800">{completionStats.primaryDiscipline || 'N/A'}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-600">Directions</span>
                <span className="text-xs font-bold text-slate-800">{completionStats.directionsCount} strategies identified</span>
              </div>
              {completionStats.year1DirectionsCount > 0 && (
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-600">Year 1 Focus</span>
                  <span className="text-xs font-bold text-indigo-700">{completionStats.year1DirectionsCount} priority directions</span>
                </div>
              )}
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-600">Capabilities</span>
                <span className="text-xs font-bold text-slate-800">{completionStats.capabilitiesCount} strategic capabilities</span>
              </div>
              <div className="h-px bg-slate-200 my-1" />
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-600">Alignment</span>
                <span className={`text-xs font-bold ${scoreColor}`}>
                  {completionStats.alignmentScore}% &mdash; {scoreLabel}
                </span>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="space-y-2">
            <button
              onClick={onContinueToPlans}
              className="w-full px-4 py-3 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 transition-colors text-sm flex items-center justify-center gap-2"
            >
              Continue to Objectives & Plans
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
              </svg>
            </button>
            <button
              onClick={onReviewStrategies}
              className="w-full px-4 py-2 text-slate-500 font-medium rounded-xl hover:bg-slate-50 transition-colors text-sm"
            >
              Review Strategies
            </button>
          </div>
        </div>
      </div>

      {/* Confetti CSS */}
      <style jsx>{`
        .confetti-piece {
          position: absolute;
          width: 10px;
          height: 10px;
          top: -10px;
          animation: confetti-fall 3s ease-out forwards;
        }
        @keyframes confetti-fall {
          0% {
            transform: translateY(0) rotate(0deg);
            opacity: 1;
          }
          100% {
            transform: translateY(100vh) rotate(720deg);
            opacity: 0;
          }
        }
      `}</style>
    </div>
  )
}
