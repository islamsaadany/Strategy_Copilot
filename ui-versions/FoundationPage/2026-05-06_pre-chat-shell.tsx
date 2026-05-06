'use client'

import { useState, useEffect, use, useCallback, useMemo, useRef } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ProjectLayout } from '@/components/layout/ProjectLayout'
import { usePhaseAccess } from '@/lib/hooks/usePhaseAccess'
import { RateLimitModal } from '@/components/ui/RateLimitModal'
import { Modal } from '@/components/ui/Modal'
import { exportToExcel, exportToPowerPoint, downloadBlob } from '@/lib/utils/foundationExport'
import RefinementChatPanel from '@/components/foundation/RefinementChatPanel'
import ModeSwitchWarning from '@/components/foundation/ModeSwitchWarning'
import { GuidedSessionPanel } from '@/components/copilot'
import { FoundationCelebration, FoundationCoherenceReview, ModeChoiceScreen, ExpertModeUpload, ViewAnswersModal, type ParsedExpertData } from '@/components/foundation'
import FoundationDashboardView from '@/components/foundation/FoundationDashboardView'

interface RateLimitInfo {
  isRateLimitError: boolean
  retryAfterSeconds: number
  message: string
  currentModel: string
}

interface FoundationContent {
  whoWeAre: string
  purpose: string
  winningAspiration: string
  northStar: string
  coreValues: string
}

interface FoundationIteration {
  id: string
  version: number
  whoWeAre: string | null
  purpose: string | null
  winningAspiration: string | null
  northStar: string | null
  coreValues: string | null
}

interface DraftVersion {
  id: string
  version: number
  whoWeAre: string | null
  purpose: string | null
  winningAspiration: string | null
  northStar: string | null
  coreValues: string | null
  createdAt: string
}

const fieldLabels: Record<keyof FoundationContent, string> = {
  whoWeAre: 'Who We Are',
  purpose: 'Purpose',
  winningAspiration: 'Winning Aspiration',
  northStar: 'North Star',
  coreValues: 'Core Values',
}

const inputFields = [
  { id: 'whoWeAre', label: '1. Who We Are', placeholder: 'Identity, market, and competitive position...', guideComponent: 'who-we-are' },
  { id: 'purpose', label: '2. Purpose', placeholder: 'Why we exist beyond profit...', guideComponent: 'purpose' },
  { id: 'winningAspiration', label: '3. Winning Aspiration', placeholder: 'Our vision of victory...', guideComponent: 'winning-aspiration' },
  { id: 'northStar', label: '4. North Star', placeholder: 'Key success metrics...', guideComponent: 'north-star' },
  { id: 'coreValues', label: '5. Core Values', placeholder: 'Guiding principles and behaviors...', guideComponent: 'core-values' },
] as const

export function FoundationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: projectId } = use(params)
  const router = useRouter()
  const { checked: phaseAccessChecked } = usePhaseAccess(projectId, 'foundation')

  const [project, setProject] = useState<any>(null)
  const [iterations, setIterations] = useState<FoundationIteration[]>([])
  const [currentContent, setCurrentContent] = useState<FoundationContent>({
    whoWeAre: '',
    purpose: '',
    winningAspiration: '',
    northStar: '',
    coreValues: '',
  })

  const [isSaving, setIsSaving] = useState(false)
  const [isRefining, setIsRefining] = useState(false)
  const [progress, setProgress] = useState(0)
  const [statusMessage, setStatusMessage] = useState('')
  const [streamingText, setStreamingText] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  // Rate limit handling
  const [showRateLimitModal, setShowRateLimitModal] = useState(false)
  const [rateLimitInfo, setRateLimitInfo] = useState<RateLimitInfo | null>(null)

  // Track which AI version is displayed on the right (null = show latest)
  const [displayedAIVersion, setDisplayedAIVersion] = useState<number | null>(null)

  // Track saved content to detect unsaved changes
  const [savedContent, setSavedContent] = useState<FoundationContent>({
    whoWeAre: '',
    purpose: '',
    winningAspiration: '',
    northStar: '',
    coreValues: '',
  })

  // Track last refined content to prevent duplicate versions
  const [lastRefinedContent, setLastRefinedContent] = useState<FoundationContent | null>(null)

  // Warning modal state for unsaved changes
  const [showUnsavedWarning, setShowUnsavedWarning] = useState(false)
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null)

  // Modal state for "no changes detected" prompt
  const [showNoChangesModal, setShowNoChangesModal] = useState(false)

  // Draft versioning state
  const [draftVersions, setDraftVersions] = useState<DraftVersion[]>([])
  const [currentDraftVersion, setCurrentDraftVersion] = useState<number>(1)
  const [displayedDraftVersion, setDisplayedDraftVersion] = useState<number | null>(null)
  const [isAutoSaving, setIsAutoSaving] = useState(false)
  const [lastAutoSaved, setLastAutoSaved] = useState<Date | null>(null)
  const autoSaveTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  // Export state
  const [showExportMenu, setShowExportMenu] = useState(false)
  const [isExporting, setIsExporting] = useState(false)
  const exportMenuRef = useRef<HTMLDivElement>(null)

  // Chat panel state
  const [unresolvedCommentCount, setUnresolvedCommentCount] = useState(0)

  // Guided session (Copilot) state
  const [showGuidedSession, setShowGuidedSession] = useState(false)
  const [guidedSessionComponent, setGuidedSessionComponent] = useState<string | null>(null)
  const [sessionStates, setSessionStates] = useState<Record<string, 'in_progress' | 'completed'>>({})
  const [showRefineChoiceModal, setShowRefineChoiceModal] = useState(false)
  const [sessionStartMode, setSessionStartMode] = useState<'chat' | 'summary' | 'fresh'>('chat')

  // Target year for "By end of 202X" field in Dashboard View
  const [targetYear, setTargetYear] = useState('2026')

  // Foundation celebration modal state
  const [showCelebrationModal, setShowCelebrationModal] = useState(false)

  // Foundation coherence review modal state
  const [showCoherenceReview, setShowCoherenceReview] = useState(false)
  const [pendingFoundationComplete, setPendingFoundationComplete] = useState(false)

  // Foundation mode state: 'choice' | 'expert' | 'expert-review' | 'copilot' | 'review'
  // 'choice' = show mode selection screen
  // 'expert' = show expert mode UI (template upload)
  // 'expert-review' = show expert mode review UI (after upload)
  // 'copilot' = show copilot mode UI (current default UI)
  // 'review' = show review mode (Foundation has content)
  const startFreshKey = `foundation-fresh-${projectId}`
  const [foundationMode, setFoundationMode] = useState<'choice' | 'expert' | 'expert-review' | 'copilot' | 'review'>(() => {
    // If "Start Fresh" was clicked before navigation, honour it
    if (typeof window !== 'undefined' && sessionStorage.getItem(startFreshKey)) {
      return 'choice'
    }
    return 'review'
  })

  // Expert mode parsed data state
  const [expertParsedData, setExpertParsedData] = useState<ParsedExpertData | null>(null)

  // Expert mode AI generation state
  const [isExpertGenerating, setIsExpertGenerating] = useState(false)
  const [expertGenerateProgress, setExpertGenerateProgress] = useState<string>('')
  const [expertGenerateError, setExpertGenerateError] = useState<string | null>(null)

  // Track if content was generated from Expert Mode (for showing source banner)
  const [expertModeSource, setExpertModeSource] = useState<{
    totalAnswers: number
    totalInterviewees: number
    generatedAt: Date
  } | null>(null)

  // View Answers modal state (for Expert mode)
  const [showViewAnswersModal, setShowViewAnswersModal] = useState(false)

  // Component refinement state (for per-component refinement panel in Phase 8)
  const [refiningComponent, setRefiningComponent] = useState<string | null>(null)

  // Copilot panel mode state (for AI Refine within same panel)
  const [copilotPanelMode, setCopilotPanelMode] = useState<'guided' | 'refine' | 'idle'>('guided')
  const [refineComponentContent, setRefineComponentContent] = useState<string>('')
  const [refineComponentName, setRefineComponentName] = useState<string>('')

  // Revise mode state (Edit Previous Answers flow on completed components)
  const [isRevising, setIsRevising] = useState(false)

  // Mode switch warning state (Phase 9)
  const [showModeSwitchWarning, setShowModeSwitchWarning] = useState(false)
  const [pendingSwitchMode, setPendingSwitchMode] = useState<'expert' | 'copilot' | null>(null)
  const [currentSourceMode, setCurrentSourceMode] = useState<'expert' | 'copilot' | null>(null)

  // Issue #2: Track data loading completion to prevent mode flicker
  const [dataLoadingComplete, setDataLoadingComplete] = useState(false)
  const [sessionsLoadingComplete, setSessionsLoadingComplete] = useState(false)

  // Issue #19: "Start Fresh" confirmation dialog
  const [showStartFreshConfirmation, setShowStartFreshConfirmation] = useState(false)

  // Get all AI iterations (version > 0)
  const aiIterations = iterations
    .filter(i => i.version > 0)
    .sort((a, b) => b.version - a.version)

  // Get the AI iteration to display (either selected or latest)
  const displayedIteration = displayedAIVersion !== null
    ? iterations.find(i => i.version === displayedAIVersion)
    : aiIterations[0]

  const aiContent = displayedIteration ? {
    whoWeAre: displayedIteration.whoWeAre || '',
    purpose: displayedIteration.purpose || '',
    winningAspiration: displayedIteration.winningAspiration || '',
    northStar: displayedIteration.northStar || '',
    coreValues: displayedIteration.coreValues || '',
  } : null

  // Helper to check if two content objects are equal
  const isContentEqual = useCallback((a: FoundationContent, b: FoundationContent) => {
    return (
      a.whoWeAre === b.whoWeAre &&
      a.purpose === b.purpose &&
      a.winningAspiration === b.winningAspiration &&
      a.northStar === b.northStar &&
      a.coreValues === b.coreValues
    )
  }, [])

  // Helper to check if Foundation has any content
  const hasFoundationContent = useCallback((content: FoundationContent) => {
    return (
      content.whoWeAre.trim() !== '' ||
      content.purpose.trim() !== '' ||
      content.winningAspiration.trim() !== '' ||
      content.northStar.trim() !== '' ||
      content.coreValues.trim() !== ''
    )
  }, [])

  // Check if there are unsaved changes
  const hasUnsavedChanges = useMemo(() => {
    return !isContentEqual(currentContent, savedContent)
  }, [currentContent, savedContent, isContentEqual])

  // Check if content has changed since last refinement
  const hasChangedSinceLastRefinement = useMemo(() => {
    if (!lastRefinedContent) return true // Allow first refinement
    return !isContentEqual(currentContent, lastRefinedContent)
  }, [currentContent, lastRefinedContent, isContentEqual])

  // Check if any foundation content exists
  const hasExistingContent = useMemo(() => {
    return (
      currentContent.whoWeAre.trim() !== '' ||
      currentContent.purpose.trim() !== '' ||
      currentContent.winningAspiration.trim() !== '' ||
      currentContent.northStar.trim() !== '' ||
      currentContent.coreValues.trim() !== ''
    )
  }, [currentContent])

  // Handle mode switch with warning
  const handleModeSwitch = useCallback((targetMode: 'expert' | 'copilot') => {
    // If switching to same mode or no content exists, just switch
    if (!hasExistingContent) {
      if (targetMode === 'expert') {
        setFoundationMode('expert')
      } else {
        setFoundationMode('copilot')
      }
      return
    }

    // Show warning modal
    setPendingSwitchMode(targetMode)
    setShowModeSwitchWarning(true)
  }, [hasExistingContent])

  // Confirm mode switch
  const confirmModeSwitch = useCallback(() => {
    if (pendingSwitchMode === 'expert') {
      setFoundationMode('expert')
    } else if (pendingSwitchMode === 'copilot') {
      setFoundationMode('copilot')
      // Start with the first component - Who We Are
      setGuidedSessionComponent('who-we-are')
      setSessionStartMode('chat')
      setShowGuidedSession(true)
    }
    setShowModeSwitchWarning(false)
    setPendingSwitchMode(null)
  }, [pendingSwitchMode])

  // Reset state when refinement ends
  useEffect(() => {
    if (!isRefining) {
      setProgress(0)
      setStatusMessage('')
    }
  }, [isRefining])

  // Persist unsaved changes to sessionStorage
  const sessionStorageKey = `foundation-draft-${projectId}`

  // Save to sessionStorage whenever content changes (if different from saved)
  useEffect(() => {
    // Check if any field has content (not just whoWeAre)
    const hasAnyContent = hasFoundationContent(currentContent)
    if (hasUnsavedChanges && hasAnyContent) {
      sessionStorage.setItem(sessionStorageKey, JSON.stringify(currentContent))
    }
  }, [currentContent, hasUnsavedChanges, sessionStorageKey, hasFoundationContent])

  // Clear sessionStorage when content is saved
  useEffect(() => {
    if (!hasUnsavedChanges) {
      sessionStorage.removeItem(sessionStorageKey)
    }
  }, [hasUnsavedChanges, sessionStorageKey])

  useEffect(() => {
    fetchProjectData()
    fetchFoundationData()
    fetchDraftVersions()
    fetchCommentCount()
    checkExistingSessions()
    fetchPreferredMode()
  }, [projectId])

  // Fetch preferred mode from project settings (project-level)
  const fetchPreferredMode = async () => {
    try {
      const response = await fetch(`/api/project-settings/${projectId}`)
      const data = await response.json()
      if (data.success && data.data?.settings?.preferredMode) {
        // If preferred mode is set and we're on the choice screen, skip it
        const mode = data.data.settings.preferredMode as 'guided' | 'expert'
        const isFresh = typeof window !== 'undefined' && sessionStorage.getItem(startFreshKey)
        if (!isFresh && foundationMode === 'choice') {
          if (mode === 'guided') {
            setFoundationMode('copilot')
            setGuidedSessionComponent('who-we-are')
            setSessionStartMode('chat')
            setShowGuidedSession(true)
          } else {
            setFoundationMode('expert')
          }
        }
      }
    } catch (err) {
      console.error('Failed to fetch preferred mode:', err)
    }
  }

  // Welcome modal state
  const [showWelcomeModal, setShowWelcomeModal] = useState(false)

  // Show welcome modal if onboarding not completed (instead of redirect)
  // Also check that no content or sessions exist as a fallback safeguard
  useEffect(() => {
    if (project && project.onboardingCompleted === false) {
      const hasProgress = hasExistingContent || Object.keys(sessionStates).length > 0
      if (hasProgress) {
        // Project has progress but onboarding wasn't marked - fix silently
        fetch(`/api/projects/${projectId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ onboardingCompleted: true })
        }).catch(() => {})
        setShowWelcomeModal(false)
      } else {
        setShowWelcomeModal(true)
      }
    }
  }, [project, hasExistingContent, sessionStates, projectId])

  // Handle completing the welcome modal
  const handleCompleteWelcome = async () => {
    // Mark onboarding as completed
    await fetch(`/api/projects/${projectId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ onboardingCompleted: true })
    })
    setShowWelcomeModal(false)
    // Refresh project data
    fetchProjectData()
  }

  // Handle Enter key for welcome modal
  useEffect(() => {
    if (!showWelcomeModal) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault()
        handleCompleteWelcome()
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [showWelcomeModal, projectId])

  // Check for existing guided sessions (in progress or completed)
  const checkExistingSessions = async () => {
    try {
      console.log('[SessionStates] Fetching sessions for project:', projectId)
      const response = await fetch(`/api/guided-session?projectId=${projectId}&phase=foundation`)
      const data = await response.json()

      console.log('[SessionStates] API response:', data)

      if (data.success && data.data) {
        // FIX: API returns { sessions: [...] }, not direct array
        const sessions = (data.data.sessions || data.data) as Array<{ component: string; status: string; questions: Array<{ answer: string | null }> }>
        const stateMap: Record<string, 'in_progress' | 'completed'> = {}
        let hasAnySessions = false

        console.log('[SessionStates] Processing', sessions.length, 'sessions')

        sessions.forEach(session => {
          console.log('[SessionStates] Session:', session.component, 'status:', session.status)

          if (session.status === 'completed') {
            stateMap[session.component] = 'completed'
            hasAnySessions = true
          } else if (session.status === 'in_progress') {
            // If status is explicitly 'in_progress', track it
            stateMap[session.component] = 'in_progress'
            hasAnySessions = true
          } else {
            // For other statuses, check if session has any answered questions
            const hasAnswers = session.questions?.some(q => q.answer && q.answer.trim() !== '')
            console.log('[SessionStates] Session', session.component, 'hasAnswers:', hasAnswers)
            if (hasAnswers) {
              stateMap[session.component] = 'in_progress'
              hasAnySessions = true
            }
          }
        })

        console.log('[SessionStates] Final stateMap:', stateMap)
        setSessionStates(stateMap)

        // If there are any sessions, don't show the choice screen
        // This means user already started with Copilot mode
        // Skip if "Start Fresh" flag is set — user explicitly requested choice screen
        const isFresh = typeof window !== 'undefined' && sessionStorage.getItem(startFreshKey)
        if (hasAnySessions && foundationMode === 'choice' && !isFresh) {
          setFoundationMode('review')
        }
        // Consume the flag after it has been checked
        if (isFresh) {
          sessionStorage.removeItem(startFreshKey)
        }
      }
      setSessionsLoadingComplete(true)
    } catch (error) {
      console.error('Failed to check existing sessions:', error)
      setSessionsLoadingComplete(true)
    }
  }

  // Issue #2: Only show 'choice' mode after both data and sessions are loaded
  // This prevents the mode flicker (choice -> review)
  useEffect(() => {
    if (dataLoadingComplete && sessionsLoadingComplete) {
      // Don't override if user has already actively chosen a mode
      if (foundationMode === 'expert' || foundationMode === 'expert-review' || foundationMode === 'copilot' || foundationMode === 'choice') {
        return
      }
      // If no content and no sessions, show the mode choice screen
      const hasContent = hasFoundationContent(currentContent)
      const hasSessions = Object.keys(sessionStates).length > 0
      if (!hasContent && !hasSessions) {
        setFoundationMode('choice')
      }
    }
  }, [dataLoadingComplete, sessionsLoadingComplete])

  // Fetch unresolved comment count
  const fetchCommentCount = async () => {
    try {
      const params = new URLSearchParams({ projectId, phase: 'foundation' })
      const response = await fetch(`/api/comments?${params}`)
      const data = await response.json()
      if (data.success) {
        const unresolved = data.data.filter((c: { resolved: boolean }) => !c.resolved).length
        setUnresolvedCommentCount(unresolved)
      }
    } catch (error) {
      console.error('Failed to fetch comment count:', error)
    }
  }

  // Auto-save with debounce (2 seconds after last change)
  useEffect(() => {
    // Check if any field has content (not just whoWeAre)
    const hasAnyContent = hasFoundationContent(currentContent)

    if (hasUnsavedChanges && hasAnyContent) {
      // Clear previous timeout
      if (autoSaveTimeoutRef.current) {
        clearTimeout(autoSaveTimeoutRef.current)
      }

      // Set new timeout for auto-save
      autoSaveTimeoutRef.current = setTimeout(async () => {
        await autoSave()
      }, 2000)
    }

    return () => {
      if (autoSaveTimeoutRef.current) {
        clearTimeout(autoSaveTimeoutRef.current)
      }
    }
  }, [currentContent, hasUnsavedChanges, hasFoundationContent])

  // Issue #21: Cancel pending auto-save timer (called after explicit saves)
  const cancelPendingAutoSave = useCallback(() => {
    if (autoSaveTimeoutRef.current) {
      clearTimeout(autoSaveTimeoutRef.current)
      autoSaveTimeoutRef.current = null
    }
  }, [])

  const autoSave = async () => {
    try {
      setIsAutoSaving(true)
      const response = await fetch('/api/foundation/drafts/auto-save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId,
          ...currentContent,
        }),
      })

      const data = await response.json()
      if (data.success) {
        setSavedContent({ ...currentContent })
        setLastAutoSaved(new Date())
        // Clear sessionStorage since we auto-saved
        sessionStorage.removeItem(sessionStorageKey)
      }
    } catch (err) {
      console.error('Auto-save failed:', err)
    } finally {
      setIsAutoSaving(false)
    }
  }

  const fetchDraftVersions = async () => {
    try {
      const response = await fetch(`/api/foundation/drafts/${projectId}`)
      const data = await response.json()

      if (data.success) {
        setDraftVersions(data.data.draftVersions || [])
        setCurrentDraftVersion(data.data.currentDraftVersion || 1)
      }
    } catch (err) {
      console.error('Failed to fetch draft versions:', err)
    }
  }

  const saveNewVersion = async () => {
    try {
      setIsSaving(true)
      const response = await fetch('/api/foundation/drafts/save-version', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId,
          ...currentContent,
        }),
      })

      const data = await response.json()

      if (data.success && data.data?.draftVersion) {
        setSavedContent({ ...currentContent })
        setSuccess(`Saved as Draft v${data.data.draftVersion.version}`)
        fetchDraftVersions()
        setTimeout(() => setSuccess(null), 6000)
        // Clear sessionStorage
        sessionStorage.removeItem(sessionStorageKey)
      } else {
        setError(data.error || 'Failed to save version')
      }
    } catch (err) {
      setError('Failed to save version')
    } finally {
      setIsSaving(false)
    }
  }

  const loadDraftVersion = async (version: number) => {
    try {
      const response = await fetch('/api/foundation/drafts/load', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId, version }),
      })

      const data = await response.json()

      if (data.success && data.data.draftVersion) {
        const draft = data.data.draftVersion
        setCurrentContent({
          whoWeAre: draft.whoWeAre || '',
          purpose: draft.purpose || '',
          winningAspiration: draft.winningAspiration || '',
          northStar: draft.northStar || '',
          coreValues: draft.coreValues || '',
        })
        setDisplayedDraftVersion(version)
        setSuccess(`Loaded Draft v${version}`)
        setTimeout(() => setSuccess(null), 6000)
      }
    } catch (err) {
      setError('Failed to load draft version')
    }
  }

  // Handle target year change — persist to project record
  const handleTargetYearChange = async (year: string) => {
    setTargetYear(year)
    try {
      await fetch(`/api/projects/${projectId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetYear: year }),
      })
    } catch (err) {
      console.error('Failed to save target year:', err)
    }
  }

  const fetchProjectData = async () => {
    try {
      const response = await fetch(`/api/projects/${projectId}`)
      const data = await response.json()
      if (data.success) {
        setProject(data.data)
        // Initialize target year from project data
        if (data.data.targetYear) {
          setTargetYear(data.data.targetYear)
        }
      }
    } catch (err) {
      console.error('Failed to fetch project:', err)
    }
  }

  const fetchFoundationData = async () => {
    try {
      const response = await fetch(`/api/foundation/${projectId}`)
      const data = await response.json()

      if (data.success) {
        setIterations(data.data.iterations || [])
        const loadedContent = data.data.currentContent || {
          whoWeAre: '',
          purpose: '',
          winningAspiration: '',
          northStar: '',
          coreValues: '',
        }

        // Check for unsaved changes in sessionStorage (preserved across navigation)
        const savedDraft = sessionStorage.getItem(sessionStorageKey)
        if (savedDraft) {
          try {
            const parsedDraft = JSON.parse(savedDraft)
            // Restore unsaved changes and notify user
            setCurrentContent(parsedDraft)
            setSavedContent(loadedContent) // Track what's actually saved in DB
            setSuccess('Your unsaved changes have been restored.')
            setTimeout(() => setSuccess(null), 6000)

            // If there's a draft, show review mode
            setFoundationMode('review')
          } catch {
            // If parsing fails, use loaded content
            setCurrentContent(loadedContent)
            setSavedContent(loadedContent)
          }
        } else {
          setCurrentContent(loadedContent)
          setSavedContent(loadedContent)
        }

        // Determine initial mode based on whether Foundation has content
        // Only set to 'choice' if no draft was restored
        if (!savedDraft) {
          const hasContent =
            loadedContent.whoWeAre.trim() !== '' ||
            loadedContent.purpose.trim() !== '' ||
            loadedContent.winningAspiration.trim() !== '' ||
            loadedContent.northStar.trim() !== '' ||
            loadedContent.coreValues.trim() !== ''

          if (hasContent) {
            setFoundationMode('review')
          } else {
            // Issue #2: Don't set 'choice' yet - wait for session check to complete
            // The session check will set 'review' if sessions exist
            // We only set 'choice' after BOTH fetches complete (see useEffect below)
          }
        }
      }
      setDataLoadingComplete(true)
    } catch (err) {
      setError('Failed to load foundation data')
      setDataLoadingComplete(true)
    }
  }

  const saveFoundation = async () => {
    try {
      setIsSaving(true)
      const response = await fetch('/api/foundation/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId,
          ...currentContent,
        }),
      })

      const data = await response.json()

      if (data.success) {
        setSavedContent({ ...currentContent }) // Mark current content as saved
        setSuccess('Draft saved successfully!')
        fetchFoundationData()
        setTimeout(() => setSuccess(null), 6000)
      } else {
        setError(data.error || 'Failed to save foundation')
      }
    } catch (err) {
      setError('Failed to save foundation')
    } finally {
      setIsSaving(false)
    }
  }

  const refineWithAI = useCallback(async (options?: { skipCache?: boolean; forceRefine?: boolean }) => {
    // Check if content has changed since last refinement (unless using Fresh/skipCache or forceRefine)
    if (!options?.skipCache && !options?.forceRefine && !hasChangedSinceLastRefinement) {
      setShowNoChangesModal(true)
      return
    }

    try {
      setIsRefining(true)
      setError(null)
      setProgress(0)
      setStreamingText('')
      setStatusMessage('Connecting to AI...')
      setShowRateLimitModal(false)

      const response = await fetch('/api/foundation/refine-stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId, content: currentContent }),
      })

      if (!response.ok) {
        throw new Error('Failed to connect to AI service')
      }

      const reader = response.body?.getReader()
      if (!reader) {
        throw new Error('No response stream available')
      }

      const decoder = new TextDecoder()
      let buffer = ''

      setStatusMessage('Generating refinement...')

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })

        // Process SSE messages
        const lines = buffer.split('\n\n')
        buffer = lines.pop() || '' // Keep incomplete message in buffer

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue

          try {
            const data = JSON.parse(line.slice(6))

            if (data.type === 'chunk') {
              setStreamingText(prev => prev + data.text)
              // Update progress based on text length (rough estimate)
              setProgress(prev => Math.min(prev + 0.5, 90))
            } else if (data.type === 'complete') {
              setProgress(100)
              const newIteration = data.iteration
              // Track the content that was refined to prevent duplicate versions
              setLastRefinedContent({ ...currentContent })
              // Add new iteration to list WITHOUT overwriting currentContent (left side)
              setIterations(prev => [...prev, newIteration])
              // Explicitly set the displayed version to the new iteration
              setDisplayedAIVersion(newIteration.version)
              setSuccess('AI refinement complete! Hover over suggestions and click APPLY.')
              setTimeout(() => setSuccess(null), 6000)
            } else if (data.type === 'error') {
              setError(data.error || 'Failed to refine with AI')
            } else if (data.type === 'rate_limit') {
              setError('API rate limit exceeded. Please wait a moment and try again.')
            } else if (data.type === 'overloaded') {
              setError('AI service is busy. Please wait a moment and try again.')
            }
          } catch {
            // Ignore parse errors for incomplete chunks
          }
        }
      }
    } catch (err) {
      setError('Failed to refine with AI')
    } finally {
      setTimeout(() => {
        setIsRefining(false)
        setStreamingText('')
      }, 500)
    }
  }, [projectId, currentContent, hasChangedSinceLastRefinement])

  const applyToField = (field: keyof FoundationContent, value: string) => {
    setCurrentContent(prev => ({ ...prev, [field]: value }))
    setSuccess(`Applied "${fieldLabels[field]}" to your draft`)
    setTimeout(() => setSuccess(null), 6000)
  }

  const applyAll = () => {
    const doApplyAll = () => {
      if (aiContent) {
        setCurrentContent({
          whoWeAre: aiContent.whoWeAre || currentContent.whoWeAre,
          purpose: aiContent.purpose || currentContent.purpose,
          winningAspiration: aiContent.winningAspiration || currentContent.winningAspiration,
          northStar: aiContent.northStar || currentContent.northStar,
          coreValues: aiContent.coreValues || currentContent.coreValues,
        })
        setSuccess('Applied all AI suggestions to your draft')
        setTimeout(() => setSuccess(null), 6000)
      }
    }

    executeWithUnsavedWarning(doApplyAll)
  }

  // View a specific AI version on the right column
  const viewAIVersion = (version: number) => {
    setDisplayedAIVersion(version)
  }

  // Helper to execute an action with unsaved changes warning
  const executeWithUnsavedWarning = useCallback((action: () => void) => {
    if (hasUnsavedChanges) {
      setPendingAction(() => action)
      setShowUnsavedWarning(true)
    } else {
      action()
    }
  }, [hasUnsavedChanges])

  // Handle proceeding with unsaved changes
  const proceedWithoutSaving = useCallback(() => {
    if (pendingAction) {
      pendingAction()
      setSuccess('Changes applied. Your previous edits were discarded.')
      setTimeout(() => setSuccess(null), 6000)
    }
    setShowUnsavedWarning(false)
    setPendingAction(null)
  }, [pendingAction])

  // Handle saving then proceeding
  const saveAndProceed = useCallback(async () => {
    setShowUnsavedWarning(false)
    await saveFoundation()
    if (pendingAction) {
      pendingAction()
    }
    setPendingAction(null)
  }, [pendingAction, saveFoundation])

  // Cancel the pending action
  const cancelPendingAction = useCallback(() => {
    setShowUnsavedWarning(false)
    setPendingAction(null)
  }, [])

  // Apply ALL content from displayed AI version to draft (left side)
  const restoreVersion = () => {
    const doRestore = () => {
      if (displayedIteration) {
        setCurrentContent({
          whoWeAre: displayedIteration.whoWeAre || '',
          purpose: displayedIteration.purpose || '',
          winningAspiration: displayedIteration.winningAspiration || '',
          northStar: displayedIteration.northStar || '',
          coreValues: displayedIteration.coreValues || '',
        })
        setSuccess(`Restored v${displayedIteration.version} to your draft`)
        setTimeout(() => setSuccess(null), 6000)
      }
    }

    executeWithUnsavedWarning(doRestore)
  }

  const handleChange = (field: keyof FoundationContent, value: string) => {
    setCurrentContent(prev => ({ ...prev, [field]: value }))
  }

  // Auto-collapse sidebar when modal opens, restore when closes
  useEffect(() => {
    if (showGuidedSession) {
      // Dispatch event to collapse sidebar
      window.dispatchEvent(new CustomEvent('sidebar:collapse'))
    } else {
      // Dispatch event to restore sidebar
      window.dispatchEvent(new CustomEvent('sidebar:restore'))
    }
  }, [showGuidedSession])

  // Open guided session for a specific component
  const openGuidedSession = (component: string) => {
    setGuidedSessionComponent(component)

    // Check session state to determine behavior
    const sessionState = sessionStates[component]

    if (sessionState === 'completed') {
      // Show choice modal for completed sessions
      setShowRefineChoiceModal(true)
    } else if (sessionState === 'in_progress') {
      // Resume where left off
      setSessionStartMode('chat')
      setShowGuidedSession(true)
    } else {
      // Start fresh
      setSessionStartMode('chat')
      setShowGuidedSession(true)
    }
  }

  // Handle refine choice - Edit Previous Answers
  const handleEditPreviousAnswers = () => {
    setShowRefineChoiceModal(false)
    setSessionStartMode('summary')
    setIsRevising(true)
    setShowGuidedSession(true)
  }

  // Handle refine choice - Start Fresh
  const handleStartFresh = async () => {
    setShowRefineChoiceModal(false)

    // 1. Save current component version if has content
    if (guidedSessionComponent) {
      const fieldMap: Record<string, keyof FoundationContent> = {
        'who-we-are': 'whoWeAre',
        'purpose': 'purpose',
        'winning-aspiration': 'winningAspiration',
        'north-star': 'northStar',
        'core-values': 'coreValues',
      }
      const fieldKey = fieldMap[guidedSessionComponent]
      const currentComponentContent = fieldKey ? currentContent[fieldKey] : ''

      if (currentComponentContent?.trim()) {
        try {
          await fetch('/api/foundation/drafts/save-version', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              projectId,
              ...currentContent,
            }),
          })
        } catch (err) {
          console.error('Failed to save version before starting fresh:', err)
        }

        // 2. Clear the component content
        setCurrentContent(prev => ({
          ...prev,
          [fieldKey]: '',
        }))
      }
    }

    // 3. Start fresh session (resets to question 1)
    setSessionStartMode('fresh')
    setShowGuidedSession(true)
  }

  // Handle guided session completion - receives AI-generated content directly
  const handleGuidedSessionComplete = async (generatedContent: string) => {
    if (!guidedSessionComponent) return

    // Convert component slug to field key
    const fieldMap: Record<string, keyof FoundationContent> = {
      'who-we-are': 'whoWeAre',
      'purpose': 'purpose',
      'winning-aspiration': 'winningAspiration',
      'north-star': 'northStar',
      'core-values': 'coreValues',
    }

    const fieldKey = fieldMap[guidedSessionComponent]
    if (!fieldKey) return

    // Update the content field with AI-generated content
    const updatedContent = {
      ...currentContent,
      [fieldKey]: generatedContent,
    }
    setCurrentContent(updatedContent)

    // Save to database - use versioned save when revising (creates new version dot),
    // otherwise use auto-save for first-time generation
    if (isRevising) {
      try {
        const response = await fetch('/api/foundation/drafts/save-version', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            projectId,
            ...updatedContent,
          }),
        })
        const data = await response.json()
        if (data.success) {
          setSavedContent(updatedContent)
          sessionStorage.removeItem(sessionStorageKey)
          fetchDraftVersions()
          setSuccess(`${fieldLabels[fieldKey]} revised and saved as Draft v${data.data.draftVersion.version}`)
        }
      } catch (err) {
        console.error('Failed to save revised content as version:', err)
      }
    } else {
      try {
        const response = await fetch('/api/foundation/drafts/auto-save', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            projectId,
            ...updatedContent,
          }),
        })
        const data = await response.json()
        if (data.success) {
          setSavedContent(updatedContent)
          sessionStorage.removeItem(sessionStorageKey)
        }
      } catch (err) {
        console.error('Failed to save generated content:', err)
      }
      setSuccess(`Your ${fieldLabels[fieldKey]} has been generated and applied!`)
    }

    // Note: Session status is updated via onSessionStatusChange callback from the panel
    setTimeout(() => setSuccess(null), 6000)

    // Close the modal and clear revise state
    setShowGuidedSession(false)
    setGuidedSessionComponent(null)
    setIsRevising(false)
  }

  // Handle session status change from panel (when user clicks "Continue Later")
  const handleSessionStatusChange = (status: 'in_progress' | 'completed' | null) => {
    console.log('[SessionStates] handleSessionStatusChange called:', { component: guidedSessionComponent, newStatus: status })
    if (guidedSessionComponent) {
      setSessionStates((prev) => {
        let newState
        if (status === null) {
          // Remove from state
          const { [guidedSessionComponent]: _, ...rest } = prev
          newState = rest
        } else {
          newState = {
            ...prev,
            [guidedSessionComponent]: status,
          }
        }
        console.log('[SessionStates] Updated state:', newState)
        return newState
      })
    }
  }

  // Handle "Save & Continue" - apply content and open next component's guided session
  const handleContinueToNext = async (nextComponent: string, generatedContent: string) => {
    // First apply the content from the current component
    if (guidedSessionComponent) {
      const fieldMap: Record<string, keyof FoundationContent> = {
        'who-we-are': 'whoWeAre',
        'purpose': 'purpose',
        'winning-aspiration': 'winningAspiration',
        'north-star': 'northStar',
        'core-values': 'coreValues',
      }

      const fieldKey = fieldMap[guidedSessionComponent]
      if (fieldKey) {
        const updatedContent = {
          ...currentContent,
          [fieldKey]: generatedContent,
        }
        setCurrentContent(updatedContent)

        // Issue #12: Cache locally in case save fails
        try {
          localStorage.setItem(`foundation-cache-${projectId}`, JSON.stringify(updatedContent))
        } catch { /* localStorage unavailable */ }

        // Issue #21: Cancel pending auto-save before explicit save
        cancelPendingAutoSave()

        // Save to database - versioned save when revising, auto-save otherwise
        let saveSucceeded = false
        const saveUrl = isRevising ? '/api/foundation/drafts/save-version' : '/api/foundation/drafts/auto-save'
        try {
          const response = await fetch(saveUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ projectId, ...updatedContent }),
          })
          const data = await response.json()
          if (data.success) {
            setSavedContent(updatedContent)
            sessionStorage.removeItem(sessionStorageKey)
            if (isRevising) fetchDraftVersions()
            saveSucceeded = true
            // Issue #12: Clear local cache on success
            try { localStorage.removeItem(`foundation-cache-${projectId}`) } catch { /* */ }
          }
        } catch (err) {
          console.error('Failed to save content:', err)
          // Issue #12: Show error but don't block - content is cached locally
          setError('Save failed - your work is saved locally and will sync when connection is restored.')
          setTimeout(() => setError(null), 6000)
        }

        // Issue #1: Only update sessionStates after save succeeds
        if (saveSucceeded) {
          setSessionStates((prev) => ({
            ...prev,
            [guidedSessionComponent]: 'completed',
          }))
        }
      }
    }

    // Clear revise mode since content has been applied
    setIsRevising(false)

    // Keep panel open and just switch to the next component
    setGuidedSessionComponent(nextComponent)
    setSessionStartMode('chat')

    setSuccess(`Applied content and starting ${nextComponent.replace(/-/g, ' ')}!`)
    setTimeout(() => setSuccess(null), 4000)
  }

  // Save preferred mode to project settings (project-level persistence)
  const savePreferredMode = async (mode: 'guided' | 'expert') => {
    try {
      await fetch(`/api/project-settings/${projectId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ preferredMode: mode }),
      })
    } catch (err) {
      console.error('Failed to save preferred mode:', err)
    }
  }

  // Handle Expert mode selection from choice screen
  const handleSelectExpertMode = () => {
    if (hasExistingContent) {
      setCurrentSourceMode(expertModeSource ? 'expert' : 'copilot')
      setPendingSwitchMode('expert')
      setShowModeSwitchWarning(true)
    } else {
      setFoundationMode('expert')
      savePreferredMode('expert')
    }
  }

  // Handle Copilot mode selection from choice screen
  const handleSelectCopilotMode = () => {
    if (hasExistingContent) {
      setCurrentSourceMode(expertModeSource ? 'expert' : 'copilot')
      setPendingSwitchMode('copilot')
      setShowModeSwitchWarning(true)
    } else {
      setFoundationMode('copilot')
      savePreferredMode('guided')
      // Start with the first component - Who We Are
      setGuidedSessionComponent('who-we-are')
      setSessionStartMode('chat')
      setShowGuidedSession(true)
    }
  }

  // Handle Expert mode upload complete
  const handleExpertUploadComplete = (data: ParsedExpertData) => {
    setExpertParsedData(data)
    setFoundationMode('expert-review')
  }

  // Handle "Save & Complete Foundation" - apply content and show coherence review
  const handleFoundationComplete = async (generatedContent: string) => {
    // Apply the content from the last component
    if (guidedSessionComponent) {
      const fieldMap: Record<string, keyof FoundationContent> = {
        'who-we-are': 'whoWeAre',
        'purpose': 'purpose',
        'winning-aspiration': 'winningAspiration',
        'north-star': 'northStar',
        'core-values': 'coreValues',
      }

      const fieldKey = fieldMap[guidedSessionComponent]
      if (fieldKey) {
        const updatedContent = {
          ...currentContent,
          [fieldKey]: generatedContent,
        }
        setCurrentContent(updatedContent)

        // Issue #12: Cache locally in case save fails
        try {
          localStorage.setItem(`foundation-cache-${projectId}`, JSON.stringify(updatedContent))
        } catch { /* localStorage unavailable */ }

        // Issue #21: Cancel pending auto-save before explicit save
        cancelPendingAutoSave()

        // Save to database - versioned save when revising, auto-save otherwise
        let saveSucceeded = false
        const saveUrl = isRevising ? '/api/foundation/drafts/save-version' : '/api/foundation/drafts/auto-save'
        try {
          const response = await fetch(saveUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ projectId, ...updatedContent }),
          })
          const data = await response.json()
          if (data.success) {
            setSavedContent(updatedContent)
            sessionStorage.removeItem(sessionStorageKey)
            if (isRevising) fetchDraftVersions()
            saveSucceeded = true
            // Issue #12: Clear local cache on success
            try { localStorage.removeItem(`foundation-cache-${projectId}`) } catch { /* */ }
          }
        } catch (err) {
          console.error('Failed to save content:', err)
          // Issue #12: Show error but don't block - content is cached locally
          setError('Save failed - your work is saved locally and will sync when connection is restored.')
          setTimeout(() => setError(null), 6000)
        }

        // Issue #1: Only update sessionStates after save succeeds
        if (saveSucceeded) {
          setSessionStates((prev) => ({
            ...prev,
            [guidedSessionComponent]: 'completed',
          }))
        }
      }
    }

    // Close the guided session modal and show coherence review modal
    setShowGuidedSession(false)
    setGuidedSessionComponent(null)
    setIsRevising(false)
    setPendingFoundationComplete(true)
    setShowCoherenceReview(true)
  }

  // Handle coherence review completion - show celebration modal
  const handleCoherenceReviewComplete = () => {
    setShowCoherenceReview(false)
    setPendingFoundationComplete(false)
    setShowCelebrationModal(true)
  }

  // Handle coherence review close (user wants to edit) - just close the modal
  const handleCoherenceReviewClose = () => {
    setShowCoherenceReview(false)
    setPendingFoundationComplete(false)
  }

  // Auto-resize textarea to fit content
  const autoResize = useCallback((element: HTMLTextAreaElement | null) => {
    if (!element) return
    // Reset height first to get accurate scrollHeight
    element.style.height = 'auto'
    // Set to scrollHeight with a small buffer for better UX
    const newHeight = Math.max(element.scrollHeight, 80)
    element.style.height = newHeight + 'px'
  }, [])

  // Trigger auto-resize on all textareas when content changes from external source
  useEffect(() => {
    // Small delay to ensure DOM has updated with new content
    const timer = setTimeout(() => {
      const textareas = document.querySelectorAll<HTMLTextAreaElement>('.draft-textarea')
      textareas.forEach(textarea => autoResize(textarea))
    }, 10)
    return () => clearTimeout(timer)
  }, [currentContent, autoResize])

  // Close export menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(event.target as Node)) {
        setShowExportMenu(false)
      }
    }

    if (showExportMenu) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [showExportMenu])

  // Expert Mode: Generate Foundation from uploaded template data
  const handleExpertGenerate = async () => {
    if (!expertParsedData || isExpertGenerating) return

    setIsExpertGenerating(true)
    setExpertGenerateProgress('Preparing interview data...')
    setExpertGenerateError(null)

    try {
      const response = await fetch('/api/foundation/expert/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId,
          templateData: {
            componentData: expertParsedData.componentData,
          },
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to start generation')
      }

      const reader = response.body?.getReader()
      if (!reader) {
        throw new Error('No response stream')
      }

      const decoder = new TextDecoder()
      let buffer = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n\n')
        buffer = lines.pop() || ''

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6))

              if (data.type === 'progress') {
                setExpertGenerateProgress(data.message || 'Processing...')
              } else if (data.type === 'chunk') {
                setExpertGenerateProgress('Generating Foundation content...')
              } else if (data.type === 'complete') {
                // Success! Update content and switch to review mode
                const iteration = data.iteration
                if (iteration) {
                  setCurrentContent({
                    whoWeAre: iteration.whoWeAre || '',
                    purpose: iteration.purpose || '',
                    winningAspiration: iteration.winningAspiration || '',
                    northStar: iteration.northStar || '',
                    coreValues: iteration.coreValues || '',
                  })
                  setSavedContent({
                    whoWeAre: iteration.whoWeAre || '',
                    purpose: iteration.purpose || '',
                    winningAspiration: iteration.winningAspiration || '',
                    northStar: iteration.northStar || '',
                    coreValues: iteration.coreValues || '',
                  })
                  // Add new iteration to the list
                  setIterations(prev => [...prev, iteration])
                  // Track expert mode source for banner
                  setExpertModeSource({
                    totalAnswers: expertParsedData.stats.totalAnswers,
                    totalInterviewees: expertParsedData.stats.totalInterviewees,
                    generatedAt: new Date(),
                  })

                  // Mark ALL session states as completed (Expert Mode generates all at once)
                  setSessionStates({
                    'who-we-are': 'completed',
                    'purpose': 'completed',
                    'winning-aspiration': 'completed',
                    'north-star': 'completed',
                    'core-values': 'completed',
                  })

                  setSuccess(`Foundation generated from ${expertParsedData.stats.totalAnswers} interview answers!`)
                  setFoundationMode('review')
                  setTimeout(() => setSuccess(null), 5000)
                }
                setIsExpertGenerating(false)
                setExpertGenerateProgress('')
                return
              } else if (data.type === 'error' || data.type === 'rate_limit' || data.type === 'overloaded') {
                throw new Error(data.error || 'Generation failed')
              }
            } catch (parseErr) {
              // Ignore parse errors for incomplete chunks
            }
          }
        }
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Generation failed'
      setExpertGenerateError(errorMessage)
      setError(errorMessage)
      setTimeout(() => setError(null), 5000)
    } finally {
      setIsExpertGenerating(false)
      setExpertGenerateProgress('')
    }
  }

  // Export to Excel
  const handleExportExcel = async () => {
    try {
      setIsExporting(true)
      setShowExportMenu(false)
      const blob = await exportToExcel({
        projectName: project?.name || 'Strategy',
        content: currentContent,
        version: displayedDraftVersion || currentDraftVersion,
      })
      const filename = `${project?.name || 'Strategic'}-Foundation-v${displayedDraftVersion || currentDraftVersion}.xlsx`
      downloadBlob(blob, filename.replace(/\s+/g, '-'))
      setSuccess('Excel file downloaded successfully!')
      setTimeout(() => setSuccess(null), 6000)
    } catch (err) {
      console.error('Export failed:', err)
      setError('Failed to export to Excel')
    } finally {
      setIsExporting(false)
    }
  }

  // Export to PowerPoint
  const handleExportPowerPoint = async () => {
    try {
      setIsExporting(true)
      setShowExportMenu(false)
      const blob = await exportToPowerPoint({
        projectName: project?.name || 'Strategy',
        content: currentContent,
        version: displayedDraftVersion || currentDraftVersion,
      })
      const filename = `${project?.name || 'Strategic'}-Foundation-v${displayedDraftVersion || currentDraftVersion}.pptx`
      downloadBlob(blob, filename.replace(/\s+/g, '-'))
      setSuccess('PowerPoint file downloaded successfully!')
      setTimeout(() => setSuccess(null), 6000)
    } catch (err) {
      console.error('Export failed:', err)
      setError('Failed to export to PowerPoint')
    } finally {
      setIsExporting(false)
    }
  }

  if (!project) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50">
        <div className="w-16 h-16 bg-indigo-100 rounded-2xl flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
        </div>
      </div>
    )
  }

  return (
    <ProjectLayout projectId={projectId} projectName={project.name}>
      {/* Rate Limit Modal */}
      <RateLimitModal
        isOpen={showRateLimitModal}
        rateLimitInfo={rateLimitInfo}
        onClose={() => setShowRateLimitModal(false)}
      />

      {/* Welcome Modal - Strategy Copilot Introduction */}
      {showWelcomeModal && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center">
          <div className="fixed inset-0 bg-gradient-to-br from-slate-900/80 to-indigo-900/80 backdrop-blur-sm" />
          <div className="relative bg-white rounded-2xl shadow-2xl max-w-2xl mx-4 p-8 animate-in fade-in zoom-in-95 duration-300">
            {/* Logo/Icon */}
            <div className="w-16 h-16 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-indigo-200">
              <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
              </svg>
            </div>

            <h2 className="text-3xl font-black text-slate-900 text-center mb-3">
              Welcome to Strategy Copilot
            </h2>

            <p className="text-slate-600 text-center mb-8 max-w-lg mx-auto">
              Your strategic planning journey has 4 phases. Strategy Copilot will
              guide you through each one to ensure your outcomes match your needs.
            </p>

            {/* 4 Phases Visual */}
            <div className="flex items-center justify-center gap-3 mb-8">
              {[
                { num: 1, label: 'Foundation', active: true },
                { num: 2, label: 'Analysis', active: false },
                { num: 3, label: 'Strategy', active: false },
                { num: 4, label: 'Action', active: false },
              ].map((phase, index, arr) => (
                <div key={phase.num} className="flex items-center">
                  <div className="text-center">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center shadow-md ${
                      phase.active
                        ? 'bg-gradient-to-br from-indigo-500 to-purple-600 shadow-indigo-200'
                        : 'bg-white shadow-slate-200'
                    }`}>
                      <span className={`text-lg font-black ${phase.active ? 'text-white' : 'text-slate-400'}`}>
                        {phase.num}
                      </span>
                    </div>
                    <p className={`mt-2 text-xs font-semibold ${phase.active ? 'text-indigo-600' : 'text-slate-500'}`}>
                      {phase.label}
                    </p>
                  </div>
                  {index < arr.length - 1 && (
                    <div className="w-6 h-0.5 bg-slate-200 mx-1" />
                  )}
                </div>
              ))}
            </div>

            {/* What you'll define section */}
            <div className="bg-slate-50 rounded-xl p-5 mb-6">
              <h3 className="text-sm font-bold text-slate-800 text-center mb-3">
                You'll start with Foundation, defining:
              </h3>
              <div className="flex flex-wrap justify-center gap-2">
                {['Who We Are', 'Purpose', 'Winning Aspiration', 'North Star', 'Core Values'].map((item, i) => (
                  <div key={item} className="flex items-center gap-1.5 px-3 py-1.5 bg-white rounded-full border border-slate-200">
                    <span className="w-4 h-4 bg-indigo-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                      {i + 1}
                    </span>
                    <span className="text-xs font-medium text-slate-700">{item}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* CTA Button */}
            <button
              onClick={handleCompleteWelcome}
              className="w-full group px-6 py-4 bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-bold text-lg rounded-xl hover:from-indigo-700 hover:to-purple-700 transition-all shadow-lg hover:shadow-xl flex items-center justify-center gap-2"
            >
              <span>Begin Your Journey</span>
              <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
              <span className="flex items-center px-1.5 py-0.5 bg-indigo-500 rounded text-[10px] font-mono ml-1">
                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M3 10h10M13 6l4 4m0 0l-4 4m4-4H3" />
                </svg>
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Foundation Coherence Review Modal */}
      <FoundationCoherenceReview
        isOpen={showCoherenceReview}
        onClose={handleCoherenceReviewClose}
        onComplete={handleCoherenceReviewComplete}
        projectId={projectId}
        content={currentContent}
      />

      {/* Foundation Celebration Modal */}
      <FoundationCelebration
        isOpen={showCelebrationModal}
        onClose={() => setShowCelebrationModal(false)}
        projectId={projectId}
        componentStates={sessionStates}
      />

      {/* Mode Switch Warning Modal (Phase 9) */}
      <ModeSwitchWarning
        isOpen={showModeSwitchWarning}
        onClose={() => {
          setShowModeSwitchWarning(false)
          setPendingSwitchMode(null)
        }}
        onConfirm={confirmModeSwitch}
        fromMode={currentSourceMode || 'copilot'}
        toMode={pendingSwitchMode || 'expert'}
        hasExistingContent={hasExistingContent}
      />

      {/* Per-Component Refinement Chat Panel */}
      <RefinementChatPanel
        isOpen={!!refiningComponent}
        onClose={() => setRefiningComponent(null)}
        componentName={
          refiningComponent
            ? inputFields.find(f => f.id === refiningComponent)?.label || refiningComponent
            : ''
        }
        componentId={refiningComponent || ''}
        currentContent={refiningComponent ? currentContent[refiningComponent as keyof FoundationContent] || '' : ''}
        onApplyRefinement={async (newContent) => {
          if (refiningComponent) {
            const fieldKey = refiningComponent as keyof FoundationContent

            // Save pre-refinement content as baseline version if no versions exist
            try {
              const checkRes = await fetch(`/api/foundation/drafts/${projectId}`)
              const checkData = await checkRes.json()
              const existingVersions = checkData.data?.draftVersions || []
              if (existingVersions.length === 0) {
                await fetch('/api/foundation/drafts/save-version', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ projectId, ...currentContent }),
                })
              }
            } catch (err) {
              console.error('Failed to save baseline version:', err)
            }

            // Update local state
            handleChange(fieldKey, newContent)

            // Save refined content as a new version
            const updatedContent = { ...currentContent, [fieldKey]: newContent }
            try {
              const response = await fetch('/api/foundation/drafts/save-version', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ projectId, ...updatedContent }),
              })
              const data = await response.json()
              if (data.success && data.data?.draftVersion) {
                setSavedContent(updatedContent)
                setSuccess(`AI Refinement saved as Draft v${data.data.draftVersion.version}`)
                fetchDraftVersions()
                setTimeout(() => setSuccess(null), 6000)
              }
            } catch (err) {
              console.error('Failed to save version on AI refinement:', err)
            }
          }
        }}
        projectId={projectId}
      />

      {/* Guided Session Panel (Copilot) - Modal */}
      {guidedSessionComponent && (
        <GuidedSessionPanel
          isOpen={showGuidedSession}
          onClose={() => {
            setShowGuidedSession(false)
            setGuidedSessionComponent(null)
            setCopilotPanelMode('guided') // Reset to guided mode
            setSessionStartMode('chat') // Reset to prevent stale 'fresh'/'summary' leaking
            setIsRevising(false) // Clear revise mode
          }}
          projectId={projectId}
          phase="foundation"
          component={guidedSessionComponent}
          onComplete={handleGuidedSessionComplete}
          onSessionStatusChange={handleSessionStatusChange}
          onContinueToNext={handleContinueToNext}
          onFoundationComplete={handleFoundationComplete}
          startMode={sessionStartMode}
          componentStates={sessionStates}
          panelMode={copilotPanelMode}
          refineContent={refineComponentContent}
          refineComponentName={refineComponentName}
          hasExistingContent={(() => {
            const fieldMap: Record<string, keyof FoundationContent> = {
              'who-we-are': 'whoWeAre', 'purpose': 'purpose',
              'winning-aspiration': 'winningAspiration', 'north-star': 'northStar',
              'core-values': 'coreValues'
            }
            const fk = fieldMap[guidedSessionComponent]
            return fk ? !!currentContent[fk]?.trim() : false
          })()}
          onCancelSession={async () => {
            // Archive the current (empty/in_progress) session and restore completed state
            try {
              await fetch(`/api/guided-session/${projectId}/${guidedSessionComponent}/archive`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ phase: 'foundation' }),
              })
            } catch (err) {
              console.error('Failed to archive session:', err)
            }
            // Restore component to completed status
            setSessionStates((prev) => ({
              ...prev,
              [guidedSessionComponent!]: 'completed',
            }))
            // Close the panel
            setShowGuidedSession(false)
            setGuidedSessionComponent(null)
            setCopilotPanelMode('guided')
            setSessionStartMode('chat')
            setIsRevising(false)
          }}
          onRefineComplete={async (newContent) => {
            // Apply the refined content
            const fieldMap: Record<string, keyof FoundationContent> = {
              'who-we-are': 'whoWeAre',
              'purpose': 'purpose',
              'winning-aspiration': 'winningAspiration',
              'north-star': 'northStar',
              'core-values': 'coreValues'
            }
            const fieldKey = fieldMap[guidedSessionComponent]
            if (fieldKey) {
              // Save pre-refinement content as a baseline version if no versions exist yet
              // This ensures the old content is preserved in version history
              try {
                const checkRes = await fetch(`/api/foundation/drafts/${projectId}`)
                const checkData = await checkRes.json()
                const existingVersions = checkData.data?.draftVersions || []
                if (existingVersions.length === 0) {
                  // No versions exist yet - save old content as baseline v1
                  await fetch('/api/foundation/drafts/save-version', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      projectId,
                      ...currentContent,
                    }),
                  })
                }
              } catch (err) {
                console.error('Failed to save baseline version:', err)
              }

              // Update local state
              handleChange(fieldKey, newContent)

              // Save the refined content as a new version
              const updatedContent = { ...currentContent, [fieldKey]: newContent }
              try {
                const response = await fetch('/api/foundation/drafts/save-version', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    projectId,
                    ...updatedContent,
                  }),
                })
                const data = await response.json()
                if (data.success && data.data?.draftVersion) {
                  setSavedContent(updatedContent)
                  setSuccess(`AI Refinement saved as Draft v${data.data.draftVersion.version}`)
                  fetchDraftVersions()
                  setTimeout(() => setSuccess(null), 6000)
                }
              } catch (err) {
                console.error('Failed to save version on AI refinement:', err)
              }
            }
            // Switch to idle state
            setCopilotPanelMode('idle')
          }}
        />
      )}

      {/* Refine Choice Modal - for completed sessions */}
      {showRefineChoiceModal && (
        <div className="fixed inset-0 z-[10001] flex items-center justify-center">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => {
              setShowRefineChoiceModal(false)
              setGuidedSessionComponent(null)
            }}
          />
          <div className="relative bg-white rounded-2xl shadow-2xl p-6 max-w-sm w-full mx-4 z-10">
            <h3 className="text-lg font-bold text-slate-800 mb-2">
              You&apos;ve already completed this guide
            </h3>
            <p className="text-sm text-slate-500 mb-5">
              What would you like to do?
            </p>

            <div className="space-y-3">
              <button
                onClick={handleEditPreviousAnswers}
                className="w-full flex items-center gap-3 p-4 rounded-xl border-2 border-slate-200 hover:border-indigo-400 hover:bg-indigo-50 transition-all text-left group"
              >
                <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center group-hover:bg-indigo-200 transition-colors">
                  <svg className="w-5 h-5 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                </div>
                <div>
                  <p className="font-semibold text-slate-800">Edit Previous Answers</p>
                  <p className="text-xs text-slate-500">Review and adjust your answers</p>
                </div>
              </button>

              <button
                onClick={handleStartFresh}
                className="w-full flex items-center gap-3 p-4 rounded-xl border-2 border-slate-200 hover:border-amber-400 hover:bg-amber-50 transition-all text-left group"
              >
                <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center group-hover:bg-amber-200 transition-colors">
                  <svg className="w-5 h-5 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                </div>
                <div>
                  <p className="font-semibold text-slate-800">Start Fresh</p>
                  <p className="text-xs text-slate-500">Begin from question 1</p>
                </div>
              </button>
            </div>

            <button
              onClick={() => {
                setShowRefineChoiceModal(false)
                setGuidedSessionComponent(null)
              }}
              className="absolute top-4 right-4 p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      )}

      {/* Unsaved Changes Warning Modal */}
      <Modal
        isOpen={showUnsavedWarning}
        onClose={cancelPendingAction}
        title="Unsaved Changes"
        size="sm"
        footer={
          <>
            <button
              onClick={cancelPendingAction}
              className="px-4 py-2 text-sm font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={proceedWithoutSaving}
              className="px-4 py-2 text-sm font-medium text-amber-700 bg-amber-50 border border-amber-200 rounded-lg hover:bg-amber-100 transition-colors"
            >
              Discard Changes
            </button>
            <button
              onClick={saveAndProceed}
              disabled={isSaving}
              className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50"
            >
              {isSaving ? 'Saving...' : 'Save & Continue'}
            </button>
          </>
        }
      >
        <div className="flex items-start gap-4">
          <div className="flex-shrink-0 w-10 h-10 bg-amber-100 rounded-full flex items-center justify-center">
            <svg className="w-5 h-5 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <div>
            <p className="text-slate-700 text-sm">
              You have unsaved changes in your draft. What would you like to do?
            </p>
            <p className="text-slate-500 text-xs mt-2">
              If you continue without saving, your current edits will be lost.
            </p>
          </div>
        </div>
      </Modal>

      {/* No Changes Detected Modal */}
      <Modal
        isOpen={showNoChangesModal}
        onClose={() => setShowNoChangesModal(false)}
        title="No Changes Detected"
        size="sm"
        footer={
          <>
            <button
              onClick={() => setShowNoChangesModal(false)}
              className="px-4 py-2 text-sm font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                setShowNoChangesModal(false)
                refineWithAI({ skipCache: true, forceRefine: true })
              }}
              className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors"
            >
              Refine Anyway
            </button>
          </>
        }
      >
        <div className="flex items-start gap-4">
          <div className="flex-shrink-0 w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
            <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div>
            <p className="text-slate-700 text-sm">
              Your draft hasn't changed since the last refinement.
            </p>
            <p className="text-slate-500 text-xs mt-2">
              Would you like to generate a fresh AI suggestion anyway? This will create a new version with potentially different recommendations.
            </p>
          </div>
        </div>
      </Modal>

      {/* Issue #19: Start Fresh Confirmation Modal */}
      <Modal
        isOpen={showStartFreshConfirmation}
        onClose={() => setShowStartFreshConfirmation(false)}
        title="Start Fresh?"
        size="sm"
        footer={
          <>
            <button
              onClick={() => setShowStartFreshConfirmation(false)}
              className="px-4 py-2 text-sm font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                setShowStartFreshConfirmation(false)
                // Issue #9: Clear sessionStates immediately
                setSessionStates({})
                // Persist fresh intent so it survives navigation
                sessionStorage.setItem(startFreshKey, 'true')
                setFoundationMode('choice')
              }}
              className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 transition-colors"
            >
              Yes, Start Fresh
            </button>
          </>
        }
      >
        <div className="flex items-start gap-4">
          <div className="flex-shrink-0 w-10 h-10 bg-red-100 rounded-full flex items-center justify-center">
            <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <div>
            <p className="text-slate-700 text-sm">
              This will clear all Foundation content and start over from the mode selection screen.
            </p>
            <p className="text-slate-500 text-xs mt-2">
              Your existing content will remain saved in previous versions, but the current working draft will be reset.
            </p>
          </div>
        </div>
      </Modal>

      {/* Toast Notifications */}
      {(error || success) && (
        <div className="fixed bottom-6 right-6 z-50 animate-in slide-in-from-bottom-4 fade-in duration-300">
          {error && (
            <div className="flex items-center gap-3 px-4 py-3 bg-red-600 text-white rounded-xl shadow-lg shadow-red-200/50 max-w-sm">
              <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <p className="text-sm font-medium flex-1">{error}</p>
              <button onClick={() => setError(null)} className="text-red-200 hover:text-white ml-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          )}
          {success && (
            <div className="flex items-center gap-3 px-4 py-3 bg-emerald-600 text-white rounded-xl shadow-lg shadow-emerald-200/50 max-w-sm">
              <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              <p className="text-sm font-medium flex-1">{success}</p>
              <button onClick={() => setSuccess(null)} className="text-emerald-200 hover:text-white ml-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          )}
        </div>
      )}


      <div className="bg-slate-50 flex flex-col min-h-screen">
        {/* Mode Choice Screen - shown when Foundation is empty */}
        {foundationMode === 'choice' ? (
          <>
            {/* Mode Choice Screen — no separate banner, the screen has its own header */}
            <ModeChoiceScreen
              onSelectExpert={handleSelectExpertMode}
              onSelectCopilot={handleSelectCopilotMode}
            />
          </>
        ) : foundationMode === 'expert' ? (
          <>
            {/* Expert Mode Header */}
            <div className="sticky top-0 z-20 p-4 lg:px-8 lg:pt-6 border-b border-slate-200 bg-white">
              <div className="max-w-7xl mx-auto">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-blue-600 text-lg">📄</span>
                      <span className="text-xs font-bold text-blue-600 uppercase tracking-wide">Expert Mode</span>
                    </div>
                    <h2 className="text-3xl font-black text-slate-900 tracking-tight">Strategic Foundation</h2>
                    <p className="text-slate-500 font-medium mt-1">Upload interview templates to generate content.</p>
                  </div>
                  <button
                    onClick={() => setFoundationMode('choice')}
                    className="px-4 py-2 text-sm font-medium text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                  >
                    ← Back to Choice
                  </button>
                </div>
              </div>
            </div>

            {/* Expert Mode Upload Content */}
            <div className="flex-1 p-8 max-w-3xl mx-auto">
              <ExpertModeUpload
                onUploadComplete={handleExpertUploadComplete}
                onBack={() => setFoundationMode('choice')}
                onSwitchToCopilot={handleSelectCopilotMode}
              />
            </div>
          </>
        ) : foundationMode === 'expert-review' ? (
          <>
            {/* Expert Mode Review Header */}
            <div className="sticky top-0 z-20 p-4 lg:px-8 lg:pt-6 border-b border-slate-200 bg-white">
              <div className="max-w-7xl mx-auto">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-blue-600 text-lg">📄</span>
                      <span className="text-xs font-bold text-blue-600 uppercase tracking-wide">Expert Mode - Review</span>
                    </div>
                    <h2 className="text-3xl font-black text-slate-900 tracking-tight">Review Your Answers</h2>
                    <p className="text-slate-500 font-medium mt-1">Review and generate your Foundation content.</p>
                  </div>
                  <button
                    onClick={() => setFoundationMode('expert')}
                    className="px-4 py-2 text-sm font-medium text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                  >
                    ← Back to Upload
                  </button>
                </div>
              </div>
            </div>

            {/* Expert Mode Review Content - Placeholder for Phase 6/7 */}
            <div className="flex-1 p-8 max-w-4xl mx-auto">
              {expertParsedData && (
                <>
                  {/* Summary Stats */}
                  <div className="bg-white rounded-2xl border border-slate-200 p-6 mb-6">
                    <h3 className="text-lg font-bold text-slate-800 mb-4">Template Summary</h3>
                    <div className="grid grid-cols-4 gap-4">
                      <div className="text-center p-4 bg-slate-50 rounded-xl">
                        <p className="text-3xl font-bold text-slate-800">{expertParsedData.stats.totalComponents}</p>
                        <p className="text-sm text-slate-500">Components</p>
                      </div>
                      <div className="text-center p-4 bg-slate-50 rounded-xl">
                        <p className="text-3xl font-bold text-slate-800">{expertParsedData.stats.totalInterviewees}</p>
                        <p className="text-sm text-slate-500">Interviewees</p>
                      </div>
                      <div className="text-center p-4 bg-emerald-50 rounded-xl">
                        <p className="text-3xl font-bold text-emerald-600">{expertParsedData.stats.totalAnswers}</p>
                        <p className="text-sm text-slate-500">Answers</p>
                      </div>
                      <div className="text-center p-4 bg-blue-50 rounded-xl">
                        <p className="text-3xl font-bold text-blue-600">{expertParsedData.stats.fillRate}%</p>
                        <p className="text-sm text-slate-500">Fill Rate</p>
                      </div>
                    </div>
                  </div>

                  {/* Answers by Component */}
                  <div className="space-y-4 mb-6">
                    {Object.entries(expertParsedData.groupedAnswers).map(([component, interviewAnswers]) => (
                      <div key={component} className="bg-white rounded-2xl border border-slate-200 p-6">
                        <h4 className="text-md font-bold text-slate-800 mb-4 flex items-center gap-2">
                          <span className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center text-xs font-bold">
                            {interviewAnswers.length}
                          </span>
                          {component}
                        </h4>
                        {interviewAnswers.length > 0 ? (
                          <div className="space-y-3">
                            {interviewAnswers.map((ia, idx) => (
                              <div key={idx} className="border-l-2 border-indigo-200 pl-4 py-2">
                                <p className="text-xs text-indigo-600 font-medium mb-1">{ia.interviewTitle}</p>
                                <p className="text-sm text-slate-800">{ia.answer}</p>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-sm text-slate-400 italic">No answers provided for this component</p>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Generate Foundation Button */}
                  <div className="bg-gradient-to-r from-indigo-50 to-purple-50 rounded-2xl border border-indigo-200 p-8">
                    {isExpertGenerating ? (
                      /* Generation in progress */
                      <div className="text-center">
                        <div className="inline-flex items-center justify-center w-16 h-16 bg-white rounded-2xl shadow-lg mb-4">
                          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
                        </div>
                        <h3 className="text-xl font-bold text-slate-800 mb-2">Generating Foundation</h3>
                        <p className="text-indigo-600 font-medium mb-4">{expertGenerateProgress}</p>
                        <div className="w-full max-w-md mx-auto bg-white rounded-full h-2 overflow-hidden">
                          <div className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 animate-pulse" style={{ width: '60%' }}></div>
                        </div>
                        <p className="text-slate-400 text-sm mt-4">
                          Strategy Copilot is synthesizing {expertParsedData.stats.totalAnswers} interview answers...
                        </p>
                      </div>
                    ) : expertGenerateError ? (
                      /* Error state */
                      <div className="text-center">
                        <div className="inline-flex items-center justify-center w-16 h-16 bg-red-100 rounded-2xl mb-4">
                          <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                        </div>
                        <h3 className="text-xl font-bold text-slate-800 mb-2">Generation Failed</h3>
                        <p className="text-red-600 text-sm mb-4">{expertGenerateError}</p>
                        <button
                          onClick={handleExpertGenerate}
                          className="px-6 py-3 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 transition-colors"
                        >
                          Try Again
                        </button>
                      </div>
                    ) : (
                      /* Ready to generate */
                      <div className="text-center">
                        <div className="inline-flex items-center justify-center w-16 h-16 bg-white rounded-2xl shadow-lg mb-4">
                          <svg className="w-8 h-8 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                          </svg>
                        </div>
                        <h3 className="text-xl font-bold text-slate-800 mb-2">Ready to Generate</h3>
                        <p className="text-slate-500 text-sm mb-6 max-w-md mx-auto">
                          Strategy Copilot will synthesize {expertParsedData.stats.totalAnswers} interview answers
                          from {expertParsedData.stats.totalInterviewees} stakeholders into cohesive Foundation content.
                        </p>
                        <button
                          onClick={handleExpertGenerate}
                          disabled={expertParsedData.stats.totalAnswers === 0}
                          className="px-8 py-4 bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-bold rounded-xl hover:from-indigo-700 hover:to-purple-700 transition-all shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none disabled:shadow-none"
                        >
                          Generate Foundation
                        </button>
                        {expertParsedData.stats.totalAnswers === 0 && (
                          <p className="text-amber-600 text-sm mt-3">
                            Please add at least one interview answer to generate content.
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </>
        ) : (
          <>
            {/* Top Sticky Banner - Title, Chat, Export */}
            <div className="sticky top-0 z-30 bg-white border-b border-slate-200">
              <div className="max-w-7xl mx-auto px-4 lg:px-8 py-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-3xl font-black text-slate-900 tracking-tight">Strategic Foundation</h2>
                    <p className="text-slate-500 font-medium mt-1">Define your core identity.</p>
                  </div>
                  <div className="flex items-center gap-1">
                    {/* Mode Switch Icon */}
                    <button
                      onClick={() => {
                        handleModeSwitch(expertModeSource ? 'copilot' : 'expert')
                      }}
                      className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                      title={expertModeSource ? 'Switch to Guided Mode' : 'Switch to Expert Mode'}
                    >
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                      </svg>
                    </button>
                    {/* Chat Icon */}
                    <button
                      className="relative p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                      title="Team Chat"
                    >
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                      </svg>
                      {unresolvedCommentCount > 0 && (
                        <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center">
                          {unresolvedCommentCount > 9 ? '9+' : unresolvedCommentCount}
                        </span>
                      )}
                    </button>
                    {/* Export Icon (dropdown) */}
                    <div className="relative" ref={exportMenuRef}>
                      <button
                        onClick={() => setShowExportMenu(!showExportMenu)}
                        className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                        title="Export"
                      >
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                        </svg>
                      </button>
                      {showExportMenu && (
                        <div className="absolute right-0 mt-2 w-48 bg-white border border-slate-200 rounded-xl shadow-lg z-50">
                          <button
                            onClick={async () => {
                              setIsExporting(true)
                              const blob = await exportToExcel({ projectName: project?.name || 'Foundation', content: currentContent })
                              downloadBlob(blob, `${project?.name || 'foundation'}-foundation.xlsx`)
                              setIsExporting(false)
                              setShowExportMenu(false)
                            }}
                            className="w-full flex items-center gap-3 px-4 py-3 text-left text-sm text-slate-700 hover:bg-slate-50 first:rounded-t-xl"
                          >
                            <svg className="w-4 h-4 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                            Export to Excel
                          </button>
                          <button
                            onClick={async () => {
                              setIsExporting(true)
                              const blob = await exportToPowerPoint({ projectName: project?.name || 'Foundation', content: currentContent })
                              downloadBlob(blob, `${project?.name || 'foundation'}-foundation.pptx`)
                              setIsExporting(false)
                              setShowExportMenu(false)
                            }}
                            className="w-full flex items-center gap-3 px-4 py-3 text-left text-sm text-slate-700 hover:bg-slate-50 last:rounded-b-xl"
                          >
                            <svg className="w-4 h-4 text-orange-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                            </svg>
                            Export to PowerPoint
                          </button>
                        </div>
                      )}
                    </div>
                    {/* Start Fresh Icon */}
                    <button
                      onClick={() => setShowStartFreshConfirmation(true)}
                      className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                      title="Start Fresh"
                    >
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className={`transition-all duration-300 ${showGuidedSession ? 'mr-[37%]' : ''}`}>
              <FoundationDashboardView
              content={currentContent}
              sessionStates={sessionStates}
              onRevise={(component) => {
                // Map component to content field
                const fieldMap: Record<string, keyof FoundationContent> = {
                  'who-we-are': 'whoWeAre',
                  'purpose': 'purpose',
                  'winning-aspiration': 'winningAspiration',
                  'north-star': 'northStar',
                  'core-values': 'coreValues'
                }
                const contentKey = fieldMap[component]
                const contentValue = currentContent[contentKey] || ''
                const rawStatus = sessionStates[component]

                // FIX: Validate status - reconcile session state with actual content
                // 1. If marked completed but no content → treat as in_progress
                // 2. If no session but content exists → treat as completed (legacy project fix)
                const validatedStatus = (rawStatus === 'completed' && !contentValue.trim())
                  ? 'in_progress'
                  : (!rawStatus && contentValue.trim())
                  ? 'completed'
                  : rawStatus

                if (validatedStatus === 'completed') {
                  // Truly completed with content - show choice modal
                  setGuidedSessionComponent(component)
                  setShowRefineChoiceModal(true)
                } else {
                  // In progress or not started - open panel directly
                  setCopilotPanelMode('guided')
                  setGuidedSessionComponent(component)
                  setSessionStartMode('chat')
                  setShowGuidedSession(true)
                }
              }}
              onAIRefine={(component) => {
                console.log('[FoundationPage] AI Refine clicked for component:', component)
                // Map component back to field id
                const fieldMap: Record<string, keyof FoundationContent> = {
                  'who-we-are': 'whoWeAre',
                  'purpose': 'purpose',
                  'winning-aspiration': 'winningAspiration',
                  'north-star': 'northStar',
                  'core-values': 'coreValues'
                }
                const labelMap: Record<string, string> = {
                  'who-we-are': 'Who We Are',
                  'purpose': 'Purpose',
                  'winning-aspiration': 'Winning Aspiration',
                  'north-star': 'North Star',
                  'core-values': 'Core Values'
                }
                const fieldKey = fieldMap[component]
                if (fieldKey) {
                  console.log('[FoundationPage] Setting AI Refine state:', { component, fieldKey })
                  setCopilotPanelMode('refine')
                  setSessionStartMode('chat') // Prevent stale 'fresh'/'summary' from leaking
                  setRefineComponentContent(currentContent[fieldKey] || '')
                  setRefineComponentName(labelMap[component] || component)
                  setGuidedSessionComponent(component)
                  setShowGuidedSession(true)
                  console.log('[FoundationPage] AI Refine state set, panel should open')
                }
              }}
              onStartFresh={() => setShowStartFreshConfirmation(true)}
              onOpenCopilot={() => {
                // Legacy project fix: account for components with content but no session record
                const nextComponent = inputFields.find(f => {
                  const hasSession = sessionStates[f.guideComponent] === 'completed'
                  const contentKey = f.id as keyof FoundationContent
                  const hasContent = currentContent[contentKey]?.trim()
                  // Component is incomplete if it has neither a completed session NOR content
                  return !hasSession && !hasContent
                })?.guideComponent || 'who-we-are'
                setCopilotPanelMode('guided')
                setGuidedSessionComponent(nextComponent)
                setSessionStartMode('chat')
                setShowGuidedSession(true)
              }}
              onEditComponent={async (component, newContent) => {
                const fieldMap: Record<string, keyof FoundationContent> = {
                  'who-we-are': 'whoWeAre',
                  'purpose': 'purpose',
                  'winning-aspiration': 'winningAspiration',
                  'north-star': 'northStar',
                  'core-values': 'coreValues'
                }
                const fieldKey = fieldMap[component] || component as keyof FoundationContent

                // Update local state only — no version created
                handleChange(fieldKey, newContent)
              }}
              targetYear={targetYear}
              onTargetYearChange={handleTargetYearChange}
              expertParsedData={expertParsedData}
              onViewAnswers={() => setShowViewAnswersModal(true)}
              draftVersions={draftVersions}
              isPanelOpen={showGuidedSession}
              activeComponent={showGuidedSession ? guidedSessionComponent : null}
              isRefining={copilotPanelMode === 'refine' && showGuidedSession}
              refiningComponent={copilotPanelMode === 'refine' ? guidedSessionComponent : null}
              isRevising={isRevising && showGuidedSession}
              revisingComponent={isRevising ? guidedSessionComponent : null}
              isExpertGenerated={!!expertModeSource}
              onRegenerate={(component) => {
                // Issue #3: Regenerate takes user back to expert review for that component
                setFoundationMode('expert-review')
              }}
              onDeleteVersion={async (versionId) => {
                try {
                  const response = await fetch('/api/foundation/drafts/delete-version', {
                    method: 'DELETE',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ projectId, versionId }),
                  })
                  const data = await response.json()
                  if (data.success) {
                    setSuccess(`Deleted version v${data.data.deletedVersion}`)
                    fetchDraftVersions()
                    setTimeout(() => setSuccess(null), 4000)
                  } else {
                    setError(data.error || 'Failed to delete version')
                    setTimeout(() => setError(null), 4000)
                  }
                } catch (err) {
                  console.error('Failed to delete version:', err)
                  setError('Failed to delete version')
                  setTimeout(() => setError(null), 4000)
                }
              }}
              onSaveAsVersion={async (component, newContent) => {
                const fieldMap: Record<string, keyof FoundationContent> = {
                  'who-we-are': 'whoWeAre',
                  'purpose': 'purpose',
                  'winning-aspiration': 'winningAspiration',
                  'north-star': 'northStar',
                  'core-values': 'coreValues'
                }
                const fieldKey = fieldMap[component]
                if (!fieldKey) return

                // Update local state first
                handleChange(fieldKey, newContent)

                try {
                  // Check if any draft versions exist yet
                  const checkRes = await fetch(`/api/foundation/drafts/${projectId}`)
                  const checkData = await checkRes.json()
                  const existingVersions = checkData.data?.draftVersions || []

                  // If no versions exist, save the CURRENT content as v1 (baseline) first
                  if (existingVersions.length === 0) {
                    await fetch('/api/foundation/drafts/save-version', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        projectId,
                        ...currentContent,
                      }),
                    })
                  }

                  // Now save the edited content as the next version
                  const updatedContent = { ...currentContent, [fieldKey]: newContent }
                  const response = await fetch('/api/foundation/drafts/save-version', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      projectId,
                      ...updatedContent,
                    }),
                  })
                  const data = await response.json()
                  if (data.success && data.data?.draftVersion) {
                    setSuccess(`Saved as Draft v${data.data.draftVersion.version}`)
                    fetchDraftVersions()
                    setTimeout(() => setSuccess(null), 6000)
                  } else {
                    setError(data.error || 'Failed to save version')
                    setTimeout(() => setError(null), 6000)
                  }
                } catch (err) {
                  console.error('Failed to save version:', err)
                  setError('Failed to save version')
                  setTimeout(() => setError(null), 6000)
                }
              }}
            />
            </div>
          </>
        )}
      </div>

      {/* View Answers Modal */}
      <ViewAnswersModal
        isOpen={showViewAnswersModal}
        onClose={() => setShowViewAnswersModal(false)}
        parsedData={expertParsedData}
      />

    </ProjectLayout>
  )
}

/**
 * Component to render formatted content for different foundation fields
 * - North Star: Renders as bullet points
 * - Core Values: Renders with "Value X: Name" headers and bullet points
 * - Others: Renders as paragraphs
 */
function FormattedContent({
  content,
  fieldType,
}: {
  content: string
  fieldType: keyof FoundationContent
}) {
  // For North Star - render as bullet list
  if (fieldType === 'northStar') {
    const lines = content.split('\n').filter(line => line.trim())
    const bullets = lines.map(line => line.replace(/^[-•]\s*/, '').trim()).filter(Boolean)

    if (bullets.length > 0) {
      return (
        <ul className="space-y-2">
          {bullets.map((bullet, index) => (
            <li key={index} className="flex items-start gap-2 text-slate-800 text-base leading-relaxed">
              <span className="text-indigo-500 mt-1">•</span>
              <span>{bullet}</span>
            </li>
          ))}
        </ul>
      )
    }
  }

  // For Core Values - render with Value headers and bullet points
  if (fieldType === 'coreValues') {
    const lines = content.split('\n')
    const values: { name: string; behaviors: string[] }[] = []
    let currentValue: { name: string; behaviors: string[] } | null = null

    lines.forEach(line => {
      const trimmedLine = line.trim()
      if (!trimmedLine) return

      // Check if this is a Value header (e.g., "Value 1: Radical Transparency")
      const valueMatch = trimmedLine.match(/^Value\s*\d+\s*:\s*(.+)$/i)
      if (valueMatch) {
        if (currentValue) {
          values.push(currentValue)
        }
        currentValue = { name: valueMatch[1].trim(), behaviors: [] }
      } else if (currentValue && (trimmedLine.startsWith('-') || trimmedLine.startsWith('•'))) {
        // This is a behavior bullet point
        currentValue.behaviors.push(trimmedLine.replace(/^[-•]\s*/, '').trim())
      } else if (currentValue) {
        // Treat non-bullet lines as behaviors too (fallback)
        currentValue.behaviors.push(trimmedLine)
      }
    })

    // Push the last value if exists
    if (currentValue) {
      values.push(currentValue)
    }

    if (values.length > 0) {
      return (
        <div className="space-y-6">
          {values.map((value, valueIndex) => (
            <div key={valueIndex}>
              <h5 className="text-base font-bold text-slate-900 mb-2">
                <span className="text-indigo-600">Value {valueIndex + 1}:</span> {value.name}
              </h5>
              <ul className="space-y-1.5 ml-1">
                {value.behaviors.map((behavior, behaviorIndex) => (
                  <li key={behaviorIndex} className="flex items-start gap-2 text-slate-700 text-sm leading-relaxed">
                    <span className="text-slate-400 mt-0.5">-</span>
                    <span>{behavior}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )
    }
  }

  // Default: render as paragraph
  return (
    <p className="text-slate-800 text-base leading-relaxed">
      {content}
    </p>
  )
}
