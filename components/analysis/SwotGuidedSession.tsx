'use client'

import { useState, useEffect, useRef } from 'react'
import { X, Send, ChevronLeft, ChevronRight, Check, AlertCircle, Loader2 } from 'lucide-react'

interface Question {
  id: string
  question: string
  answer: string | null
  answeredAt: string | null
  followUps: { question: string; answer: string; answeredAt: string }[]
}

interface SwotGuidedSessionProps {
  projectId: string
  category: 'strengths' | 'weaknesses' | 'opportunities' | 'threats'
  isOpen: boolean
  onClose: () => void
  onComplete: () => void
}

const CATEGORY_CONFIG = {
  strengths: {
    title: 'Strengths Discovery',
    color: 'emerald',
    bgClass: 'bg-emerald-50',
    borderClass: 'border-emerald-200',
    textClass: 'text-emerald-700',
    buttonClass: 'bg-emerald-600 hover:bg-emerald-700',
    description: 'Let\'s identify what your organization does well and what sets you apart.',
  },
  weaknesses: {
    title: 'Weaknesses Discovery',
    color: 'red',
    bgClass: 'bg-red-50',
    borderClass: 'border-red-200',
    textClass: 'text-red-700',
    buttonClass: 'bg-red-600 hover:bg-red-700',
    description: 'Let\'s explore areas where your organization could improve.',
  },
  opportunities: {
    title: 'Opportunities Discovery',
    color: 'blue',
    bgClass: 'bg-blue-50',
    borderClass: 'border-blue-200',
    textClass: 'text-blue-700',
    buttonClass: 'bg-blue-600 hover:bg-blue-700',
    description: 'Let\'s identify external factors that could benefit your organization.',
  },
  threats: {
    title: 'Threats Discovery',
    color: 'amber',
    bgClass: 'bg-amber-50',
    borderClass: 'border-amber-200',
    textClass: 'text-amber-700',
    buttonClass: 'bg-amber-600 hover:bg-amber-700',
    description: 'Let\'s explore external challenges that could impact your organization.',
  },
}

export function SwotGuidedSession({
  projectId,
  category,
  isOpen,
  onClose,
  onComplete,
}: SwotGuidedSessionProps) {
  const [questions, setQuestions] = useState<Question[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [currentAnswer, setCurrentAnswer] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showShortAnswerWarning, setShowShortAnswerWarning] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const config = CATEGORY_CONFIG[category]

  // Fetch session data on mount
  useEffect(() => {
    if (isOpen) {
      fetchSession()
    }
  }, [isOpen, projectId, category])

  // Auto-focus textarea when question changes
  useEffect(() => {
    if (textareaRef.current && !isLoading) {
      textareaRef.current.focus()
    }
  }, [currentIndex, isLoading])

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [questions, currentIndex])

  const fetchSession = async () => {
    setIsLoading(true)
    setError(null)
    try {
      const response = await fetch(`/api/analysis/guided-session/${projectId}/${category}`)
      const data = await response.json()

      if (data.success) {
        setQuestions(data.data.questions)
        // Find first unanswered question
        const firstUnanswered = data.data.questions.findIndex(
          (q: Question) => !q.answer || q.answer.trim() === ''
        )
        setCurrentIndex(firstUnanswered >= 0 ? firstUnanswered : 0)
        // Load current answer if exists
        const currentQ = data.data.questions[firstUnanswered >= 0 ? firstUnanswered : 0]
        setCurrentAnswer(currentQ?.answer || '')
      } else {
        setError(data.error || 'Failed to load session')
      }
    } catch (err) {
      setError('Failed to connect to server')
    } finally {
      setIsLoading(false)
    }
  }

  const saveAnswer = async (questionId: string, answer: string) => {
    setIsSaving(true)
    try {
      const response = await fetch('/api/analysis/guided-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId,
          category,
          questionId,
          answer,
        }),
      })

      const data = await response.json()
      if (data.success) {
        setQuestions(data.data.questions)
        return true
      } else {
        setError(data.error || 'Failed to save answer')
        return false
      }
    } catch (err) {
      setError('Failed to save answer')
      return false
    } finally {
      setIsSaving(false)
    }
  }

  const handleSubmitAnswer = async () => {
    const trimmedAnswer = currentAnswer.trim()

    // Show warning for very short answers
    if (trimmedAnswer.length > 0 && trimmedAnswer.length < 15) {
      setShowShortAnswerWarning(true)
      return
    }

    setShowShortAnswerWarning(false)

    if (!trimmedAnswer) return

    const currentQuestion = questions[currentIndex]
    const saved = await saveAnswer(currentQuestion.id, trimmedAnswer)

    if (saved) {
      // Move to next question or complete
      if (currentIndex < questions.length - 1) {
        setCurrentIndex(currentIndex + 1)
        setCurrentAnswer(questions[currentIndex + 1]?.answer || '')
      } else {
        // All questions answered
        checkCompletion()
      }
    }
  }

  const handleSkipQuestion = () => {
    setShowShortAnswerWarning(false)
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(currentIndex + 1)
      setCurrentAnswer(questions[currentIndex + 1]?.answer || '')
    }
  }

  const handlePreviousQuestion = () => {
    setShowShortAnswerWarning(false)
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1)
      setCurrentAnswer(questions[currentIndex - 1]?.answer || '')
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmitAnswer()
    }
  }

  const checkCompletion = () => {
    const allAnswered = questions.every((q) => q.answer && q.answer.trim() !== '')
    if (allAnswered) {
      onComplete()
    }
  }

  const answeredCount = questions.filter((q) => q.answer && q.answer.trim() !== '').length
  const progress = questions.length > 0 ? (answeredCount / questions.length) * 100 : 0

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="relative flex h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl">
        {/* Header */}
        <div className={`flex items-center justify-between border-b px-6 py-4 ${config.bgClass} ${config.borderClass}`}>
          <div>
            <h2 className={`text-lg font-semibold ${config.textClass}`}>{config.title}</h2>
            <p className="text-sm text-gray-600">{config.description}</p>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-2 hover:bg-white/50 transition-colors"
          >
            <X className="h-5 w-5 text-gray-500" />
          </button>
        </div>

        {/* Progress bar */}
        <div className="h-1 bg-gray-100">
          <div
            className={`h-full transition-all duration-300 ${config.buttonClass.split(' ')[0]}`}
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* Progress indicator */}
        <div className="flex items-center justify-between px-6 py-2 text-sm text-gray-500 border-b">
          <span>Question {currentIndex + 1} of {questions.length}</span>
          <span>{answeredCount} answered</span>
        </div>

        {/* Messages area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {isLoading ? (
            <div className="flex items-center justify-center h-full">
              <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
            </div>
          ) : (
            <>
              {/* Show answered questions as conversation */}
              {questions.slice(0, currentIndex).map((q, idx) => (
                <div key={q.id} className="space-y-3">
                  {/* Question bubble */}
                  <div className={`max-w-[85%] rounded-2xl rounded-tl-none px-4 py-3 ${config.bgClass}`}>
                    <p className={`text-sm font-medium ${config.textClass}`}>Q{idx + 1}</p>
                    <p className="text-gray-800">{q.question}</p>
                  </div>
                  {/* Answer bubble */}
                  {q.answer && (
                    <div className="ml-auto max-w-[85%] rounded-2xl rounded-tr-none bg-gray-100 px-4 py-3">
                      <p className="text-gray-800 whitespace-pre-wrap">{q.answer}</p>
                    </div>
                  )}
                </div>
              ))}

              {/* Current question */}
              {questions[currentIndex] && (
                <div className="space-y-3">
                  <div className={`max-w-[85%] rounded-2xl rounded-tl-none px-4 py-3 ${config.bgClass} ${config.borderClass} border`}>
                    <p className={`text-sm font-medium ${config.textClass}`}>Q{currentIndex + 1}</p>
                    <p className="text-gray-800 font-medium">{questions[currentIndex].question}</p>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </>
          )}
        </div>

        {/* Error message */}
        {error && (
          <div className="mx-6 mb-2 flex items-center gap-2 rounded-lg bg-red-50 px-4 py-2 text-red-700">
            <AlertCircle className="h-4 w-4" />
            <span className="text-sm">{error}</span>
          </div>
        )}

        {/* Short answer warning */}
        {showShortAnswerWarning && (
          <div className="mx-6 mb-2 flex items-center gap-2 rounded-lg bg-amber-50 px-4 py-2 text-amber-700">
            <AlertCircle className="h-4 w-4" />
            <span className="text-sm">
              Your answer seems short. Please provide more detail for better SWOT generation.
            </span>
            <button
              onClick={() => {
                setShowShortAnswerWarning(false)
                saveAnswer(questions[currentIndex].id, currentAnswer.trim()).then((saved) => {
                  if (saved && currentIndex < questions.length - 1) {
                    setCurrentIndex(currentIndex + 1)
                    setCurrentAnswer(questions[currentIndex + 1]?.answer || '')
                  }
                })
              }}
              className="ml-auto text-sm font-medium underline hover:no-underline"
            >
              Submit anyway
            </button>
          </div>
        )}

        {/* Input area */}
        <div className="border-t bg-gray-50 p-4">
          <div className="flex items-end gap-3">
            {/* Navigation buttons */}
            <div className="flex gap-1">
              <button
                onClick={handlePreviousQuestion}
                disabled={currentIndex === 0 || isSaving}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed"
                title="Previous question"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                onClick={handleSkipQuestion}
                disabled={currentIndex === questions.length - 1 || isSaving}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed"
                title="Skip question"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>

            {/* Text input */}
            <div className="relative flex-1">
              <textarea
                ref={textareaRef}
                value={currentAnswer}
                onChange={(e) => setCurrentAnswer(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Type your answer here... (Press Enter to submit, Shift+Enter for new line)"
                className="w-full resize-none rounded-xl border border-gray-300 px-4 py-3 pr-12 focus:border-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-200"
                rows={3}
                disabled={isLoading || isSaving}
              />
            </div>

            {/* Submit button */}
            <button
              onClick={handleSubmitAnswer}
              disabled={!currentAnswer.trim() || isSaving}
              className={`rounded-xl p-3 text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${config.buttonClass}`}
            >
              {isSaving ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : currentIndex === questions.length - 1 && answeredCount === questions.length - 1 ? (
                <Check className="h-5 w-5" />
              ) : (
                <Send className="h-5 w-5" />
              )}
            </button>
          </div>

          {/* Quick actions */}
          <div className="mt-3 flex items-center justify-between text-sm">
            <button
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700"
            >
              Save & close
            </button>
            {answeredCount === questions.length && (
              <button
                onClick={onComplete}
                className={`font-medium ${config.textClass} hover:underline`}
              >
                Complete {category} discovery
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
