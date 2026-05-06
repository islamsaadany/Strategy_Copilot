'use client'

import { useEffect, useState } from 'react'
import { X, ArrowRight, Sparkles, Check, Circle } from 'lucide-react'

interface AnalysisCelebrationProps {
  isOpen: boolean
  onClose: () => void
  onContinueToStrategy: () => void
  onEnhanceAnalysis: () => void
  completionStats: {
    generalSwotItems: number
    departmentSwotComplete: boolean
    microAnalysisComplete: boolean
    macroAnalysisComplete: boolean
  }
}

export function AnalysisCelebration({
  isOpen,
  onClose,
  onContinueToStrategy,
  onEnhanceAnalysis,
  completionStats,
}: AnalysisCelebrationProps) {
  const [showConfetti, setShowConfetti] = useState(false)

  useEffect(() => {
    if (isOpen) {
      setShowConfetti(true)
      const timer = setTimeout(() => setShowConfetti(false), 3000)
      return () => clearTimeout(timer)
    }
  }, [isOpen])

  if (!isOpen) return null

  const optionalComponents = [
    {
      name: 'Department SWOT',
      complete: completionStats.departmentSwotComplete,
      description: 'Strengths & weaknesses by team',
    },
    {
      name: 'Micro Analysis',
      complete: completionStats.microAnalysisComplete,
      description: "Porter's 5 Forces",
    },
    {
      name: 'Macro Analysis',
      complete: completionStats.macroAnalysisComplete,
      description: 'DESTEP factors',
    },
  ]

  const completedOptional = optionalComponents.filter((c) => c.complete).length

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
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

      <div className="relative w-full max-w-lg rounded-2xl bg-white p-8 shadow-2xl">
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Celebration content */}
        <div className="text-center">
          {/* Animated emoji */}
          <div className="mb-4 text-6xl animate-bounce">🎉</div>

          <h2 className="text-2xl font-bold text-gray-900">
            SWOT Analysis Complete!
          </h2>

          <p className="mt-2 text-gray-600">
            You've successfully completed your Situational Analysis
          </p>

          {/* Stats */}
          <div className="mt-6 rounded-lg bg-green-50 border border-green-200 p-4">
            <div className="flex items-center justify-center gap-2 text-green-700">
              <Sparkles className="h-5 w-5" />
              <span className="font-medium">
                {completionStats.generalSwotItems} SWOT items generated
              </span>
            </div>
          </div>

          {/* Optional components status */}
          <div className="mt-6 text-left">
            <h3 className="text-sm font-medium text-gray-700 mb-3">
              Optional Components ({completedOptional}/3 complete)
            </h3>
            <div className="space-y-2">
              {optionalComponents.map((component) => (
                <div
                  key={component.name}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2 ${
                    component.complete ? 'bg-green-50' : 'bg-gray-50'
                  }`}
                >
                  {component.complete ? (
                    <Check className="h-5 w-5 text-green-600" />
                  ) : (
                    <Circle className="h-5 w-5 text-gray-300" />
                  )}
                  <div>
                    <p className={`font-medium ${component.complete ? 'text-green-700' : 'text-gray-600'}`}>
                      {component.name}
                    </p>
                    <p className="text-xs text-gray-500">{component.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Action buttons */}
          <div className="mt-8 flex flex-col gap-3">
            <button
              onClick={onContinueToStrategy}
              className="flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-6 py-3 font-medium text-white hover:bg-indigo-700 transition-colors"
            >
              Continue to Strategy Selection
              <ArrowRight className="h-5 w-5" />
            </button>

            {completedOptional < 3 && (
              <button
                onClick={onEnhanceAnalysis}
                className="rounded-lg border border-gray-300 px-6 py-3 font-medium text-gray-700 hover:bg-gray-50 transition-colors"
              >
                Enhance Analysis (Optional)
              </button>
            )}
          </div>

          <p className="mt-4 text-xs text-gray-500">
            You can always return to complete optional components later
          </p>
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
