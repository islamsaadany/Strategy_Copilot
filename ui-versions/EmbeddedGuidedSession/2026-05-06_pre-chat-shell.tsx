'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { Button } from '@/components/ui/Button'
import { SessionQuestion, getComponentQuestions } from '@/lib/copilot/questions/foundation'

// Component order for Foundation phase navigation
const FOUNDATION_COMPONENT_ORDER = ['who-we-are', 'purpose', 'winning-aspiration', 'north-star', 'core-values']

const COMPONENT_LABELS: Record<string, string> = {
  'who-we-are': 'Who We Are',
  'purpose': 'Purpose',
  'winning-aspiration': 'Winning Aspiration',
  'north-star': 'North Star',
  'core-values': 'Core Values',
}

interface EmbeddedGuidedSessionProps {
  projectId: string
  phase: string
  component: string
  onComplete: (generatedContent: string) => void
  onSessionStatusChange?: (status: 'in_progress' | 'completed' | null) => void
  onContinueToNext?: (nextComponent: string, generatedContent: string) => void
  onFoundationComplete?: (generatedContent: string) => void
  startMode?: 'chat' | 'summary' | 'fresh'
}

interface SessionData {
  id: string
  questions: SessionQuestion[]
  status: string
  currentQuestion: number
}

interface ChatMessage {
  id: string
  type: 'copilot' | 'user' | 'tip'
  content: string
  questionIndex?: number
  examples?: string[]
  helpText?: string
}

type ViewState = 'chat' | 'summary' | 'generating' | 'review'

export default function EmbeddedGuidedSession({
  projectId,
  phase,
  component,
  onComplete,
  onSessionStatusChange,
  onContinueToNext,
  onFoundationComplete,
  startMode = 'chat',
}: EmbeddedGuidedSessionProps) {
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [session, setSession] = useState<SessionData | null>(null)
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0)
  const [currentAnswer, setCurrentAnswer] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [viewState, setViewState] = useState<ViewState>('chat')
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([])
  const [generatedContent, setGeneratedContent] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)
  const [feedback, setFeedback] = useState('')
  const [isThinking, setIsThinking] = useState(false)
  const [showShallowAnswerPrompt, setShowShallowAnswerPrompt] = useState(false)
  const [pendingAnswer, setPendingAnswer] = useState('')
  const chatEndRef = useRef<HTMLDivElement | null>(null)
  const inputRef = useRef<HTMLTextAreaElement | null>(null)

  // Get component config
  const componentConfig = getComponentQuestions(component)

  // Auto-scroll chat to bottom
  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [chatMessages])

  // Focus input when new question appears
  useEffect(() => {
    if (viewState === 'chat' && inputRef.current) {
      inputRef.current.focus()
    }
  }, [currentQuestionIndex, viewState])

  // Load or create session when component mounts or changes
  useEffect(() => {
    if (projectId && component) {
      loadSession()
    }
  }, [projectId, component])

  const loadSession = async () => {
    setIsLoading(true)
    setError(null)
    setChatMessages([])
    setViewState('chat')
    setGeneratedContent('')
    setFeedback('')

    try {
      // If starting fresh, archive existing session first
      if (startMode === 'fresh') {
        await fetch(`/api/guided-session/${projectId}/${component}/archive`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ phase }),
        })
      }

      const res = await fetch('/api/guided-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId, phase, component, fresh: startMode === 'fresh' }),
      })

      const data = await res.json()

      if (!data.success) {
        throw new Error(data.error || 'Failed to load session')
      }

      const sessionData = data.data.session
      setSession(sessionData)

      const questions = sessionData.questions as SessionQuestion[]
      const startIndex = sessionData.currentQuestion || 0
      setCurrentQuestionIndex(startIndex)

      // Initialize chat with welcome message, tip, and first unanswered question
      const initialMessages: ChatMessage[] = [
        {
          id: 'welcome',
          type: 'copilot',
          content: `Let's define your ${componentConfig?.componentLabel || component} together. I'll ask you ${questions.length} questions.`,
        },
        {
          id: 'tip',
          type: 'tip',
          content: 'The more detail you share, the better I can craft your strategic content. Don\'t worry about perfect wording - just share your thoughts naturally!',
        },
      ]

      // Add any previously answered questions to chat history
      for (let i = 0; i <= startIndex; i++) {
        const q = questions[i]
        const questionConfig = componentConfig?.questions[i]

        initialMessages.push({
          id: `q-${i}`,
          type: 'copilot',
          content: q.questionText,
          questionIndex: i,
          examples: questionConfig?.examples,
          helpText: questionConfig?.helpText,
        })

        if (q.answer && i < startIndex) {
          initialMessages.push({
            id: `a-${i}`,
            type: 'user',
            content: q.answer,
          })
        }
      }

      setChatMessages(initialMessages)

      // Pre-fill current answer if already answered
      const currentQ = questions[startIndex]
      if (currentQ?.answer) {
        setCurrentAnswer(currentQ.answer)
      } else {
        setCurrentAnswer('')
      }

      // If startMode is 'summary', go directly to summary view
      if (startMode === 'summary') {
        setViewState('summary')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load session')
    } finally {
      setIsLoading(false)
    }
  }

  const saveAnswer = useCallback(async (answer: string, questionIndex: number, nextQuestionIndex?: number) => {
    if (!session || !answer.trim()) return

    setIsSaving(true)
    const questions = session.questions as SessionQuestion[]
    const currentQ = questions[questionIndex]

    try {
      const res = await fetch(
        `/api/guided-session/${projectId}/${component}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            phase,
            questionId: currentQ.id,
            answer: answer,
            currentQuestion: nextQuestionIndex ?? questionIndex,
          }),
        }
      )

      const data = await res.json()

      if (!data.success) {
        throw new Error(data.error || 'Failed to save answer')
      }

      setSession(data.data.session)
      return data.data.session
    } catch (err) {
      console.error('Failed to save answer:', err)
    } finally {
      setIsSaving(false)
    }
  }, [session, projectId, component, phase])

  const MIN_ANSWER_LENGTH = 15

  const handleSendAnswer = async (forceSubmit = false) => {
    if (!session || !currentAnswer.trim() || isThinking) return

    const answer = currentAnswer.trim()

    if (!forceSubmit && answer.length < MIN_ANSWER_LENGTH) {
      setPendingAnswer(answer)
      setShowShallowAnswerPrompt(true)
      return
    }

    setShowShallowAnswerPrompt(false)
    setPendingAnswer('')

    const questions = session.questions as SessionQuestion[]

    // Add user's answer to chat
    setChatMessages(prev => [
      ...prev,
      {
        id: `a-${currentQuestionIndex}`,
        type: 'user',
        content: answer,
      },
    ])

    setCurrentAnswer('')

    if (currentQuestionIndex < questions.length - 1) {
      const nextIndex = currentQuestionIndex + 1
      await saveAnswer(answer, currentQuestionIndex, nextIndex)

      setIsThinking(true)
      await new Promise(resolve => setTimeout(resolve, 1000))

      setCurrentQuestionIndex(nextIndex)

      const nextQ = questions[nextIndex]
      const questionConfig = componentConfig?.questions[nextIndex]
      setChatMessages(prev => [
        ...prev,
        {
          id: `q-${nextIndex}`,
          type: 'copilot',
          content: nextQ.questionText,
          questionIndex: nextIndex,
          examples: questionConfig?.examples,
          helpText: questionConfig?.helpText,
        },
      ])

      setIsThinking(false)
    } else {
      await saveAnswer(answer, currentQuestionIndex)
      setViewState('summary')
    }
  }

  const handleProceedWithShallowAnswer = () => {
    setCurrentAnswer(pendingAnswer)
    setShowShallowAnswerPrompt(false)
    setTimeout(() => handleSendAnswer(true), 0)
  }

  const handleAddMoreDetail = () => {
    setShowShallowAnswerPrompt(false)
    setCurrentAnswer(pendingAnswer)
    setPendingAnswer('')
    inputRef.current?.focus()
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      if (currentAnswer.trim()) {
        handleSendAnswer()
      }
    }
  }

  const handleEditAnswer = (index: number) => {
    const questions = session?.questions as SessionQuestion[]
    const q = questions?.[index]
    if (q) {
      setViewState('chat')
      setCurrentQuestionIndex(index)
      setCurrentAnswer(q.answer || '')

      const newMessages: ChatMessage[] = [
        {
          id: 'welcome',
          type: 'copilot',
          content: `Let's define your ${componentConfig?.componentLabel || component} together. I'll ask you ${questions.length} questions.`,
        },
      ]

      for (let i = 0; i <= index; i++) {
        const question = questions[i]
        newMessages.push({
          id: `q-${i}`,
          type: 'copilot',
          content: question.questionText,
          questionIndex: i,
        })

        if (question.answer && i < index) {
          newMessages.push({
            id: `a-${i}`,
            type: 'user',
            content: question.answer,
          })
        }
      }

      setChatMessages(newMessages)
    }
  }

  const handleGenerate = async () => {
    if (!session) return

    setViewState('generating')
    setIsGenerating(true)
    setGeneratedContent('')

    try {
      const questions = session.questions as SessionQuestion[]
      const answers = questions.map(q => ({
        questionId: q.id,
        question: q.questionText,
        whatItCaptures: q.whatItCaptures,
        answer: q.answer || '',
      }))

      const res = await fetch(
        `/api/guided-session/${projectId}/${component}/generate`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            phase,
            answers,
            feedback: feedback || undefined,
          }),
        }
      )

      if (!res.ok) {
        throw new Error('Failed to generate content')
      }

      const reader = res.body?.getReader()
      const decoder = new TextDecoder()

      if (!reader) {
        throw new Error('No response body')
      }

      let fullContent = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        const chunk = decoder.decode(value)
        const lines = chunk.split('\n')

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6))
              if (data.type === 'chunk') {
                fullContent += data.text
                setGeneratedContent(fullContent)
              } else if (data.type === 'complete') {
                setGeneratedContent(data.content || fullContent)
                setViewState('review')
              } else if (data.type === 'error') {
                throw new Error(data.error)
              }
            } catch (e) {
              // Skip non-JSON lines
            }
          }
        }
      }

      setViewState('review')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate content')
      setViewState('summary')
    } finally {
      setIsGenerating(false)
    }
  }

  const handleRegenerate = () => {
    handleGenerate()
  }

  // Determine component navigation
  const currentComponentIndex = phase === 'foundation'
    ? FOUNDATION_COMPONENT_ORDER.indexOf(component)
    : -1
  const isLastComponent = currentComponentIndex === FOUNDATION_COMPONENT_ORDER.length - 1
  const nextComponent = currentComponentIndex >= 0 && currentComponentIndex < FOUNDATION_COMPONENT_ORDER.length - 1
    ? FOUNDATION_COMPONENT_ORDER[currentComponentIndex + 1]
    : null
  const nextComponentLabel = nextComponent ? COMPONENT_LABELS[nextComponent] : null

  const markSessionCompleted = async () => {
    try {
      await fetch(`/api/guided-session/${projectId}/${component}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phase, status: 'completed' }),
      })
    } catch (err) {
      console.error('Failed to mark session as completed:', err)
    }

    if (onSessionStatusChange) {
      onSessionStatusChange('completed')
    }
  }

  const handleSaveAndExit = async () => {
    await markSessionCompleted()
    onComplete(generatedContent)
  }

  const handleSaveAndContinue = async () => {
    await markSessionCompleted()

    if (isLastComponent && onFoundationComplete) {
      onFoundationComplete(generatedContent)
    } else if (nextComponent && onContinueToNext) {
      onContinueToNext(nextComponent, generatedContent)
    } else {
      onComplete(generatedContent)
    }
  }

  const questions = (session?.questions || []) as SessionQuestion[]
  const answeredCount = questions.filter((q) => q.answer && q.answer.trim() !== '').length
  const totalQuestions = questions.length

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-12">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto mb-4"></div>
          <p className="text-slate-500">Loading session...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-700">{error}</p>
          <button
            onClick={loadSession}
            className="mt-2 text-sm text-red-600 hover:text-red-700 underline"
          >
            Try again
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-[600px]">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-gradient-to-r from-indigo-50 to-purple-50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-100 flex items-center justify-center">
            <span className="text-xl">💬</span>
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {componentConfig?.componentLabel || component}
            </h2>
            <p className="text-sm text-slate-500">
              {viewState === 'chat' && `Question ${currentQuestionIndex + 1} of ${totalQuestions}`}
              {viewState === 'summary' && 'Review Answers'}
              {viewState === 'generating' && 'Generating...'}
              {viewState === 'review' && 'Review & Refine'}
            </p>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {viewState === 'chat' ? (
          <ChatView
            messages={chatMessages}
            chatEndRef={chatEndRef}
            isThinking={isThinking}
          />
        ) : viewState === 'summary' ? (
          <SummaryView
            questions={questions}
            componentLabel={componentConfig?.componentLabel || component}
            onEdit={handleEditAnswer}
            onGenerate={handleGenerate}
            isLoading={isGenerating}
          />
        ) : viewState === 'generating' ? (
          <GeneratingView
            content={generatedContent}
            componentLabel={componentConfig?.componentLabel || component}
          />
        ) : (
          <ReviewView
            content={generatedContent}
            onSaveAndExit={handleSaveAndExit}
            onSaveAndContinue={handleSaveAndContinue}
            isLastComponent={isLastComponent}
            nextComponentLabel={nextComponentLabel}
            showContinueOption={phase === 'foundation' && (!!onContinueToNext || !!onFoundationComplete)}
            projectId={projectId}
            componentId={component}
            onContentUpdate={setGeneratedContent}
          />
        )}
      </div>

      {/* Footer - Chat Input (only in chat view) */}
      {viewState === 'chat' && (
        <div className="border-t border-slate-200 px-4 py-4 bg-white">
          {showShallowAnswerPrompt && (
            <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-lg">
              <p className="text-sm text-amber-800 mb-2">
                Your answer seems brief. Adding more detail will help generate better content.
              </p>
              <div className="flex gap-2">
                <button
                  onClick={handleAddMoreDetail}
                  className="flex-1 px-3 py-1.5 text-xs font-semibold text-amber-700 bg-white border border-amber-300 rounded-md hover:bg-amber-50 transition-colors"
                >
                  Add More Detail
                </button>
                <button
                  onClick={handleProceedWithShallowAnswer}
                  className="px-3 py-1.5 text-xs font-semibold text-amber-600 hover:text-amber-700 transition-colors"
                >
                  Continue Anyway
                </button>
              </div>
            </div>
          )}

          {/* Progress bar */}
          <div className="h-1 bg-slate-200 rounded-full mb-4 overflow-hidden">
            <div
              className="h-full bg-indigo-600 rounded-full transition-all duration-300"
              style={{ width: `${((answeredCount) / totalQuestions) * 100}%` }}
            />
          </div>

          {/* Input area */}
          <div className="flex gap-2">
            <textarea
              ref={inputRef}
              value={currentAnswer}
              onChange={(e) => setCurrentAnswer(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Type your answer..."
              className="flex-1 min-h-[60px] max-h-[120px] resize-none px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-sm"
              rows={2}
            />
            <Button
              variant="primary"
              onClick={() => handleSendAnswer()}
              disabled={!currentAnswer.trim() || isSaving || showShallowAnswerPrompt}
              className="self-end px-4"
            >
              {isSaving ? (
                <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
              ) : (
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                </svg>
              )}
            </Button>
          </div>
          <p className="mt-2 text-xs text-slate-400">
            Press Enter to send, Shift+Enter for new line
          </p>
        </div>
      )}
    </div>
  )
}

// Chat View Component
function ChatView({
  messages,
  chatEndRef,
  isThinking,
}: {
  messages: ChatMessage[]
  chatEndRef: React.RefObject<HTMLDivElement | null>
  isThinking?: boolean
}) {
  return (
    <div className="p-4 space-y-4">
      {messages.map((message) => (
        <div key={message.id}>
          {message.type === 'tip' && (
            <div className="flex justify-start">
              <div className="max-w-[90%] rounded-xl px-4 py-3 bg-amber-50 border border-amber-200">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-amber-600">💡</span>
                  <span className="text-xs font-semibold text-amber-700">Tip</span>
                </div>
                <p className="text-sm text-amber-800">{message.content}</p>
              </div>
            </div>
          )}

          {message.type === 'user' && (
            <div className="flex justify-end">
              <div className="max-w-[85%] rounded-2xl px-4 py-3 bg-indigo-600 text-white rounded-br-md">
                <p className="text-sm whitespace-pre-wrap">{message.content}</p>
              </div>
            </div>
          )}

          {message.type === 'copilot' && (
            <div className="flex justify-start">
              <div className="max-w-[90%] space-y-2">
                <div className="rounded-2xl px-4 py-3 bg-slate-100 text-slate-800 rounded-bl-md">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-medium text-indigo-600">Copilot</span>
                  </div>
                  <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                </div>

                {message.examples && message.examples.length > 0 && (
                  <div className="ml-2 pl-3 border-l-2 border-slate-200">
                    <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mb-1.5">
                      Examples to inspire you:
                    </p>
                    <div className="space-y-1">
                      {message.examples.slice(0, 3).map((example, idx) => (
                        <p key={idx} className="text-xs text-slate-500 leading-relaxed">
                          • {example}
                        </p>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      ))}

      {isThinking && (
        <div className="flex justify-start">
          <div className="rounded-2xl px-4 py-3 bg-slate-100 rounded-bl-md">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-medium text-indigo-600">Copilot</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
              <span className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
              <span className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
          </div>
        </div>
      )}

      <div ref={chatEndRef} />
    </div>
  )
}

// Summary View Component
function SummaryView({
  questions,
  componentLabel,
  onEdit,
  onGenerate,
  isLoading,
}: {
  questions: SessionQuestion[]
  componentLabel: string
  onEdit: (index: number) => void
  onGenerate: () => void
  isLoading: boolean
}) {
  return (
    <div className="p-6">
      <div className="mb-6">
        <div className="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center mb-4">
          <svg className="w-6 h-6 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <h3 className="text-xl font-bold text-slate-900 mb-2">
          Review Your Answers
        </h3>
        <p className="text-slate-500">
          Here's what you shared about {componentLabel}. Click any answer to edit, then generate your content.
        </p>
      </div>

      <div className="space-y-3 mb-6">
        {questions.map((q, index) => (
          <div
            key={q.id}
            className="bg-slate-50 rounded-lg p-4 border border-slate-200 hover:border-indigo-300 transition-colors cursor-pointer group"
            onClick={() => onEdit(index)}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-slate-500 mb-1">
                  Q{index + 1}: {q.whatItCaptures}
                </p>
                <p className="text-sm text-slate-800 truncate">
                  {q.answer || '(No answer)'}
                </p>
              </div>
              <button
                className="p-1.5 text-slate-400 hover:text-indigo-600 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0"
                onClick={(e) => {
                  e.stopPropagation()
                  onEdit(index)
                }}
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                </svg>
              </button>
            </div>
          </div>
        ))}
      </div>

      <Button
        variant="primary"
        onClick={onGenerate}
        isLoading={isLoading}
        className="w-full"
      >
        Generate {componentLabel}
      </Button>
    </div>
  )
}

// Generating View Component
function GeneratingView({ content, componentLabel }: { content: string; componentLabel: string }) {
  return (
    <div className="flex flex-col items-center justify-center h-full min-h-[300px] p-6">
      <div className="text-center mb-8">
        <div className="relative mx-auto mb-8">
          <div className="w-14 h-14 rounded-full border-4 border-indigo-100 border-t-indigo-600 animate-spin" />
          <div className="absolute inset-0 w-14 h-14 rounded-full bg-indigo-100/50 blur-xl animate-pulse" />
        </div>

        <p className="text-xs font-bold text-indigo-600 uppercase tracking-widest mb-2">
          Strategy Copilot
        </p>
        <h3 className="text-xl font-bold text-slate-800">
          Generating {componentLabel}
        </h3>
      </div>

      {content && (
        <div className="w-full max-w-md">
          <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 max-h-48 overflow-y-auto">
            <p className="text-sm text-slate-600 whitespace-pre-wrap leading-relaxed">{content}</p>
          </div>
        </div>
      )}
    </div>
  )
}

// Review View Component — Chat-based refinement experience
interface EmbeddedReviewChatMessage {
  role: 'copilot' | 'user'
  content: string
  generatedContent?: string
}

function ReviewView({
  content,
  onSaveAndExit,
  onSaveAndContinue,
  isLastComponent,
  nextComponentLabel,
  showContinueOption,
  projectId,
  componentId,
  onContentUpdate,
}: {
  content: string
  onSaveAndExit: () => void
  onSaveAndContinue: () => void
  isLastComponent: boolean
  nextComponentLabel: string | null
  showContinueOption: boolean
  projectId: string
  componentId: string
  onContentUpdate: (newContent: string) => void
}) {
  const [messages, setMessages] = useState<EmbeddedReviewChatMessage[]>([
    { role: 'copilot', content: "Here's your generated content. You can refine it by chatting with me, or save when you're happy with it.", generatedContent: content },
  ])
  const [input, setInput] = useState('')
  const [isRefining, setIsRefining] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const QUICK_REFINEMENTS = [
    { label: 'Make concise', prompt: 'Make this more concise while keeping the key message' },
    { label: 'More professional', prompt: 'Make this more professional and polished' },
    { label: 'Simplify', prompt: 'Simplify the language to be more accessible' },
  ]

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isRefining])

  useEffect(() => {
    setTimeout(() => textareaRef.current?.focus(), 300)
  }, [])

  const getLatestContent = () => {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].generatedContent) return messages[i].generatedContent!
    }
    return content
  }

  const handleRefine = async (refinementRequest: string) => {
    if (!refinementRequest.trim() || isRefining) return

    setMessages(prev => [...prev, { role: 'user', content: refinementRequest }])
    setInput('')
    if (textareaRef.current) {
      textareaRef.current.style.height = ''
    }
    setIsRefining(true)

    try {
      const latestContent = getLatestContent()

      const response = await fetch('/api/foundation/refine-component', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId,
          component: componentId,
          currentContent: latestContent,
          refinementRequest,
          chatHistory: messages
            .filter(m => !m.generatedContent)
            .slice(-4)
            .map(m => ({ role: m.role === 'copilot' ? 'ai' as const : 'user' as const, content: m.content })),
        }),
      })

      if (!response.ok) throw new Error('Refinement failed')

      const data = await response.json()
      const refinedContent = data.refinedContent

      // Build confirmation message that echoes what the user asked
      const shortRequest = refinementRequest.length > 80
        ? refinementRequest.substring(0, 80) + '...'
        : refinementRequest
      setMessages(prev => [...prev, {
        role: 'copilot',
        content: `Here's the refined version — ${shortRequest.toLowerCase()}:`,
        generatedContent: refinedContent,
      }])

      onContentUpdate(refinedContent)
    } catch {
      setMessages(prev => [...prev, {
        role: 'copilot',
        content: 'Sorry, refinement failed. Please try again.',
      }])
    } finally {
      setIsRefining(false)
    }
  }

  return (
    <div className="flex flex-col h-full">
      {/* Scrollable chat area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((message, index) => (
          <div key={index}>
            {message.role === 'user' ? (
              <div className="flex justify-end">
                <div className="max-w-[85%] rounded-2xl px-4 py-3 bg-indigo-600 text-white rounded-br-md">
                  <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                </div>
              </div>
            ) : (
              <div className="flex justify-start">
                <div className="max-w-[90%] space-y-2">
                  <div className="rounded-2xl px-4 py-3 bg-slate-100 text-slate-800 rounded-bl-md">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-medium text-indigo-600">Copilot</span>
                    </div>
                    <p className="text-sm">{message.content}</p>
                  </div>
                  {message.generatedContent && (
                    <div className="ml-2 bg-white rounded-xl p-4 border border-slate-200 shadow-sm">
                      <p className="text-sm text-slate-700 whitespace-pre-wrap">{message.generatedContent}</p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        ))}

        {isRefining && (
          <div className="flex justify-start">
            <div className="rounded-2xl px-4 py-3 bg-slate-100 rounded-bl-md">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-medium text-indigo-600">Copilot</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Quick refinement chips */}
      <div className="px-4 py-2 border-t border-slate-100 flex-shrink-0">
        <div className="flex flex-wrap gap-2">
          {QUICK_REFINEMENTS.map((item) => (
            <button
              key={item.label}
              onClick={() => handleRefine(item.prompt)}
              disabled={isRefining}
              className="px-3 py-1.5 text-xs font-medium bg-indigo-50 text-indigo-700 rounded-lg hover:bg-indigo-100 transition-colors disabled:opacity-50"
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Chat input */}
      <div className="px-4 py-3 border-t border-slate-200 bg-white flex-shrink-0">
        <div className="flex items-end gap-2">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => {
              setInput(e.target.value)
              e.target.style.height = 'auto'
              e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px'
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                handleRefine(input)
              }
            }}
            placeholder="Ask to refine the content..."
            disabled={isRefining}
            className="flex-1 px-3 py-2 bg-slate-50 rounded-xl border border-slate-200 outline-none resize-none text-sm placeholder:text-slate-400 focus:ring-2 focus:ring-indigo-500 focus:border-transparent disabled:opacity-50"
            rows={1}
            style={{ minHeight: '40px', maxHeight: '120px' }}
          />
          <button
            onClick={() => handleRefine(input)}
            disabled={!input.trim() || isRefining}
            className="p-2.5 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-colors disabled:opacity-50"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </button>
        </div>
        <p className="mt-1.5 text-[10px] text-slate-400">
          Enter to refine, Shift+Enter for new line
        </p>
      </div>

      {/* Sticky save buttons */}
      <div className="px-4 py-3 border-t border-slate-200 bg-slate-50 flex-shrink-0 space-y-2">
        {showContinueOption && (
          <button
            onClick={onSaveAndContinue}
            disabled={isRefining}
            className="w-full px-4 py-3 text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-colors disabled:opacity-50 disabled:bg-indigo-400 flex items-center justify-center gap-2 shadow-lg shadow-indigo-200 font-semibold"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            Save & Continue
          </button>
        )}

        <button
          onClick={onSaveAndExit}
          disabled={isRefining}
          className={`w-full px-4 py-2.5 text-sm font-semibold rounded-xl transition-colors disabled:opacity-50 flex items-center justify-center gap-2 ${
            showContinueOption
              ? 'text-slate-600 bg-white border border-slate-200 hover:border-slate-300 hover:bg-white/80'
              : 'text-white bg-indigo-600 hover:bg-indigo-700 shadow-lg shadow-indigo-200'
          }`}
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
          </svg>
          Save & Exit
        </button>
      </div>
    </div>
  )
}
