'use client'

import { useState } from 'react'
import { ChevronDown, ChevronUp, Check, AlertCircle, Edit2 } from 'lucide-react'

interface Question {
  id: string
  question: string
  answer: string | null
  answeredAt: string | null
}

interface SessionSummary {
  category: string
  status: string
  answeredCount: number
  totalQuestions: number
  questions: Question[]
}

interface SwotSessionSummaryProps {
  sessions: SessionSummary[]
  onEditSession: (category: 'strengths' | 'weaknesses' | 'opportunities' | 'threats') => void
}

const CATEGORY_CONFIG: Record<string, { label: string; bgClass: string; textClass: string; borderClass: string }> = {
  strengths: {
    label: 'Strengths',
    bgClass: 'bg-emerald-50',
    textClass: 'text-emerald-700',
    borderClass: 'border-emerald-200',
  },
  weaknesses: {
    label: 'Weaknesses',
    bgClass: 'bg-red-50',
    textClass: 'text-red-700',
    borderClass: 'border-red-200',
  },
  opportunities: {
    label: 'Opportunities',
    bgClass: 'bg-blue-50',
    textClass: 'text-blue-700',
    borderClass: 'border-blue-200',
  },
  threats: {
    label: 'Threats',
    bgClass: 'bg-amber-50',
    textClass: 'text-amber-700',
    borderClass: 'border-amber-200',
  },
}

export function SwotSessionSummary({ sessions, onEditSession }: SwotSessionSummaryProps) {
  const [expandedCategories, setExpandedCategories] = useState<string[]>([])

  const toggleCategory = (category: string) => {
    setExpandedCategories((prev) =>
      prev.includes(category)
        ? prev.filter((c) => c !== category)
        : [...prev, category]
    )
  }

  const totalAnswered = sessions.reduce((acc, s) => acc + s.answeredCount, 0)
  const totalQuestions = sessions.reduce((acc, s) => acc + s.totalQuestions, 0)

  return (
    <div className="space-y-4">
      {/* Overall summary */}
      <div className="flex items-center justify-between rounded-lg bg-gray-50 p-4">
        <div>
          <h4 className="font-medium text-gray-900">Guided Session Summary</h4>
          <p className="text-sm text-gray-600">
            {totalAnswered} of {totalQuestions} questions answered
          </p>
        </div>
        <div className="flex items-center gap-2">
          {totalAnswered === totalQuestions ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-3 py-1 text-sm text-green-700">
              <Check className="h-4 w-4" />
              All complete
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-yellow-100 px-3 py-1 text-sm text-yellow-700">
              <AlertCircle className="h-4 w-4" />
              {totalQuestions - totalAnswered} remaining
            </span>
          )}
        </div>
      </div>

      {/* Category summaries */}
      <div className="space-y-2">
        {sessions.map((session) => {
          const config = CATEGORY_CONFIG[session.category]
          const isExpanded = expandedCategories.includes(session.category)
          const answeredQuestions = session.questions.filter(
            (q) => q.answer && q.answer.trim() !== ''
          )

          return (
            <div
              key={session.category}
              className={`rounded-lg border ${config.borderClass} overflow-hidden`}
            >
              {/* Category header */}
              <button
                onClick={() => toggleCategory(session.category)}
                className={`flex w-full items-center justify-between p-3 ${config.bgClass} hover:opacity-90 transition-opacity`}
              >
                <div className="flex items-center gap-3">
                  <span className={`font-medium ${config.textClass}`}>
                    {config.label}
                  </span>
                  <span className="text-sm text-gray-600">
                    {session.answeredCount}/{session.totalQuestions} answered
                  </span>
                  {session.status === 'completed' && (
                    <Check className="h-4 w-4 text-green-600" />
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      onEditSession(session.category as 'strengths' | 'weaknesses' | 'opportunities' | 'threats')
                    }}
                    className="rounded p-1 hover:bg-white/50 transition-colors"
                    title="Edit answers"
                  >
                    <Edit2 className="h-4 w-4 text-gray-500" />
                  </button>
                  {isExpanded ? (
                    <ChevronUp className="h-5 w-5 text-gray-500" />
                  ) : (
                    <ChevronDown className="h-5 w-5 text-gray-500" />
                  )}
                </div>
              </button>

              {/* Expanded Q&A list */}
              {isExpanded && (
                <div className="bg-white p-4 space-y-4">
                  {session.questions.map((q, idx) => (
                    <div key={q.id} className="space-y-1">
                      <p className="text-sm font-medium text-gray-700">
                        Q{idx + 1}: {q.question}
                      </p>
                      {q.answer ? (
                        <p className="text-sm text-gray-600 pl-4 border-l-2 border-gray-200">
                          {q.answer}
                        </p>
                      ) : (
                        <p className="text-sm text-gray-400 italic pl-4">
                          Not answered
                        </p>
                      )}
                    </div>
                  ))}

                  {answeredQuestions.length === 0 && (
                    <p className="text-center text-sm text-gray-500 py-2">
                      No answers yet. Click Edit to start answering questions.
                    </p>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

// Compact inline summary for the inputs panel
export function SwotSessionSummaryCompact({ sessions }: { sessions: SessionSummary[] }) {
  const totalAnswered = sessions.reduce((acc, s) => acc + s.answeredCount, 0)

  if (totalAnswered === 0) {
    return (
      <p className="text-sm text-gray-500">No guided sessions completed yet</p>
    )
  }

  return (
    <div className="flex flex-wrap gap-2">
      {sessions.map((session) => {
        const config = CATEGORY_CONFIG[session.category]
        if (session.answeredCount === 0) return null

        return (
          <span
            key={session.category}
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs ${config.bgClass} ${config.textClass}`}
          >
            {session.status === 'completed' && <Check className="h-3 w-3" />}
            {config.label}: {session.answeredCount}
          </span>
        )
      })}
    </div>
  )
}
