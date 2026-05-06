'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { createPortal } from 'react-dom'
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

interface GuidedSessionPanelProps {
  isOpen: boolean
  onClose: () => void
  projectId: string
  phase: string
  component: string
  onComplete: (generatedContent: string) => void
  onSessionStatusChange?: (status: 'in_progress' | 'completed' | null) => void
  onContinueToNext?: (nextComponent: string, generatedContent: string) => void
  onFoundationComplete?: (generatedContent: string) => void
  startMode?: 'chat' | 'summary' | 'fresh'
  componentStates?: Record<string, 'in_progress' | 'completed'> // Status of all Foundation components
  // AI Refine mode props
  panelMode?: 'guided' | 'refine' | 'idle'
  refineContent?: string
  refineComponentName?: string
  onRefineComplete?: (newContent: string) => void
  hasExistingContent?: boolean // True when component already has content (for cancel & restore)
  onCancelSession?: () => void // Cancel current session and restore previous state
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

type ViewState = 'chat' | 'summary' | 'generating' | 'review' | 'refine' | 'idle'

export default function GuidedSessionPanel({
  isOpen,
  onClose,
  projectId,
  phase,
  component,
  onComplete,
  onSessionStatusChange,
  onContinueToNext,
  onFoundationComplete,
  startMode = 'chat',
  componentStates = {},
  panelMode = 'guided',
  refineContent = '',
  refineComponentName = '',
  onRefineComplete,
  hasExistingContent = false,
  onCancelSession,
}: GuidedSessionPanelProps) {
  const [mounted, setMounted] = useState(false)
  const [isVisible, setIsVisible] = useState(false) // For slide animation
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
  const [waitingToStart, setWaitingToStart] = useState(true) // Wait for user to click "Let's Begin"
  const [isTransitioning, setIsTransitioning] = useState(false) // For smooth component transitions
  const [panelSize, setPanelSize] = useState<'default' | 'expanded' | 'maximized'>('default')
  const [transitionMessage, setTransitionMessage] = useState('')
  const chatEndRef = useRef<HTMLDivElement | null>(null)
  const inputRef = useRef<HTMLTextAreaElement | null>(null)
  const prevComponentRef = useRef(component)
  const initialSessionStatusRef = useRef<string | null>(null) // Issue #7: Track initial status to avoid downgrading

  // Get component config
  const componentConfig = getComponentQuestions(component)

  // Auto-save key for current input
  const autoSaveKey = `copilot-draft-${projectId}-${component}`

  useEffect(() => {
    setMounted(true)
  }, [])

  // Auto-save typed input every 3 seconds
  useEffect(() => {
    if (!currentAnswer.trim() || viewState !== 'chat' || waitingToStart) return

    const timer = setTimeout(() => {
      try {
        localStorage.setItem(autoSaveKey, currentAnswer)
      } catch {
        // localStorage might be full or unavailable
      }
    }, 3000)

    return () => clearTimeout(timer)
  }, [currentAnswer, autoSaveKey, viewState, waitingToStart])

  // Restore draft from localStorage on mount
  useEffect(() => {
    if (mounted && viewState === 'chat' && !waitingToStart && !currentAnswer) {
      try {
        const draft = localStorage.getItem(autoSaveKey)
        if (draft) {
          setCurrentAnswer(draft)
        }
      } catch {
        // localStorage might be unavailable
      }
    }
  }, [mounted, viewState, waitingToStart, autoSaveKey])

  // Clear draft when answer is successfully submitted
  const clearAutoSaveDraft = useCallback(() => {
    try {
      localStorage.removeItem(autoSaveKey)
    } catch {
      // localStorage might be unavailable
    }
  }, [autoSaveKey])

  // Slide-in animation trigger
  useEffect(() => {
    if (isOpen && mounted) {
      // Small delay to ensure DOM is ready, then trigger slide-in
      const timer = setTimeout(() => setIsVisible(true), 10)
      return () => clearTimeout(timer)
    } else {
      setIsVisible(false)
    }
  }, [isOpen, mounted])

  // Smooth component transition effect
  // Only applies to guided mode — refine/idle modes handle their own state
  useEffect(() => {
    if (prevComponentRef.current !== component && isOpen && panelMode === 'guided') {
      // FIX: Mark that we're handling a transition so the main effect skips loadSession
      isHandlingTransitionRef.current = true

      // Component changed - show transition
      const newLabel = COMPONENT_LABELS[component] || component
      setTransitionMessage(`Moving to ${newLabel}...`)
      setIsTransitioning(true)

      // After a brief transition, reload the session
      const timer = setTimeout(() => {
        setIsTransitioning(false)
        setTransitionMessage('')
        loadSession()
        // Clear the flag after loading
        isHandlingTransitionRef.current = false
      }, 600)

      prevComponentRef.current = component
      return () => {
        clearTimeout(timer)
        isHandlingTransitionRef.current = false
      }
    }
    prevComponentRef.current = component
  }, [component, isOpen, panelMode])

  // Auto-scroll chat to bottom (including when thinking indicator appears)
  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [chatMessages, isThinking])

  // Focus input when new question appears
  useEffect(() => {
    if (viewState === 'chat' && inputRef.current) {
      inputRef.current.focus()
    }
  }, [currentQuestionIndex, viewState])

  // Track if we're handling a component transition (use ref to avoid re-renders)
  const isHandlingTransitionRef = useRef(false)

  // Load or create session when panel opens
  useEffect(() => {
    // Only load sessions in guided mode — refine and idle modes handle their own state
    if (isOpen && projectId && component && !isHandlingTransitionRef.current && panelMode === 'guided') {
      loadSession()
    }
    // In refine/idle mode, we don't load a session, so set isLoading to false
    if (isOpen && (panelMode === 'refine' || panelMode === 'idle')) {
      setIsLoading(false)
    }
  }, [isOpen, projectId, component, panelMode])

  // Handle escape key (Issue #8: dismiss shallow answer prompt first)
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        // Issue #8: If shallow answer prompt is showing, dismiss it instead of closing panel
        if (showShallowAnswerPrompt) {
          setShowShallowAnswerPrompt(false)
          inputRef.current?.focus()
          return
        }
        handleTryClose()
      }
    }
    document.addEventListener('keydown', handleEscape)
    return () => document.removeEventListener('keydown', handleEscape)
  }, [isOpen, showShallowAnswerPrompt])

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
      // Issue #7: Remember the session status when it was loaded
      initialSessionStatusRef.current = sessionData.status

      const questions = sessionData.questions as SessionQuestion[]
      const startIndex = sessionData.currentQuestion || 0
      setCurrentQuestionIndex(startIndex)

      // Check if session has any progress
      const hasExistingProgress = startIndex > 0 || questions.some(q => q.answer && q.answer.trim() !== '')

      // FIX: Check if ALL questions have been answered - should go to summary view
      const allQuestionsAnswered = questions.length > 0 && questions.every(q => q.answer && q.answer.trim() !== '')

      // Initialize chat with welcome message and tip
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

      // If there's existing progress, show questions and answers
      if (hasExistingProgress) {
        setWaitingToStart(false)

        // Add any previously answered questions to chat history
        for (let i = 0; i <= startIndex; i++) {
          const q = questions[i]
          // Get examples from the component config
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
      } else {
        // No progress - wait for user to click "Let's Begin"
        setWaitingToStart(true)
      }

      setChatMessages(initialMessages)

      // Pre-fill current answer if already answered
      const currentQ = questions[startIndex]
      if (currentQ?.answer) {
        setCurrentAnswer(currentQ.answer)
      } else {
        setCurrentAnswer('')
      }

      // Determine the appropriate view state
      // Priority: 1) startMode='summary' explicit request, 2) all questions answered, 3) default to chat
      if (startMode === 'summary') {
        setViewState('summary')
      } else if (allQuestionsAnswered) {
        // FIX: If all questions are answered, go directly to summary view
        // This handles the case where user refreshes after completing all questions but before generating
        console.log('[Session] All questions answered, going to summary view')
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
            // Save the next question index so resume starts at the right place
            currentQuestion: nextQuestionIndex ?? questionIndex,
          }),
        }
      )

      const data = await res.json()

      if (!data.success) {
        throw new Error(data.error || 'Failed to save answer')
      }

      setSession(data.data.session)
      // Clear the auto-saved draft since answer was successfully submitted
      clearAutoSaveDraft()
      return data.data.session
    } catch (err) {
      console.error('Failed to save answer:', err)
    } finally {
      setIsSaving(false)
    }
  }, [session, projectId, component, phase, clearAutoSaveDraft])

  // Minimum character threshold for a meaningful answer
  const MIN_ANSWER_LENGTH = 15

  const handleSendAnswer = async (forceSubmit = false) => {
    if (!session || !currentAnswer.trim() || isThinking) return

    const answer = currentAnswer.trim()

    // Check for shallow answer (unless forced)
    if (!forceSubmit && answer.length < MIN_ANSWER_LENGTH) {
      setPendingAnswer(answer)
      setShowShallowAnswerPrompt(true)
      return
    }

    // Close shallow answer prompt if open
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

    // Clear the input immediately
    setCurrentAnswer('')
    // Reset textarea height back to default
    if (inputRef.current) {
      inputRef.current.style.height = ''
    }

    // Check if there are more questions
    if (currentQuestionIndex < questions.length - 1) {
      const nextIndex = currentQuestionIndex + 1

      // Save the answer WITH the next question index so resume works correctly
      await saveAnswer(answer, currentQuestionIndex, nextIndex)

      // Show thinking indicator
      setIsThinking(true)

      // Wait a moment to simulate thinking (makes it feel more natural)
      await new Promise(resolve => setTimeout(resolve, 1000))

      // Move to next question
      setCurrentQuestionIndex(nextIndex)

      // Add next question to chat with examples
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
      // Save the last answer (no next question)
      await saveAnswer(answer, currentQuestionIndex)
      // All questions answered - show summary
      setViewState('summary')
    }
  }

  // Handle proceeding with shallow answer
  const handleProceedWithShallowAnswer = () => {
    setCurrentAnswer(pendingAnswer)
    setShowShallowAnswerPrompt(false)
    // Force submit without length check
    setTimeout(() => handleSendAnswer(true), 0)
  }

  // Handle adding more detail
  const handleAddMoreDetail = () => {
    setShowShallowAnswerPrompt(false)
    // Keep the pending answer in the input
    setCurrentAnswer(pendingAnswer)
    setPendingAnswer('')
    // Focus the input
    inputRef.current?.focus()
  }

  // Handle clicking "Let's Begin" to start the session
  const handleStartSession = () => {
    if (!session) return
    const questions = session.questions as SessionQuestion[]
    const questionConfig = componentConfig?.questions[0]

    // Add the first question to chat
    setChatMessages(prev => [
      ...prev,
      {
        id: `q-0`,
        type: 'copilot',
        content: questions[0].questionText,
        questionIndex: 0,
        examples: questionConfig?.examples,
        helpText: questionConfig?.helpText,
      },
    ])

    setWaitingToStart(false)
    // Focus input after a short delay
    setTimeout(() => inputRef.current?.focus(), 100)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      // If shallow answer prompt is showing, Enter = Add More Detail
      if (showShallowAnswerPrompt) {
        handleAddMoreDetail()
        return
      }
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

      // Rebuild chat up to this question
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

      console.log('[SSE] Starting generation for component:', component)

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

      // Handle streaming response with proper SSE buffering
      const reader = res.body?.getReader()
      const decoder = new TextDecoder()

      if (!reader) {
        throw new Error('No response body')
      }

      let fullContent = ''
      let receivedComplete = false
      let buffer = '' // Buffer for incomplete SSE messages

      while (true) {
        const { done, value } = await reader.read()
        if (done) {
          console.log('[SSE] Stream ended. receivedComplete:', receivedComplete, 'fullContent length:', fullContent.length)
          break
        }

        // Append new data to buffer (use stream: true to handle multi-byte chars)
        buffer += decoder.decode(value, { stream: true })

        // SSE messages are separated by double newlines
        // Split on \n\n but keep incomplete messages in buffer
        const messages = buffer.split('\n\n')

        // The last element might be incomplete, keep it in buffer
        buffer = messages.pop() || ''

        for (const message of messages) {
          if (!message.trim()) continue

          // Each message can have multiple lines (though SSE typically has one data line)
          const lines = message.split('\n')

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              const jsonStr = line.slice(6).trim()
              if (!jsonStr) continue

              let data
              try {
                data = JSON.parse(jsonStr)
              } catch (parseError) {
                // JSON parse error - log and continue
                console.error('[SSE] Failed to parse JSON:', jsonStr.substring(0, 100), parseError)
                continue
              }

              console.log('[SSE] Parsed event type:', data.type)

              if (data.type === 'chunk') {
                fullContent += data.text
                setGeneratedContent(fullContent)
              } else if (data.type === 'complete') {
                const finalContent = data.content || fullContent
                console.log('[SSE] Complete event received. Content length:', finalContent.length)
                setGeneratedContent(finalContent)
                receivedComplete = true
                setViewState('review')
              } else if (data.type === 'error') {
                console.error('[SSE] Error event:', data.error)
                throw new Error(data.error)
              }
            }
          }
        }
      }

      // Process any remaining data in buffer
      if (buffer.trim()) {
        console.log('[SSE] Processing remaining buffer:', buffer.substring(0, 100))
        const lines = buffer.split('\n')
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const jsonStr = line.slice(6).trim()
            if (!jsonStr) continue

            let data
            try {
              data = JSON.parse(jsonStr)
            } catch (parseError) {
              // Ignore parse errors in final buffer cleanup
              console.warn('[SSE] Final buffer parse error (ignored):', parseError)
              continue
            }

            console.log('[SSE] Late parsed event type:', data.type)

            if (data.type === 'chunk') {
              fullContent += data.text
              setGeneratedContent(fullContent)
            } else if (data.type === 'complete') {
              const finalContent = data.content || fullContent
              console.log('[SSE] Late complete event. Content length:', finalContent.length)
              setGeneratedContent(finalContent)
              receivedComplete = true
            } else if (data.type === 'error') {
              console.error('[SSE] Late error event:', data.error)
              throw new Error(data.error)
            }
          }
        }
      }

      // If we got content but didn't receive complete event, still show review
      if (!receivedComplete && fullContent) {
        console.warn('[SSE] No complete event received, using streamed content. Length:', fullContent.length)
        setGeneratedContent(fullContent)
      }

      // Final validation
      if (!fullContent && !receivedComplete) {
        console.error('[SSE] Generation failed - no content received')
        throw new Error('No content was generated. Please try again.')
      }

      console.log('[SSE] Generation complete. Final content length:', fullContent.length)
      setViewState('review')
    } catch (err) {
      console.error('[SSE] Generation error:', err)
      setError(err instanceof Error ? err.message : 'Failed to generate content')
      setViewState('summary')
    } finally {
      setIsGenerating(false)
    }
  }

  const handleRegenerate = () => {
    handleGenerate()
  }

  // Determine component navigation for Foundation phase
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

    // Notify parent that session is completed
    if (onSessionStatusChange) {
      onSessionStatusChange('completed')
    }
  }

  const handleSaveAndExit = async () => {
    // Validate content exists before saving
    if (!generatedContent || generatedContent.trim() === '') {
      console.error('[Save] Attempted to save empty content')
      setError('No content to save. Please generate content first.')
      return
    }
    console.log('[Save] handleSaveAndExit - saving content length:', generatedContent.length)
    await markSessionCompleted()
    onComplete(generatedContent)
    onClose()
  }

  const handleSaveAndContinue = async () => {
    // Validate content exists before saving
    if (!generatedContent || generatedContent.trim() === '') {
      console.error('[Save] Attempted to save empty content')
      setError('No content to save. Please generate content first.')
      return
    }
    console.log('[Save] handleSaveAndContinue - saving content length:', generatedContent.length)
    await markSessionCompleted()

    if (isLastComponent && onFoundationComplete) {
      // Last component - trigger Foundation celebration
      onFoundationComplete(generatedContent)
    } else if (nextComponent && onContinueToNext) {
      // Continue to next component
      onContinueToNext(nextComponent, generatedContent)
    } else {
      // Fallback to regular apply
      onComplete(generatedContent)
      onClose()
    }
  }

  // Legacy handler for backward compatibility
  const handleApply = async () => {
    await handleSaveAndExit()
  }

  // Check if there's any progress in the session
  const hasProgress = () => {
    if (!session) return false
    const questions = session.questions as SessionQuestion[]
    return questions.some(q => q.answer && q.answer.trim() !== '')
  }

  // Close directly without prompting
  const handleTryClose = () => {
    handleCloseComplete()
  }

  // Actually close and reset state
  const handleCloseComplete = async () => {
    // FIX: Only save in_progress status for guided mode, NOT for refine or revise mode
    // In refine mode, canceling should NOT change the session status
    // In revise mode (startMode='summary'), canceling should preserve the completed status
    // Issue #7: Don't downgrade if session was loaded as 'completed' and nothing changed
    const wasCompletedOnLoad = initialSessionStatusRef.current === 'completed'
    if (panelMode !== 'refine' && startMode !== 'summary' && !wasCompletedOnLoad && hasProgress() && session) {
      // Notify parent that there's a session in progress
      if (onSessionStatusChange) {
        onSessionStatusChange('in_progress')
      }
      // Also save status to database to ensure it persists
      try {
        await fetch(`/api/guided-session/${projectId}/${component}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ phase, status: 'in_progress' }),
        })
      } catch (err) {
        console.error('Failed to save in_progress status:', err)
      }
    }

    setViewState('chat')
    setCurrentQuestionIndex(0)
    setCurrentAnswer('')
    setSession(null)
    setChatMessages([])
    setGeneratedContent('')
    setFeedback('')
    onClose()
  }

  // Panel resize toggles (must be before early return to keep hook count stable)
  const toggleExpanded = useCallback(() => {
    setPanelSize(prev => {
      const next = prev === 'default' ? 'expanded' : 'default'
      window.dispatchEvent(new CustomEvent('copilot:resize', { detail: { expanded: next !== 'default' } }))
      return next
    })
  }, [])

  const toggleMaximized = useCallback(() => {
    setPanelSize(prev => {
      const next = prev === 'maximized' ? 'default' : 'maximized'
      window.dispatchEvent(new CustomEvent('copilot:resize', { detail: { expanded: next !== 'default' } }))
      return next
    })
  }, [])

  if (!isOpen || !mounted) return null

  const questions = (session?.questions || []) as SessionQuestion[]
  const answeredCount = questions.filter((q) => q.answer && q.answer.trim() !== '').length
  const totalQuestions = questions.length

  const panelContent = (
    <>
      {/* Panel - Slideout from right - NO background dimming */}
      <div
        className={`fixed top-0 right-0 h-full bg-white shadow-2xl border-l border-slate-200 z-[9999] flex flex-col transform transition-all duration-300 ease-out ${
          panelSize === 'maximized' ? 'left-[60px]' : panelSize === 'expanded' ? 'w-[55%] min-w-[500px] max-w-[900px]' : 'w-[35%] min-w-[400px] max-w-[550px]'
        } ${isVisible ? 'translate-x-0' : 'translate-x-full'}`}
      >
        {/* Header — compact single row */}
        <div className="border-b border-slate-200 px-4 py-3">
          <div className="flex items-center gap-3">
            {/* Step indicators */}
            {phase === 'foundation' && (
              <div className="flex items-center gap-1.5 flex-shrink-0">
                {FOUNDATION_COMPONENT_ORDER.map((comp, idx) => {
                  const isCurrentComponent = comp === component
                  const status = componentStates[comp]
                  const isCompleted = status === 'completed'
                  const isInProgress = status === 'in_progress'

                  return (
                    <div key={comp} className="flex items-center gap-1.5">
                      <div
                        className={`w-5 h-5 rounded-full flex items-center justify-center text-[8px] font-bold transition-all ${
                          isCurrentComponent
                            ? 'bg-indigo-600 text-white ring-2 ring-indigo-300 ring-offset-1'
                            : isCompleted
                            ? 'bg-emerald-500 text-white'
                            : isInProgress
                            ? 'bg-amber-400 text-white'
                            : 'bg-slate-200 text-slate-400'
                        }`}
                        title={`${COMPONENT_LABELS[comp]}: ${isCompleted ? 'Completed' : isInProgress ? 'In Progress' : 'Not Started'}`}
                      >
                        {isCompleted ? (
                          <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                          </svg>
                        ) : (
                          idx + 1
                        )}
                      </div>
                      {idx < FOUNDATION_COMPONENT_ORDER.length - 1 && (
                        <div className={`w-3 h-0.5 ${isCompleted ? 'bg-emerald-400' : 'bg-slate-200'}`} />
                      )}
                    </div>
                  )
                })}
              </div>
            )}

            {/* Title */}
            <h2 className="text-sm font-bold text-slate-900 flex-1 truncate">
              {componentConfig?.componentLabel || component}
            </h2>

            {/* Panel resize buttons */}
            <div className="flex items-center gap-0.5 flex-shrink-0">
              {/* Maximize toggle — square icon = full screen */}
              <button
                onClick={toggleMaximized}
                className={`p-1.5 hover:bg-slate-100 rounded-lg transition-colors ${panelSize === 'maximized' ? 'bg-slate-100' : ''}`}
                title={panelSize === 'maximized' ? 'Exit full width' : 'Full width'}
              >
                {panelSize === 'maximized' ? (
                  <svg className="w-4 h-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 9V4.5M9 9H4.5M15 9h4.5M15 9V4.5M9 15v4.5M9 15H4.5M15 15h4.5M15 15v4.5" />
                  </svg>
                ) : (
                  <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3.75h16.5v16.5H3.75z" />
                  </svg>
                )}
              </button>
              {/* Expand toggle — horizontal arrows = wider */}
              <button
                onClick={toggleExpanded}
                className={`p-1.5 hover:bg-slate-100 rounded-lg transition-colors ${panelSize === 'expanded' ? 'bg-slate-100' : ''}`}
                title={panelSize === 'expanded' ? 'Default size' : 'Expand panel'}
              >
                {panelSize === 'expanded' ? (
                  <svg className="w-4 h-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M18.75 12H5.25M9 8.25L5.25 12 9 15.75M15 8.25l3.75 3.75L15 15.75" />
                  </svg>
                ) : (
                  <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 15L12 18.75 15.75 15M8.25 9L12 5.25 15.75 9" transform="rotate(90 12 12)" />
                  </svg>
                )}
              </button>
              {/* Close — right chevron */}
              <button
                onClick={handleCloseComplete}
                className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                title="Collapse panel"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto">
          {/* Transition View - smooth animation between components */}
          {isTransitioning ? (
            <div className="flex flex-col items-center justify-center h-full animate-in fade-in duration-300">
              <div className="text-center">
                <div className="w-12 h-12 rounded-full bg-indigo-100 flex items-center justify-center mx-auto mb-4">
                  <svg className="w-6 h-6 text-indigo-600 animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                </div>
                <p className="text-slate-600 font-medium">{transitionMessage}</p>
              </div>
            </div>
          ) : isLoading ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto mb-4"></div>
                <p className="text-slate-500">Loading session...</p>
              </div>
            </div>
          ) : error ? (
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
          ) : panelMode === 'idle' ? (
            <IdleView onClose={handleCloseComplete} />
          ) : panelMode === 'refine' && refineContent !== undefined ? (
            <RefineView
              componentName={refineComponentName}
              currentContent={refineContent}
              onApply={(newContent) => {
                if (onRefineComplete) {
                  onRefineComplete(newContent)
                }
              }}
              onCancel={handleCloseComplete}
              projectId={projectId}
              componentId={component}
            />
          ) : viewState === 'chat' ? (
            <ChatView
              messages={chatMessages}
              chatEndRef={chatEndRef}
              isThinking={isThinking}
              waitingToStart={waitingToStart}
              onStart={handleStartSession}
              onCancelAndRestore={hasExistingContent && onCancelSession ? onCancelSession : undefined}
              componentLabel={componentConfig?.componentLabel || component}
              componentDescription={componentConfig?.description}
            />
          ) : viewState === 'summary' ? (
            <SummaryView
              questions={questions}
              componentLabel={componentConfig?.componentLabel || component}
              onEdit={handleEditAnswer}
              onGenerate={handleGenerate}
              onIgnore={handleCloseComplete}
              isLoading={isGenerating}
              isReviseMode={startMode === 'summary'}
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

        {/* Footer - Chat Input (only in chat view and after user clicks "Let's Begin") */}
        {!isLoading && !error && viewState === 'chat' && !waitingToStart && (
          <div className="border-t border-slate-200 px-4 py-4 bg-white">
            {/* Shallow answer prompt */}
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

            {/* Segmented Progress bar */}
            <div className="mb-3">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Progress</span>
                <span className="text-[10px] font-semibold text-slate-500">{answeredCount} of {totalQuestions} questions</span>
              </div>
              <div className="flex gap-1">
                {Array.from({ length: totalQuestions }).map((_, i) => (
                  <div
                    key={i}
                    className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${
                      i < answeredCount ? 'bg-indigo-600' : i === currentQuestionIndex ? 'bg-indigo-300' : 'bg-slate-200'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Input area */}
            <div className="flex gap-2">
              <textarea
                ref={inputRef}
                value={currentAnswer}
                onChange={(e) => {
                  if (!showShallowAnswerPrompt) {
                    setCurrentAnswer(e.target.value)
                    // Auto-expand: reset height then set to scrollHeight
                    e.target.style.height = 'auto'
                    e.target.style.height = Math.min(e.target.scrollHeight, 160) + 'px'
                  }
                }}
                onKeyDown={handleKeyDown}
                placeholder="Type your answer..."
                disabled={showShallowAnswerPrompt}
                className={`flex-1 min-h-[60px] max-h-[160px] resize-none px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-sm transition-opacity ${
                  showShallowAnswerPrompt ? 'opacity-50 cursor-not-allowed bg-slate-50' : ''
                }`}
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
    </>
  )

  return createPortal(panelContent, document.body)
}

// Chat View Component
function ChatView({
  messages,
  chatEndRef,
  isThinking,
  waitingToStart,
  onStart,
  onCancelAndRestore,
  componentLabel,
  componentDescription,
}: {
  messages: ChatMessage[]
  chatEndRef: React.RefObject<HTMLDivElement | null>
  isThinking?: boolean
  waitingToStart?: boolean
  onStart?: () => void
  onCancelAndRestore?: () => void
  componentLabel?: string
  componentDescription?: string
}) {
  // Handle Enter key to start (no modifier needed)
  useEffect(() => {
    if (!waitingToStart) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && onStart) {
        e.preventDefault()
        onStart()
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [waitingToStart, onStart])

  return (
    <div className="p-4 space-y-4">
      {/* Component Brief - Always shown at top, ABOVE copilot first message */}
      {componentLabel && componentDescription && (
        <div className="text-center py-4">
          <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-indigo-100 mb-2">
            <svg className="w-5 h-5 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h3 className="text-base font-bold text-slate-800 mb-1">{componentLabel}</h3>
          <p className="text-sm text-slate-600 max-w-sm mx-auto">{componentDescription}</p>
        </div>
      )}

      {messages.map((message) => (
        <div key={message.id}>
          {/* Tip message - special styling */}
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

          {/* User message */}
          {message.type === 'user' && (
            <div className="flex justify-end">
              <div className="max-w-[85%] rounded-2xl px-4 py-3 bg-indigo-600 text-white rounded-br-md">
                <p className="text-sm whitespace-pre-wrap">{message.content}</p>
              </div>
            </div>
          )}

          {/* Copilot question message */}
          {message.type === 'copilot' && (
            <div className="flex justify-start">
              <div className="max-w-[90%] space-y-2">
                {/* Main question bubble */}
                <div className="rounded-2xl px-4 py-3 bg-slate-100 text-slate-800 rounded-bl-md">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-medium text-indigo-600">Copilot</span>
                  </div>
                  <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                </div>

                {/* Examples section - shown below the question */}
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

      {/* Thinking indicator - animated dots */}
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

      {/* Let's Begin button - shown when waiting to start */}
      {waitingToStart && onStart && (
        <div className="flex flex-col items-center pt-4">
          <p className="text-xs text-slate-500 mb-4 text-center">
            Strategy Copilot will guide you through a series of questions to help define this component.
          </p>
          <button
            onClick={onStart}
            className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl shadow-lg shadow-indigo-200 transition-all duration-200 flex items-center gap-2 hover:scale-105"
          >
            <span>Let's Begin</span>
            <span className="flex items-center gap-0.5 px-1.5 py-0.5 bg-indigo-500 rounded text-[10px] font-mono">
              <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M3 10h10M13 6l4 4m0 0l-4 4m4-4H3" />
              </svg>
            </span>
          </button>
          {/* Cancel & Keep Original - shown when component already has content */}
          {onCancelAndRestore && (
            <button
              onClick={onCancelAndRestore}
              className="mt-4 text-xs text-slate-500 hover:text-slate-700 transition-colors"
            >
              Cancel & Keep Original
            </button>
          )}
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
  onIgnore,
  isLoading,
  isReviseMode,
}: {
  questions: SessionQuestion[]
  componentLabel: string
  onEdit: (index: number) => void
  onGenerate: () => void
  onIgnore?: () => void
  isLoading: boolean
  isReviseMode?: boolean
}) {
  // Cmd/Ctrl+Enter to generate
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && !isLoading) {
        e.preventDefault()
        onGenerate()
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onGenerate, isLoading])

  return (
    <div className="p-6">
      {/* Header */}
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

      {/* Answers list */}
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

      {/* Action buttons */}
      <div className="space-y-3">
        {/* Generate button with keyboard shortcut badge */}
        <button
          onClick={onGenerate}
          disabled={isLoading}
          className="w-full py-4 bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-semibold rounded-xl shadow-lg shadow-indigo-200 hover:shadow-xl hover:-translate-y-0.5 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3"
        >
          {isLoading ? (
            <>
              <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              <span>Generating...</span>
            </>
          ) : (
            <>
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
              </svg>
              <span>Generate {componentLabel}</span>
              <span className="inline-flex items-center gap-0.5 px-2 py-1 bg-white/20 backdrop-blur-sm rounded-md text-[11px] font-medium border border-white/30">
                <kbd className="font-sans">⌘</kbd>
                <kbd className="font-sans">↵</kbd>
              </span>
            </>
          )}
        </button>

        {/* Ignore Changes button - only shown in revise mode */}
        {isReviseMode && onIgnore && (
          <button
            onClick={onIgnore}
            disabled={isLoading}
            className="w-full py-3 text-slate-600 font-medium bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors disabled:opacity-50"
          >
            Ignore Changes
          </button>
        )}
      </div>
    </div>
  )
}

// Generating View Component
function GeneratingView({ content, componentLabel }: { content: string; componentLabel: string }) {
  return (
    <div className="flex flex-col items-center justify-center h-full min-h-[400px] p-6">
      {/* Centered generating message */}
      <div className="flex flex-col items-center text-center mb-8">
        {/* Animated spinner - explicitly centered */}
        <div className="relative w-14 h-14 mb-8">
          <div className="w-14 h-14 rounded-full border-4 border-indigo-100 border-t-indigo-600 animate-spin" />
          <div className="absolute inset-0 w-14 h-14 rounded-full bg-indigo-100/50 blur-xl animate-pulse" />
        </div>

        {/* Brand and status */}
        <p className="text-xs font-bold text-indigo-600 uppercase tracking-widest mb-2">
          Strategy Copilot
        </p>
        <h3 className="text-xl font-bold text-slate-800">
          Generating {componentLabel}
        </h3>
      </div>

      {/* Streaming content preview (if available) */}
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
interface ReviewChatMessage {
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
  const [messages, setMessages] = useState<ReviewChatMessage[]>([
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

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isRefining])

  // Cmd/Ctrl+Enter to Save & Continue (or Save & Exit)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && !isRefining) {
        e.preventDefault()
        if (showContinueOption) {
          onSaveAndContinue()
        } else {
          onSaveAndExit()
        }
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onSaveAndContinue, onSaveAndExit, showContinueOption, isRefining])

  // Focus chat input on mount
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

      // Update parent so save handlers use the latest content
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

        {/* Refining indicator */}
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

      {/* Sticky save buttons at the bottom */}
      <div className="px-4 py-3 border-t border-slate-200 bg-slate-50 flex-shrink-0">
        {showContinueOption ? (
          <div className="flex gap-3">
            <button
              onClick={onSaveAndExit}
              disabled={isRefining}
              className="w-[35%] px-3 py-2.5 text-sm font-semibold rounded-xl transition-colors disabled:opacity-50 flex items-center justify-center gap-2 text-slate-600 bg-white border border-slate-200 hover:border-slate-300 hover:bg-white/80"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
              </svg>
              Save & Exit
            </button>
            <button
              onClick={onSaveAndContinue}
              disabled={isRefining}
              className="flex-1 px-4 py-3 text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-colors disabled:opacity-50 disabled:bg-indigo-400 flex items-center justify-center gap-2 shadow-lg shadow-indigo-200 font-semibold"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              Save & Continue
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-white/20 rounded text-[10px] font-medium border border-white/30 ml-1">
                <kbd className="font-sans">⌘</kbd>
                <kbd className="font-sans">↵</kbd>
              </span>
            </button>
          </div>
        ) : (
          <button
            onClick={onSaveAndExit}
            disabled={isRefining}
            className="w-full px-4 py-2.5 text-sm font-semibold rounded-xl transition-colors disabled:opacity-50 flex items-center justify-center gap-2 text-white bg-indigo-600 hover:bg-indigo-700 shadow-lg shadow-indigo-200"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
            </svg>
            Save & Exit
          </button>
        )}
      </div>
    </div>
  )
}

// Idle View Component - shown when panel is open but no action selected
function IdleView({
  onClose
}: {
  onClose: () => void
}) {
  return (
    <div className="flex flex-col items-center justify-center h-full min-h-[400px] p-6 text-center">
      <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-6">
        <svg className="w-8 h-8 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
        </svg>
      </div>
      <h3 className="text-lg font-bold text-slate-800 mb-2">Ready to Assist</h3>
      <p className="text-sm text-slate-500 mb-6 max-w-xs">
        Choose an action from the foundation cards to start the Strategy Copilot.
      </p>
      <button
        onClick={onClose}
        className="px-4 py-2 text-sm font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
      >
        Close Panel
      </button>
    </div>
  )
}

// Refine View Component - for AI Refine mode
function RefineView({
  componentName,
  currentContent,
  onApply,
  onCancel,
  projectId,
  componentId,
}: {
  componentName: string
  currentContent: string
  onApply: (newContent: string) => void
  onCancel: () => void
  projectId: string
  componentId: string
}) {
  const [input, setInput] = useState('')
  const [isRefining, setIsRefining] = useState(false)
  const [refinedContent, setRefinedContent] = useState<string | null>(null)
  const [messages, setMessages] = useState<Array<{ role: 'user' | 'ai'; content: string; refinedContent?: string }>>([])
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  // Persist chat history per component using sessionStorage
  const storageKey = `refine-chat-${projectId}-${componentId}`

  // Load previous chat on mount
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(storageKey)
      if (saved) {
        const parsed = JSON.parse(saved)
        setMessages(parsed.messages || [])
        if (parsed.refinedContent) setRefinedContent(parsed.refinedContent)
      }
    } catch { /* ignore parse errors */ }
  }, [storageKey])

  // Save chat to sessionStorage whenever messages change
  useEffect(() => {
    if (messages.length > 0) {
      sessionStorage.setItem(storageKey, JSON.stringify({ messages, refinedContent }))
    }
  }, [messages, refinedContent, storageKey])

  const QUICK_REFINEMENTS = [
    { label: 'Make concise', prompt: 'Make this more concise while keeping the key message' },
    { label: 'More professional', prompt: 'Make this more professional and polished' },
    { label: 'Add specifics', prompt: 'Add more specific details and examples' },
    { label: 'Simplify', prompt: 'Simplify the language to be more accessible' },
  ]

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleRefine = async (refinementRequest: string) => {
    if (!refinementRequest.trim() || isRefining) return

    setMessages(prev => [...prev, { role: 'user', content: refinementRequest }])
    setInput('')
    // Reset textarea height back to default after sending
    if (textareaRef.current) {
      textareaRef.current.style.height = ''
    }
    setIsRefining(true)

    try {
      const response = await fetch('/api/foundation/refine-component', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId,
          component: componentId,
          currentContent,
          refinementRequest,
          chatHistory: messages.slice(-4),
        }),
      })

      if (!response.ok) throw new Error('Refinement failed')

      const data = await response.json()
      setRefinedContent(data.refinedContent)
      setMessages(prev => [...prev, {
        role: 'ai',
        content: "Here's a refined version:",
        refinedContent: data.refinedContent
      }])
    } catch (error) {
      setMessages(prev => [...prev, { role: 'ai', content: 'Sorry, refinement failed. Please try again.' }])
    } finally {
      setIsRefining(false)
    }
  }

  const handleApply = () => {
    if (refinedContent) {
      onApply(refinedContent)
    }
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-slate-200 bg-gradient-to-r from-purple-50 to-indigo-50 flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-white rounded-xl shadow-sm flex items-center justify-center">
            <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <div>
            <h3 className="font-bold text-slate-800">Refine: {componentName}</h3>
            <p className="text-xs text-slate-500">AI-powered content refinement</p>
          </div>
        </div>
      </div>

      {/* Scrollable area: Current Content + Quick Refinements + Chat Messages */}
      <div className="flex-1 overflow-y-auto">
        {/* Current Content Preview */}
        <div className="px-4 py-3 border-b border-slate-200 bg-slate-50">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Current content</p>
          <div className="bg-white rounded-lg border border-slate-200 p-3">
            <p className="text-sm text-slate-700 whitespace-pre-wrap">{currentContent || '(No content yet)'}</p>
          </div>
        </div>

        {/* Quick Refinements */}
        <div className="px-4 py-3 border-b border-slate-200">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Quick refinements</p>
          <div className="flex flex-wrap gap-2">
            {QUICK_REFINEMENTS.map((item) => (
              <button
                key={item.label}
                onClick={() => handleRefine(item.prompt)}
                disabled={isRefining}
                className="px-3 py-1.5 text-xs font-medium bg-purple-50 text-purple-700 rounded-lg hover:bg-purple-100 transition-colors disabled:opacity-50"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Chat Messages */}
        <div className="px-4 py-3 space-y-3">
          {messages.length === 0 && (
            <div className="text-center py-8">
              <p className="text-slate-500 text-sm">Use quick refinements above or type your own request below</p>
            </div>
          )}

          {messages.map((message, index) => (
            <div key={index} className={message.role === 'user' ? 'ml-6' : 'mr-6'}>
              <div className={`rounded-xl p-3 ${
                message.role === 'user' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-800'
              }`}>
                <p className="text-sm">{message.content}</p>
                {message.refinedContent && (
                  <div className="mt-2 p-2 bg-white rounded-lg border border-slate-200">
                    <p className="text-sm text-slate-700 whitespace-pre-wrap">{message.refinedContent}</p>
                  </div>
                )}
              </div>
            </div>
          ))}

          {isRefining && (
            <div className="mr-6">
              <div className="bg-slate-100 rounded-xl p-3 flex items-center gap-2">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-purple-600" />
                <span className="text-sm text-slate-600">Refining...</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Action Buttons (when refinement available) */}
      {refinedContent && (
        <div className="px-4 py-3 border-t border-slate-200 bg-purple-50 flex-shrink-0">
          <div className="flex items-center gap-2">
            <button
              onClick={handleApply}
              className="flex-1 px-4 py-2 bg-purple-600 text-white font-semibold rounded-lg hover:bg-purple-700 transition-colors"
            >
              Apply Refinement
            </button>
            <button
              onClick={() => handleRefine('Try a different approach')}
              disabled={isRefining}
              className="px-4 py-2 bg-white border border-slate-200 text-slate-700 font-medium rounded-lg hover:bg-slate-50 transition-colors disabled:opacity-50"
            >
              Try Again
            </button>
          </div>
        </div>
      )}

      {/* Input */}
      <div className="px-4 py-3 border-t border-slate-200 bg-white flex-shrink-0">
        <div className="flex items-end gap-2">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => {
              setInput(e.target.value)
              e.target.style.height = 'auto'
              e.target.style.height = Math.min(e.target.scrollHeight, 160) + 'px'
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                handleRefine(input)
              }
            }}
            placeholder="Type a refinement request..."
            className="flex-1 px-4 py-3 bg-slate-100 rounded-xl border-none outline-none resize-none text-sm placeholder:text-slate-400 focus:ring-2 focus:ring-purple-500"
            rows={2}
            style={{ minHeight: '56px', maxHeight: '160px' }}
          />
          <button
            onClick={() => handleRefine(input)}
            disabled={!input.trim() || isRefining}
            className="p-2 bg-purple-600 text-white rounded-xl hover:bg-purple-700 transition-colors disabled:opacity-50"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </button>
        </div>
        <div className="flex items-center justify-between mt-2">
          <p className="text-xs text-slate-400 flex items-center gap-1">
            <span className="inline-flex items-center px-1.5 py-0.5 bg-slate-100 rounded text-[10px] font-mono text-slate-500">
              <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M3 10h10M13 6l4 4m0 0l-4 4m4-4H3" />
              </svg>
            </span>
            to send
          </p>
          <button
            onClick={onCancel}
            className="text-xs text-slate-500 hover:text-slate-700 transition-colors"
          >
            Cancel & Keep Original
          </button>
        </div>
      </div>
    </div>
  )
}
