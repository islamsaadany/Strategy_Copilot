'use client'

import { useState, useEffect, use, useRef, useCallback } from 'react'
import { ProjectLayout } from '@/components/layout/ProjectLayout'
import { usePhaseAccess } from '@/lib/hooks/usePhaseAccess'
import { Alert } from '@/components/ui/Alert'
import { RateLimitModal } from '@/components/ui/RateLimitModal'
import { DeleteConfirmationModal } from '@/components/ui/DeleteConfirmationModal'
import { exportSwotToExcel, exportSwotToPowerPoint } from '@/lib/exports/swotExports'
import { ChatPanel, ChatButton } from '@/components/comments/ChatPanel'
import { SwotVersionHistory } from './SwotVersionHistory'
import { MicroAnalysisTab } from './MicroAnalysisTab'
import { MacroAnalysisTab } from './MacroAnalysisTab'
// New Copilot components
import { AnalysisLandingView } from '@/components/analysis/AnalysisLandingView'
import { AnalysisCopilotPanel } from '@/components/analysis/AnalysisCopilotPanel'
import { MergePromptModal } from '@/components/analysis/MergePromptModal'
import { SwotRefinementPanel } from '@/components/analysis/SwotRefinementPanel'
// Legacy Copilot components (keeping for backwards compatibility)
import { SwotGuidedSession } from '@/components/analysis/SwotGuidedSession'
import { AnalysisCelebration } from '@/components/analysis/AnalysisCelebration'
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core'
import { SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy, useSortable, arrayMove } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'

interface UploadedFile {
  id: string
  fileName: string
  fileType: string
  fileSize: string
  uploadDate: string
}

interface SwotItem {
  title: string
  description: string
  evidence?: string
  isCustom?: boolean
}

interface DepartmentSwotData {
  strengths: SwotItem[]
  weaknesses: SwotItem[]
}

interface GeneralSwotIteration {
  id: string
  version: number
  strengths: SwotItem[]
  weaknesses: SwotItem[]
  opportunities: SwotItem[]
  threats: SwotItem[]
  createdAt: string
}

interface DepartmentSwotIteration {
  id: string
  version: number
  departmentSwot: Record<string, DepartmentSwotData>
  createdAt: string
}

interface Department {
  id: string
  name: string
  description: string
}

type SwotCategory = 'strengths' | 'weaknesses' | 'opportunities' | 'threats'
type AnalysisTab = 'general' | 'department' | 'micro' | 'macro'

// Guided session types
interface GuidedSessionSummary {
  category: 'strengths' | 'weaknesses' | 'opportunities' | 'threats'
  status: 'not_started' | 'in_progress' | 'completed'
  answeredCount: number
  totalQuestions: number
  sessionId: string | null
}

interface FoundationContext {
  whoWeAre?: string | null
  purpose?: string | null
  winningAspiration?: string | null
  northStar?: string | null
  coreValues?: string | null
}

interface RateLimitInfo {
  isRateLimitError: boolean
  retryAfterSeconds: number
  message: string
  currentModel: string
}

export function AnalysisPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: projectId } = use(params)
  const { checked: phaseAccessChecked } = usePhaseAccess(projectId, 'analysis')

  const [project, setProject] = useState<any>(null)
  const [files, setFiles] = useState<UploadedFile[]>([])

  // Separate iterations for general and department SWOT
  const [generalIterations, setGeneralIterations] = useState<GeneralSwotIteration[]>([])
  const [departmentIterations, setDepartmentIterations] = useState<DepartmentSwotIteration[]>([])
  const [selectedGeneralIndex, setSelectedGeneralIndex] = useState(0)
  const [selectedDepartmentIndex, setSelectedDepartmentIndex] = useState(0)

  const [selectedFiles, setSelectedFiles] = useState<File[]>([])
  const [isUploading, setIsUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState<{ current: number; total: number } | null>(null)
  const [isGeneratingGeneral, setIsGeneratingGeneral] = useState(false)
  const [isGeneratingDepartment, setIsGeneratingDepartment] = useState(false)
  const [regeneratingDepartmentId, setRegeneratingDepartmentId] = useState<string | null>(null)
  const [generationProgress, setGenerationProgress] = useState<{ message: string; progress: number } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [showRateLimitModal, setShowRateLimitModal] = useState(false)
  const [rateLimitInfo, setRateLimitInfo] = useState<RateLimitInfo | null>(null)
  const [fileToDelete, setFileToDelete] = useState<UploadedFile | null>(null)
  const [isDeletingFile, setIsDeletingFile] = useState(false)
  const [activeTab, setActiveTab] = useState<AnalysisTab>('general')
  const [isSaving, setIsSaving] = useState(false)

  // Micro and Macro Analysis iterations
  const [microIterations, setMicroIterations] = useState<any[]>([])
  const [macroIterations, setMacroIterations] = useState<any[]>([])
  const [selectedMicroIndex, setSelectedMicroIndex] = useState(0)
  const [selectedMacroIndex, setSelectedMacroIndex] = useState(0)
  const [departments, setDepartments] = useState<Department[]>([])
  const [selectedDepartment, setSelectedDepartment] = useState<string>('all')
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)
  const [showFilesDropdown, setShowFilesDropdown] = useState(false)
  const filesDropdownRef = useRef<HTMLDivElement>(null)
  const [showExportMenu, setShowExportMenu] = useState(false)
  const exportMenuRef = useRef<HTMLDivElement>(null)

  // Chat panel state
  const [showChatPanel, setShowChatPanel] = useState(false)
  const [unresolvedCommentCount, setUnresolvedCommentCount] = useState(0)

  // Guided session state (Copilot)
  const [guidedSessionSummary, setGuidedSessionSummary] = useState<GuidedSessionSummary[]>([
    { category: 'strengths', status: 'not_started', answeredCount: 0, totalQuestions: 4, sessionId: null },
    { category: 'weaknesses', status: 'not_started', answeredCount: 0, totalQuestions: 4, sessionId: null },
    { category: 'opportunities', status: 'not_started', answeredCount: 0, totalQuestions: 4, sessionId: null },
    { category: 'threats', status: 'not_started', answeredCount: 0, totalQuestions: 4, sessionId: null },
  ])
  const [activeGuidedCategory, setActiveGuidedCategory] = useState<'strengths' | 'weaknesses' | 'opportunities' | 'threats' | null>(null)
  const [showCelebration, setShowCelebration] = useState(false)
  const [foundationContext, setFoundationContext] = useState<FoundationContext | null>(null)

  // New view management state
  const [currentView, setCurrentView] = useState<'landing' | 'analysis'>('landing')
  const [showCopilotPanel, setShowCopilotPanel] = useState(false)
  const [copilotMode, setCopilotMode] = useState<'guided' | 'expert' | null>(null)
  const [copilotPhase, setCopilotPhase] = useState<string | null>(null)
  const [copilotSwotCategory, setCopilotSwotCategory] = useState<string | null>(null)
  const [copilotReviseCategory, setCopilotReviseCategory] = useState<'strengths' | 'weaknesses' | 'opportunities' | 'threats' | null>(null)
  const [copilotResetKey, setCopilotResetKey] = useState(0)

  // Refinement panel state
  const [refineCategory, setRefineCategory] = useState<SwotCategory | null>(null)
  const [refineItemIndex, setRefineItemIndex] = useState<number | null>(null)
  const [showRefinePanel, setShowRefinePanel] = useState(false)

  // SWOT view filter for presentations
  type SwotFilter = 'all' | 'S' | 'W' | 'O' | 'T' | 'SW' | 'OT'
  const [swotFilter, setSwotFilter] = useState<SwotFilter>('all')

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (filesDropdownRef.current && !filesDropdownRef.current.contains(event.target as Node)) {
        setShowFilesDropdown(false)
      }
    }
    if (showFilesDropdown) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [showFilesDropdown])

  // Close export menu when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (exportMenuRef.current && !exportMenuRef.current.contains(event.target as Node)) {
        setShowExportMenu(false)
      }
    }
    if (showExportMenu) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [showExportMenu])

  useEffect(() => {
    fetchProjectData()
    fetchFiles()
    fetchSwot()
    fetchDepartments()
    fetchCommentCount()
    fetchAnalysisData()
    fetchGuidedSessions()
    fetchFoundationContext()
    fetchPreferredMode()
  }, [projectId])

  // Fetch preferred mode from project settings (project-level)
  const fetchPreferredMode = async () => {
    try {
      const response = await fetch(`/api/project-settings/${projectId}`)
      const data = await response.json()
      if (data.success && data.data?.settings?.preferredMode) {
        const mode = data.data.settings.preferredMode as 'guided' | 'expert'
        // If no copilot mode is set yet and we're on the landing view, auto-select
        if (!copilotMode && currentView === 'landing') {
          setCopilotMode(mode)
          setShowCopilotPanel(true)
          setCurrentView('analysis')
          setActiveTab('general')
        }
      }
    } catch (err) {
      console.error('Failed to fetch preferred mode:', err)
    }
  }

  // Auto-switch to analysis view when SWOT data or guided sessions exist
  useEffect(() => {
    if (generalIterations.length > 0) {
      setCurrentView('analysis')
    }
  }, [generalIterations])

  // Also switch to analysis view when guided sessions have started (even before SWOT generation)
  useEffect(() => {
    const hasAnswered = guidedSessionSummary.some(s => s.answeredCount > 0)
    if (hasAnswered) {
      setCurrentView('analysis')
    }
  }, [guidedSessionSummary])

  // Auto-select the most relevant tab based on existing data (on initial load)
  useEffect(() => {
    // Only auto-select once when data first loads (don't override user tab selection)
    if (generalIterations.length === 0) return
    const hasDepartment = departmentIterations.length > 0
    const hasMicro = microIterations.length > 0
    const hasMacro = macroIterations.length > 0
    // If copilot is active, let copilot control the tab
    if (showCopilotPanel) return
    // Stay on general if nothing else is done
    if (!hasDepartment && !hasMicro && !hasMacro) return
    // If all done, stay on general (the foundation)
    if (hasDepartment && hasMicro && hasMacro) return
    // Otherwise, select the first incomplete tab to guide the user
    if (!hasMicro) { setActiveTab('micro'); return }
    if (!hasMacro) { setActiveTab('macro'); return }
    if (!hasDepartment) { setActiveTab('department'); return }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [generalIterations.length, departmentIterations.length, microIterations.length, macroIterations.length])

  // Auto-collapse sidebar when copilot panel opens, restore when closes
  useEffect(() => {
    if (showCopilotPanel) {
      window.dispatchEvent(new CustomEvent('sidebar:collapse'))
    } else {
      window.dispatchEvent(new CustomEvent('sidebar:restore'))
    }
  }, [showCopilotPanel])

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

  // Handle mode selection from landing page
  const handleSelectMode = (mode: 'guided' | 'expert') => {
    setCopilotMode(mode)
    setShowCopilotPanel(true)
    setCurrentView('analysis')
    setActiveTab('general')
    savePreferredMode(mode)
  }

  // Handle copilot phase changes to sync active tab
  const handleCopilotPhaseChange = (phase: string, category?: string) => {
    setCopilotPhase(phase)
    setCopilotSwotCategory(category || null)
    // Refresh session summary so SWOT status cards update in real-time
    fetchGuidedSessions()
    // Refresh analysis data so tabs show newly generated micro/macro/dept results
    fetchAnalysisData()
    // Auto-select the relevant tab based on copilot phase
    if (phase === 'swot' || phase === 'documents' || phase === 'generate') {
      setActiveTab('general')
    } else if (phase === 'micro' || phase === 'micro-macro-prompt') {
      setActiveTab('micro')
    } else if (phase === 'macro') {
      setActiveTab('macro')
    } else if (phase === 'functional' || phase === 'functional-prompt' || phase === 'functional-no-departments') {
      setActiveTab('department')
    }
  }

  // Handle "Revise" button — open copilot showing summary for this SWOT category
  const handleReviseCategory = (category: SwotCategory) => {
    setCopilotReviseCategory(category)
    setCopilotMode('guided')
    setShowCopilotPanel(true)
    setCurrentView('analysis')
    setActiveTab('general')
  }

  // Handle "AI Refine" button on a SWOT item
  const handleAiRefineItem = (category: SwotCategory, index: number) => {
    setRefineCategory(category)
    setRefineItemIndex(index)
    setShowRefinePanel(true)
  }

  // Handle section-level "AI Refine" — refines the first item as an entry point
  const handleAiRefineSection = (category: SwotCategory) => {
    if (selectedGeneralSwot && selectedGeneralSwot[category]?.length > 0) {
      setRefineCategory(category)
      setRefineItemIndex(0)
      setShowRefinePanel(true)
    }
  }

  // Apply refinement from the SwotRefinementPanel
  const handleApplyRefinement = (newTitle: string, newDescription: string) => {
    if (refineCategory !== null && refineItemIndex !== null) {
      updateGeneralSwotItem(refineCategory, refineItemIndex, { title: newTitle, description: newDescription })
    }
  }

  // Handle generation complete
  const handleGenerateComplete = () => {
    fetchSwot()
    fetchAnalysisData()
    setShowCopilotPanel(false)
    setCopilotPhase(null)
    setCopilotSwotCategory(null)
    setCurrentView('analysis')
  }

  // Handle SWOT merge from Micro/Macro/Department tabs
  const handleSwotMerge = async (mode: 'new_version' | 'update_current') => {
    // Regenerate the SWOT using the enriched prompts (which now include Micro/Macro/Dept)
    // The generate-stream API already fetches all enrichment context automatically
    if (mode === 'new_version') {
      await generateGeneralSwot({ skipCache: true })
    } else {
      // Update current = also regenerate but the API always creates a new version
      // The UI will reflect the latest version
      await generateGeneralSwot({ skipCache: true })
    }
  }

  // Fetch guided sessions summary
  const fetchGuidedSessions = async () => {
    try {
      const response = await fetch(`/api/analysis/guided-session?projectId=${projectId}`)
      const data = await response.json()
      if (data.success && data.data.summary) {
        setGuidedSessionSummary(data.data.summary)
      }
    } catch (err) {
      console.error('Failed to fetch guided sessions:', err)
    }
  }

  // Fetch Foundation context for AI personalization
  const fetchFoundationContext = async () => {
    try {
      const response = await fetch(`/api/foundation/${projectId}`)
      const data = await response.json()
      if (data.success && data.data.latestIteration) {
        const f = data.data.latestIteration
        setFoundationContext({
          whoWeAre: f.whoWeAre,
          purpose: f.purpose,
          winningAspiration: f.winningAspiration,
          northStar: f.northStar,
          coreValues: f.coreValues,
        })
      }
    } catch (err) {
      console.error('Failed to fetch foundation context:', err)
    }
  }

  // Fetch unresolved comment count
  const fetchCommentCount = async () => {
    try {
      const params = new URLSearchParams({ projectId, phase: 'analysis' })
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

  const fetchProjectData = async () => {
    try {
      const response = await fetch(`/api/projects/${projectId}`)
      const data = await response.json()
      if (data.success) {
        setProject(data.data)
      }
    } catch (err) {
      console.error('Failed to fetch project:', err)
    }
  }

  const fetchFiles = async () => {
    try {
      const response = await fetch(`/api/files/project/${projectId}`)
      const data = await response.json()
      if (data.success) {
        setFiles(data.data)
      }
    } catch (err) {
      setError('Failed to load files')
    }
  }

  const fetchSwot = async () => {
    try {
      const response = await fetch(`/api/swot/${projectId}`)
      const data = await response.json()
      if (data.success) {
        setGeneralIterations(data.data.generalIterations || [])
        setDepartmentIterations(data.data.departmentIterations || [])
      }
    } catch (err) {
      setError('Failed to load SWOT analysis')
    }
  }

  const fetchDepartments = async () => {
    try {
      const response = await fetch(`/api/project-settings/${projectId}`)
      const data = await response.json()
      if (data.success && data.data.settings?.departments) {
        setDepartments(data.data.settings.departments || [])
      }
    } catch (err) {
      console.error('Failed to fetch departments:', err)
    }
  }

  const fetchAnalysisData = async () => {
    try {
      const response = await fetch(`/api/analysis/${projectId}`)
      const data = await response.json()
      if (data.success) {
        if (data.data.microIterations) {
          setMicroIterations(data.data.microIterations)
          setSelectedMicroIndex(data.data.microIterations.length - 1)
        }
        if (data.data.macroIterations) {
          setMacroIterations(data.data.macroIterations)
          setSelectedMacroIndex(data.data.macroIterations.length - 1)
        }
      }
    } catch (err) {
      console.error('Failed to fetch analysis data:', err)
    }
  }

  // Get selected iterations
  const selectedGeneralSwot = generalIterations[selectedGeneralIndex] || generalIterations[0]
  const selectedDepartmentSwot = departmentIterations[selectedDepartmentIndex] || departmentIterations[0]

  // Update a general SWOT item
  const updateGeneralSwotItem = (category: SwotCategory, index: number, updates: Partial<SwotItem>) => {
    setGeneralIterations(prev => {
      const updated = [...prev]
      const iteration = { ...updated[selectedGeneralIndex] }
      const items = [...(iteration[category] as SwotItem[])]
      items[index] = { ...items[index], ...updates }
      iteration[category] = items
      updated[selectedGeneralIndex] = iteration
      return updated
    })
    setHasUnsavedChanges(true)
  }

  // Add a custom general SWOT item
  const addGeneralSwotItem = (category: SwotCategory) => {
    const newItem: SwotItem = { title: '', description: '', isCustom: true }
    setGeneralIterations(prev => {
      const updated = [...prev]
      const iteration = { ...updated[selectedGeneralIndex] }
      const items = [...(iteration[category] as SwotItem[])]
      items.push(newItem)
      iteration[category] = items
      updated[selectedGeneralIndex] = iteration
      return updated
    })
    setHasUnsavedChanges(true)
  }

  // Remove a general SWOT item
  const removeGeneralSwotItem = (category: SwotCategory, index: number) => {
    setGeneralIterations(prev => {
      const updated = [...prev]
      const iteration = { ...updated[selectedGeneralIndex] }
      const items = [...(iteration[category] as SwotItem[])]
      items.splice(index, 1)
      iteration[category] = items
      updated[selectedGeneralIndex] = iteration
      return updated
    })
    setHasUnsavedChanges(true)
  }

  const reorderGeneralSwotItems = (category: SwotCategory, oldIndex: number, newIndex: number) => {
    setGeneralIterations(prev => {
      const updated = [...prev]
      const iteration = { ...updated[selectedGeneralIndex] }
      const items = [...(iteration[category] as SwotItem[])]
      iteration[category] = arrayMove(items, oldIndex, newIndex)
      updated[selectedGeneralIndex] = iteration
      return updated
    })
    setHasUnsavedChanges(true)
  }

  // Save general SWOT changes
  const saveGeneralSwotChanges = async () => {
    if (!selectedGeneralSwot) return

    try {
      setIsSaving(true)
      setError(null)

      const response = await fetch(`/api/swot/${projectId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          iterationId: selectedGeneralSwot.id,
          type: 'general',
          strengths: selectedGeneralSwot.strengths,
          weaknesses: selectedGeneralSwot.weaknesses,
          opportunities: selectedGeneralSwot.opportunities,
          threats: selectedGeneralSwot.threats,
        }),
      })

      const data = await response.json()

      if (data.success) {
        setSuccess('General SWOT analysis saved successfully')
        setHasUnsavedChanges(false)
        setTimeout(() => setSuccess(null), 3000)
      } else {
        setError(data.error || 'Failed to save SWOT analysis')
      }
    } catch (err) {
      setError('Failed to save SWOT analysis')
    } finally {
      setIsSaving(false)
    }
  }

  // Update department SWOT item
  const updateDepartmentSwotItem = (departmentId: string, category: 'strengths' | 'weaknesses', index: number, updates: Partial<SwotItem>) => {
    setDepartmentIterations(prev => {
      const updated = [...prev]
      const iteration = { ...updated[selectedDepartmentIndex] }
      const deptSwot = { ...(iteration.departmentSwot || {}) }
      const deptData = { ...(deptSwot[departmentId] || { strengths: [], weaknesses: [] }) }
      const items = [...deptData[category]]
      items[index] = { ...items[index], ...updates }
      deptData[category] = items
      deptSwot[departmentId] = deptData
      iteration.departmentSwot = deptSwot
      updated[selectedDepartmentIndex] = iteration
      return updated
    })
    setHasUnsavedChanges(true)
  }

  // Add custom department SWOT item
  const addDepartmentSwotItem = (departmentId: string, category: 'strengths' | 'weaknesses') => {
    const newItem: SwotItem = { title: '', description: '', isCustom: true }
    setDepartmentIterations(prev => {
      const updated = [...prev]
      const iteration = { ...updated[selectedDepartmentIndex] }
      const deptSwot = { ...(iteration.departmentSwot || {}) }
      const deptData = { ...(deptSwot[departmentId] || { strengths: [], weaknesses: [] }) }
      deptData[category] = [...deptData[category], newItem]
      deptSwot[departmentId] = deptData
      iteration.departmentSwot = deptSwot
      updated[selectedDepartmentIndex] = iteration
      return updated
    })
    setHasUnsavedChanges(true)
  }

  // Remove department SWOT item
  const removeDepartmentSwotItem = (departmentId: string, category: 'strengths' | 'weaknesses', index: number) => {
    setDepartmentIterations(prev => {
      const updated = [...prev]
      const iteration = { ...updated[selectedDepartmentIndex] }
      const deptSwot = { ...(iteration.departmentSwot || {}) }
      const deptData = { ...(deptSwot[departmentId] || { strengths: [], weaknesses: [] }) }
      deptData[category] = deptData[category].filter((_, i) => i !== index)
      deptSwot[departmentId] = deptData
      iteration.departmentSwot = deptSwot
      updated[selectedDepartmentIndex] = iteration
      return updated
    })
    setHasUnsavedChanges(true)
  }

  // Save department SWOT changes
  const saveDepartmentSwotChanges = async () => {
    if (!selectedDepartmentSwot) return

    try {
      setIsSaving(true)
      setError(null)

      const response = await fetch(`/api/swot/${projectId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          iterationId: selectedDepartmentSwot.id,
          type: 'department',
          departmentSwot: selectedDepartmentSwot.departmentSwot,
        }),
      })

      const data = await response.json()

      if (data.success) {
        setSuccess('Department SWOT analysis saved successfully')
        setHasUnsavedChanges(false)
        setTimeout(() => setSuccess(null), 3000)
      } else {
        setError(data.error || 'Failed to save SWOT analysis')
      }
    } catch (err) {
      setError('Failed to save SWOT analysis')
    } finally {
      setIsSaving(false)
    }
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setSelectedFiles(Array.from(e.target.files))
    }
  }

  const uploadFiles = async () => {
    if (selectedFiles.length === 0) return

    try {
      setIsUploading(true)
      setUploadProgress({ current: 0, total: selectedFiles.length })

      let successCount = 0
      let failCount = 0
      let lastError = ''

      for (let i = 0; i < selectedFiles.length; i++) {
        const file = selectedFiles[i]
        setUploadProgress({ current: i + 1, total: selectedFiles.length })

        const formData = new FormData()
        formData.append('file', file)
        formData.append('projectId', projectId)

        try {
          const response = await fetch('/api/files/upload', {
            method: 'POST',
            body: formData,
          })
          const data = await response.json()
          if (data.success) {
            successCount++
          } else {
            failCount++
            lastError = data.error || 'Unknown error'
          }
        } catch (err) {
          failCount++
          lastError = err instanceof Error ? err.message : 'Network error'
        }
      }

      if (successCount > 0) {
        const message = failCount > 0
          ? `Uploaded ${successCount} file(s), ${failCount} failed`
          : `Uploaded ${successCount} file(s) successfully`
        setSuccess(message)
        fetchFiles()
        setTimeout(() => setSuccess(null), 3000)
      }

      if (failCount > 0 && successCount === 0) {
        setError(`Failed to upload files: ${lastError}`)
      }

      setSelectedFiles([])
    } catch (err) {
      setError('Failed to upload files')
    } finally {
      setIsUploading(false)
      setUploadProgress(null)
    }
  }

  const deleteFile = async () => {
    if (!fileToDelete) return

    try {
      setIsDeletingFile(true)
      const response = await fetch(`/api/files/${fileToDelete.id}`, {
        method: 'DELETE',
      })
      const data = await response.json()
      if (data.success) {
        setSuccess('File deleted successfully')
        setFileToDelete(null)
        fetchFiles()
        setTimeout(() => setSuccess(null), 3000)
      } else {
        setError(data.error || 'Failed to delete file')
      }
    } catch (err) {
      setError('Failed to delete file')
    } finally {
      setIsDeletingFile(false)
    }
  }

  // Generate General SWOT with streaming progress
  const generateGeneralSwot = useCallback(async (options?: { skipCache?: boolean }) => {
    try {
      setIsGeneratingGeneral(true)
      setError(null)
      setShowRateLimitModal(false)
      setGenerationProgress({ message: 'Initializing...', progress: 0 })

      const response = await fetch('/api/swot/generate-stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId, skipCache: options?.skipCache }),
      })

      if (!response.body) {
        throw new Error('No response body')
      }

      const reader = response.body.getReader()
      const decoder = new TextDecoder()

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        const chunk = decoder.decode(value)
        const lines = chunk.split('\n').filter(line => line.startsWith('data: '))

        for (const line of lines) {
          try {
            const data = JSON.parse(line.slice(6))

            if (data.type === 'progress') {
              setGenerationProgress({ message: data.message, progress: data.progress || 0 })
            } else if (data.type === 'success') {
              setSuccess('General SWOT analysis generated successfully')
              fetchSwot()
              setTimeout(() => setSuccess(null), 3000)
            } else if (data.type === 'error') {
              if (data.rateLimitInfo) {
                setRateLimitInfo(data.rateLimitInfo)
                setShowRateLimitModal(true)
              } else {
                setError(data.error || 'Failed to generate General SWOT')
              }
            }
          } catch (parseErr) {
            // Skip malformed JSON
          }
        }
      }
    } catch (err) {
      setError('Failed to generate General SWOT')
    } finally {
      setIsGeneratingGeneral(false)
      setGenerationProgress(null)
    }
  }, [projectId])

  // Generate Department SWOT with streaming progress
  const generateDepartmentSwot = useCallback(async (options?: { skipCache?: boolean }) => {
    try {
      setIsGeneratingDepartment(true)
      setError(null)
      setShowRateLimitModal(false)
      setGenerationProgress({ message: 'Initializing...', progress: 0 })

      const response = await fetch('/api/swot/department/generate-stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId, skipCache: options?.skipCache }),
      })

      if (!response.body) {
        throw new Error('No response body')
      }

      const reader = response.body.getReader()
      const decoder = new TextDecoder()

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        const chunk = decoder.decode(value)
        const lines = chunk.split('\n').filter(line => line.startsWith('data: '))

        for (const line of lines) {
          try {
            const data = JSON.parse(line.slice(6))

            if (data.type === 'progress') {
              setGenerationProgress({ message: data.message, progress: data.progress || 0 })
            } else if (data.type === 'success') {
              setSuccess('Department SWOT analysis generated successfully')
              fetchSwot()
              // Trigger SWOT merge if existing general SWOT exists
              if (generalIterations.length > 0) {
                handleSwotMerge('update_current')
              }
              setTimeout(() => setSuccess(null), 3000)
            } else if (data.type === 'error') {
              if (data.rateLimitInfo) {
                setRateLimitInfo(data.rateLimitInfo)
                setShowRateLimitModal(true)
              } else {
                setError(data.error || 'Failed to generate Department SWOT')
              }
            }
          } catch (parseErr) {
            // Skip malformed JSON
          }
        }
      }
    } catch (err) {
      setError('Failed to generate Department SWOT')
    } finally {
      setIsGeneratingDepartment(false)
      setGenerationProgress(null)
    }
  }, [projectId])

  // Generate SWOT for a single department
  const generateSingleDepartmentSwot = useCallback(async (departmentId: string, departmentName: string) => {
    try {
      setRegeneratingDepartmentId(departmentId)
      setError(null)
      setShowRateLimitModal(false)
      setGenerationProgress({ message: `Regenerating ${departmentName}...`, progress: 0 })

      const response = await fetch('/api/swot/department/generate-stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId, departmentId, skipCache: true }),
      })

      if (!response.body) {
        throw new Error('No response body')
      }

      const reader = response.body.getReader()
      const decoder = new TextDecoder()

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        const chunk = decoder.decode(value)
        const lines = chunk.split('\n').filter(line => line.startsWith('data: '))

        for (const line of lines) {
          try {
            const data = JSON.parse(line.slice(6))

            if (data.type === 'progress') {
              setGenerationProgress({ message: data.message, progress: data.progress || 0 })
            } else if (data.type === 'success') {
              setSuccess(`${departmentName} SWOT regenerated successfully`)
              fetchSwot()
              setTimeout(() => setSuccess(null), 3000)
            } else if (data.type === 'error') {
              if (data.rateLimitInfo) {
                setRateLimitInfo(data.rateLimitInfo)
                setShowRateLimitModal(true)
              } else {
                setError(data.error || `Failed to regenerate ${departmentName} SWOT`)
              }
            }
          } catch (parseErr) {
            // Skip malformed JSON
          }
        }
      }
    } catch (err) {
      setError(`Failed to regenerate ${departmentName} SWOT`)
    } finally {
      setRegeneratingDepartmentId(null)
      setGenerationProgress(null)
    }
  }, [projectId])

  const formatFileSize = (bytes: string) => {
    const size = parseInt(bytes)
    if (size < 1024) return `${size} B`
    if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`
    return `${(size / (1024 * 1024)).toFixed(1)} MB`
  }

  const handleExportExcel = async () => {
    if (!selectedGeneralSwot) return
    try {
      // Create combined export object
      const exportData = {
        ...selectedGeneralSwot,
        departmentSwot: selectedDepartmentSwot?.departmentSwot || {},
      }
      await exportSwotToExcel(exportData, project?.name)
    } catch (err) {
      console.error('Excel export failed:', err)
      setError('Failed to export Excel file')
    }
  }

  const handleExportPowerPoint = async () => {
    if (!selectedGeneralSwot) return
    try {
      const exportData = {
        ...selectedGeneralSwot,
        departmentSwot: selectedDepartmentSwot?.departmentSwot || {},
      }
      await exportSwotToPowerPoint(exportData, project?.name)
    } catch (err) {
      console.error('PowerPoint export failed:', err)
      setError('Failed to export PowerPoint file')
    }
  }

  if (!project) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-16 h-16 bg-indigo-100 rounded-2xl flex items-center justify-center">
          <svg className="animate-spin h-8 w-8 text-indigo-600" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
        </div>
      </div>
    )
  }

  const isGenerating = isGeneratingGeneral || isGeneratingDepartment || !!regeneratingDepartmentId

  return (
    <ProjectLayout projectId={projectId} projectName={project.name}>
      <RateLimitModal
        isOpen={showRateLimitModal}
        rateLimitInfo={rateLimitInfo}
        onClose={() => setShowRateLimitModal(false)}
      />

      <ChatPanel
        isOpen={showChatPanel}
        onClose={() => {
          setShowChatPanel(false)
          fetchCommentCount()
        }}
        projectId={projectId}
        phase="analysis"
      />

      <DeleteConfirmationModal
        isOpen={!!fileToDelete}
        onClose={() => setFileToDelete(null)}
        onConfirm={deleteFile}
        itemName={fileToDelete?.fileName || ''}
        itemType="file"
        isDeleting={isDeletingFile}
      />

      {/* New Copilot Panel */}
      {copilotMode && (
        <AnalysisCopilotPanel
          key={copilotResetKey}
          isOpen={showCopilotPanel}
          onClose={() => {
            setShowCopilotPanel(false)
            setCopilotReviseCategory(null)
            setCopilotPhase(null)
            fetchGuidedSessions()
            fetchFiles()
            fetchAnalysisData()
          }}
          mode={copilotMode}
          projectId={projectId}
          onGenerateComplete={handleGenerateComplete}
          existingFiles={files.map(f => ({ id: f.id, fileName: f.fileName, fileSize: f.fileSize }))}
          onFilesChange={fetchFiles}
          departments={departments}
          onPhaseChange={handleCopilotPhaseChange}
          reviseCategory={copilotReviseCategory}
          initialPhase={copilotPhase as 'micro' | 'macro' | null}
          hasMicroData={microIterations.length > 0}
          hasMacroData={macroIterations.length > 0}
          hasFunctionalData={departmentIterations.length > 0}
        />
      )}

      {/* SWOT Item Refinement Panel */}
      {refineCategory !== null && refineItemIndex !== null && selectedGeneralSwot && (
        <SwotRefinementPanel
          isOpen={showRefinePanel}
          onClose={() => {
            setShowRefinePanel(false)
            setRefineCategory(null)
            setRefineItemIndex(null)
          }}
          category={refineCategory}
          itemTitle={selectedGeneralSwot[refineCategory]?.[refineItemIndex]?.title || ''}
          itemDescription={selectedGeneralSwot[refineCategory]?.[refineItemIndex]?.description || ''}
          onApplyRefinement={handleApplyRefinement}
          projectId={projectId}
        />
      )}

      {/* Legacy Guided Session Modal - keeping for backward compatibility */}
      {activeGuidedCategory && (
        <SwotGuidedSession
          projectId={projectId}
          category={activeGuidedCategory}
          isOpen={!!activeGuidedCategory}
          onClose={() => {
            setActiveGuidedCategory(null)
            fetchGuidedSessions()
          }}
          onComplete={() => {
            setActiveGuidedCategory(null)
            fetchGuidedSessions()
          }}
        />
      )}

      {/* Celebration Modal */}
      <AnalysisCelebration
        isOpen={showCelebration}
        onClose={() => setShowCelebration(false)}
        onContinueToStrategy={() => {
          setShowCelebration(false)
          window.location.href = `/projects/${projectId}/strategy`
        }}
        onEnhanceAnalysis={() => {
          setShowCelebration(false)
          setActiveTab('department')
        }}
        completionStats={{
          generalSwotItems: selectedGeneralSwot
            ? (selectedGeneralSwot.strengths?.length || 0) +
              (selectedGeneralSwot.weaknesses?.length || 0) +
              (selectedGeneralSwot.opportunities?.length || 0) +
              (selectedGeneralSwot.threats?.length || 0)
            : 0,
          departmentSwotComplete: departmentIterations.length > 0,
          microAnalysisComplete: microIterations.length > 0,
          macroAnalysisComplete: macroIterations.length > 0,
        }}
      />

      {/* Landing View - Show when no SWOT exists */}
      {currentView === 'landing' && (
        <AnalysisLandingView
          onSelectMode={handleSelectMode}
          hasExistingSwot={generalIterations.length > 0}
          onViewResults={() => setCurrentView('analysis')}
        />
      )}

      {/* Analysis View - Show when SWOT exists or viewing results */}
      {currentView === 'analysis' && (
      <div className={`flex flex-col transition-all duration-300 ${showCopilotPanel ? 'mr-[37%]' : ''}`}>
        {/* Sticky Header Section */}
        <div className="sticky top-0 z-20 bg-white shadow-sm">
          <div className="p-4 lg:px-8 lg:pt-6 lg:pb-4">
            <div className="max-w-7xl mx-auto">
              {/* Header */}
              <header className="flex justify-between items-start">
                <div>
                  <h1 className="text-4xl font-black text-slate-900 tracking-tight">Situational Analysis</h1>
                  <p className="text-slate-500 font-medium mt-3">Generate SWOT analysis from organizational data</p>
                </div>

                <div className="flex items-center gap-1">
                  {/* Mode Switch Icon */}
                  <button
                    onClick={() => {
                      const newMode = copilotMode === 'expert' ? 'guided' : 'expert'
                      setCopilotMode(newMode)
                      setShowCopilotPanel(true)
                      savePreferredMode(newMode)
                    }}
                    className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                    title={copilotMode === 'expert' ? 'Switch to Guided Mode' : 'Switch to Expert Mode'}
                  >
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                    </svg>
                  </button>
                  {/* Chat Icon */}
                  <ChatButton
                    onClick={() => setShowChatPanel(true)}
                    unresolvedCount={unresolvedCommentCount}
                  />
                  {/* Start Fresh Icon */}
                  <div className="relative group/fresh">
                    <button
                      onClick={() => {
                        // Clear sessionStorage for all copilot answer data
                        if (projectId) {
                          sessionStorage.removeItem(`analysis-micro-${projectId}`)
                          sessionStorage.removeItem(`analysis-macro-${projectId}`)
                          sessionStorage.removeItem(`analysis-func-${projectId}`)
                        }
                        // Bump reset key to force copilot panel remount (clears all internal state)
                        setCopilotResetKey(k => k + 1)
                        setCopilotMode(null)
                        setCopilotPhase(null)
                        setCopilotSwotCategory(null)
                        setShowCopilotPanel(false)
                        setCurrentView('landing')
                      }}
                      className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                    >
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                      </svg>
                    </button>
                    <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 text-xs font-medium text-white bg-slate-800 rounded-md whitespace-nowrap opacity-0 group-hover/fresh:opacity-100 transition-opacity pointer-events-none">
                      Start Fresh
                    </span>
                  </div>

                  {/* Export Dropdown (icon button like Foundation page) */}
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
                          onClick={() => { handleExportExcel(); setShowExportMenu(false) }}
                          disabled={!selectedGeneralSwot}
                          className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 rounded-t-xl transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          <svg className="w-4 h-4 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                          </svg>
                          Export to Excel
                        </button>
                        <button
                          onClick={() => { handleExportPowerPoint(); setShowExportMenu(false) }}
                          disabled={!selectedGeneralSwot}
                          className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 rounded-b-xl transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          <svg className="w-4 h-4 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                          </svg>
                          Export to PowerPoint
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </header>
            </div>
          </div>
          <div className="h-px bg-slate-200" />
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 p-8 lg:px-12 lg:pb-12">
          <div className="max-w-7xl mx-auto">
            {/* Alerts */}
            {error && <Alert type="error" message={error} onClose={() => setError(null)} />}
            {success && <Alert type="success" message={success} onClose={() => setSuccess(null)} />}

            {/* Persistent Analysis Progress Banner — always visible */}
            {(() => {
              const hasGeneral = generalIterations.length > 0
              const hasDepartment = departmentIterations.length > 0
              const hasMicro = microIterations.length > 0
              const hasMacro = macroIterations.length > 0
              const completedCount = [hasGeneral, hasDepartment, hasMicro, hasMacro].filter(Boolean).length
              const allComplete = completedCount === 4

              return (
                <div className={`mb-4 rounded-xl border p-4 ${allComplete ? 'bg-gradient-to-r from-emerald-50 via-green-50 to-emerald-50 border-emerald-200' : 'bg-gradient-to-r from-indigo-50 via-purple-50 to-indigo-50 border-indigo-200'}`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-lg shadow-sm flex items-center justify-center ${allComplete ? 'bg-emerald-100' : 'bg-white'}`}>
                        {allComplete ? (
                          <svg className="w-5 h-5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                        ) : showCopilotPanel ? (
                          <div className="w-3 h-3 bg-indigo-500 rounded-full animate-pulse" />
                        ) : (
                          <svg className="w-5 h-5 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                          </svg>
                        )}
                      </div>
                      <div>
                        <p className={`text-sm font-bold ${allComplete ? 'text-emerald-800' : 'text-slate-800'}`}>
                          {allComplete ? 'All Analysis Complete' : showCopilotPanel && copilotPhase
                            ? copilotPhase === 'swot' && copilotSwotCategory
                              ? `SWOT — ${copilotSwotCategory.charAt(0).toUpperCase() + copilotSwotCategory.slice(1)}`
                              : copilotPhase === 'micro' ? 'Micro Analysis — Porter\'s 5 Forces'
                              : copilotPhase === 'macro' ? 'Macro Analysis — DESTEP'
                              : copilotPhase === 'functional' ? 'Functional Analysis — Departments'
                              : copilotPhase === 'documents' ? 'Documents Upload'
                              : copilotPhase === 'generate' ? 'Generate SWOT Analysis'
                              : `Analysis Progress — ${completedCount} of 4 complete`
                            : `Analysis Progress — ${completedCount} of 4 complete`}
                        </p>
                        <div className="flex items-center gap-3 mt-1">
                          <span className={`inline-flex items-center gap-1 text-xs font-medium ${hasGeneral ? 'text-emerald-600' : 'text-slate-400'}`}>
                            {hasGeneral ? '✓' : '○'} General SWOT
                          </span>
                          <span className={`inline-flex items-center gap-1 text-xs font-medium ${hasDepartment ? 'text-emerald-600' : 'text-slate-400'}`}>
                            {hasDepartment ? '✓' : '○'} Department
                          </span>
                          <span className={`inline-flex items-center gap-1 text-xs font-medium ${hasMicro ? 'text-emerald-600' : 'text-slate-400'}`}>
                            {hasMicro ? '✓' : '○'} Micro
                          </span>
                          <span className={`inline-flex items-center gap-1 text-xs font-medium ${hasMacro ? 'text-emerald-600' : 'text-slate-400'}`}>
                            {hasMacro ? '✓' : '○'} Macro
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {showCopilotPanel ? (
                        <span className="text-xs font-medium text-indigo-600 bg-indigo-100 px-3 py-1 rounded-full">Copilot Active</span>
                      ) : !allComplete ? (
                        <button
                          onClick={() => {
                            setCopilotMode('guided')
                            setShowCopilotPanel(true)
                          }}
                          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-lg transition-colors flex items-center gap-2 shadow-md shadow-indigo-200"
                        >
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                          {!hasGeneral ? 'Start Analysis with Copilot'
                            : !hasMicro ? 'Continue with Micro Analysis'
                            : !hasMacro ? 'Continue with Macro Analysis'
                            : !hasDepartment ? 'Continue with Department Analysis'
                            : 'Continue with Copilot'}
                        </button>
                      ) : (
                        <button
                          onClick={() => {
                            setCopilotMode('guided')
                            setShowCopilotPanel(true)
                          }}
                          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-lg transition-colors flex items-center gap-2"
                        >
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                          </svg>
                          Refine with Copilot
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )
            })()}

            {/* Content */}
            <div className="space-y-8">
              {/* Generation Loading Indicator - Sticky at top */}
              {isGenerating && (
                <div className="sticky top-0 z-30 mb-6 bg-white rounded-2xl border border-indigo-200 shadow-lg p-6">
                  <div className="flex items-center gap-6">
                    <div className="w-16 h-16 bg-gradient-to-br from-indigo-100 to-indigo-200 rounded-2xl flex items-center justify-center shadow-md flex-shrink-0">
                      <svg className="animate-spin h-8 w-8 text-indigo-600" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-base font-bold text-slate-900 mb-1">
                        {isGeneratingGeneral ? 'Generating SWOT Analysis' : 'Generating Department Analysis'}
                      </h4>
                      <p className="text-sm text-indigo-600 font-medium mb-2">
                        {generationProgress?.message || 'Initializing...'}
                      </p>
                      {generationProgress && (
                        <div className="flex items-center gap-3">
                          <div className="flex-1 bg-slate-200 rounded-full h-2 overflow-hidden">
                            <div
                              className="bg-gradient-to-r from-indigo-500 to-indigo-600 h-2 rounded-full transition-all duration-500 ease-out"
                              style={{ width: `${generationProgress.progress}%` }}
                            />
                          </div>
                          <span className="text-xs text-slate-500 font-medium w-12">
                            {generationProgress.progress}%
                          </span>
                        </div>
                      )}
                      <p className="text-xs text-slate-400 mt-2">
                        This may take a minute depending on document size
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* SWOT Analysis Card - Always visible */}
                <div>

                  <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
                    {/* Header */}
                    <div className="mb-4">
                      <h3 className="text-lg font-bold text-slate-900">SWOT Analysis</h3>
                    </div>

                    {/* Tabs: General SWOT / Department Analysis / Micro / Macro */}
                    <div className="flex gap-8 mb-6 border-b border-slate-200">
                      <button
                        onClick={() => setActiveTab('general')}
                        className={`pb-3 text-sm font-medium transition-colors border-b-2 -mb-px ${
                          activeTab === 'general'
                            ? 'text-slate-900 border-indigo-600'
                            : 'text-slate-500 border-transparent hover:text-slate-700'
                        }`}
                      >
                        General SWOT
                      </button>
                      <button
                        onClick={() => setActiveTab('department')}
                        className={`pb-3 text-sm font-medium transition-colors border-b-2 -mb-px ${
                          activeTab === 'department'
                            ? 'text-slate-900 border-indigo-600'
                            : 'text-slate-500 border-transparent hover:text-slate-700'
                        }`}
                      >
                        Department
                      </button>
                      <button
                        onClick={() => setActiveTab('micro')}
                        className={`pb-3 text-sm font-medium transition-colors border-b-2 -mb-px ${
                          activeTab === 'micro'
                            ? 'text-slate-900 border-indigo-600'
                            : 'text-slate-500 border-transparent hover:text-slate-700'
                        }`}
                      >
                        Micro (Porter)
                      </button>
                      <button
                        onClick={() => setActiveTab('macro')}
                        className={`pb-3 text-sm font-medium transition-colors border-b-2 -mb-px ${
                          activeTab === 'macro'
                            ? 'text-slate-900 border-indigo-600'
                            : 'text-slate-500 border-transparent hover:text-slate-700'
                        }`}
                      >
                        Macro (DESTEP)
                      </button>
                    </div>

                    {/* General SWOT Tab */}
                    {activeTab === 'general' && (
                      <div>
                        {(selectedGeneralSwot || files.length > 0) ? (<>
                        {/* Version Selector + Generate Buttons */}
                        <div className="flex items-center justify-between mb-4">
                          <div className="flex items-center gap-3">
                            <SwotVersionHistory
                              versions={generalIterations.map(iter => ({
                                id: iter.id,
                                version: iter.version,
                                createdAt: iter.createdAt,
                                itemCounts: {
                                  strengths: iter.strengths?.length || 0,
                                  weaknesses: iter.weaknesses?.length || 0,
                                  opportunities: iter.opportunities?.length || 0,
                                  threats: iter.threats?.length || 0,
                                },
                              }))}
                              selectedIndex={selectedGeneralIndex}
                              onSelect={setSelectedGeneralIndex}
                              type="general"
                              isCompact={generalIterations.length <= 3}
                            />
                          </div>

                          <div className="flex gap-2">
                            {hasUnsavedChanges && activeTab === 'general' && (
                              <button
                                onClick={saveGeneralSwotChanges}
                                disabled={isSaving}
                                className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-xl hover:bg-indigo-700 transition-colors disabled:opacity-50"
                              >
                                {isSaving ? (
                                  <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                  </svg>
                                ) : (
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                  </svg>
                                )}
                                Save Changes
                              </button>
                            )}
                            <button
                              onClick={() => generateGeneralSwot()}
                              disabled={isGeneratingGeneral || files.length === 0}
                              className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-xl hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                              </svg>
                              {generalIterations.length > 0 ? 'Regenerate' : 'Generate'} General SWOT
                            </button>
                          </div>
                        </div>

                        {/* SWOT Quadrants */}
                        {selectedGeneralSwot ? (<>
                          {/* SWOT Filter Pills */}
                          <div className="flex items-center gap-2 mb-4">
                            <span className="text-xs text-slate-500 mr-1">View:</span>
                            {([
                              { key: 'all' as SwotFilter, label: 'All' },
                              { key: 'S' as SwotFilter, label: 'Strengths' },
                              { key: 'W' as SwotFilter, label: 'Weaknesses' },
                              { key: 'O' as SwotFilter, label: 'Opportunities' },
                              { key: 'T' as SwotFilter, label: 'Threats' },
                              { key: 'SW' as SwotFilter, label: 'S + W' },
                              { key: 'OT' as SwotFilter, label: 'O + T' },
                            ]).map(({ key, label }) => (
                              <button
                                key={key}
                                onClick={() => setSwotFilter(key)}
                                className={`px-2.5 py-1 text-xs font-medium rounded-full transition-colors ${
                                  swotFilter === key
                                    ? 'bg-indigo-100 text-indigo-700 border border-indigo-200'
                                    : 'bg-slate-50 text-slate-500 border border-slate-200 hover:bg-slate-100 hover:text-slate-700'
                                }`}
                              >
                                {label}
                              </button>
                            ))}
                          </div>

                          <div className={`grid gap-4 ${
                            swotFilter === 'all' || swotFilter === 'SW' || swotFilter === 'OT'
                              ? 'grid-cols-1 md:grid-cols-2'
                              : 'grid-cols-1'
                          }`}>
                            {(swotFilter === 'all' || swotFilter === 'S' || swotFilter === 'SW') && (
                            <SwotQuadrant
                              title="Strengths"
                              category="strengths"
                              items={selectedGeneralSwot.strengths}
                              colorScheme="emerald"
                              icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>}
                              onUpdateItem={(index, updates) => updateGeneralSwotItem('strengths', index, updates)}
                              onAddItem={() => addGeneralSwotItem('strengths')}
                              onRemoveItem={(index) => removeGeneralSwotItem('strengths', index)}
                              onRevise={() => handleReviseCategory('strengths')}
                              onAiRefine={(index) => handleAiRefineItem('strengths', index)}
                              onAiRefineSection={() => handleAiRefineSection('strengths')}
                              onReorderItems={(oldIndex, newIndex) => reorderGeneralSwotItems('strengths', oldIndex, newIndex)}
                            />
                            )}
                            {(swotFilter === 'all' || swotFilter === 'W' || swotFilter === 'SW') && (
                            <SwotQuadrant
                              title="Weaknesses"
                              category="weaknesses"
                              items={selectedGeneralSwot.weaknesses}
                              colorScheme="amber"
                              icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>}
                              onUpdateItem={(index, updates) => updateGeneralSwotItem('weaknesses', index, updates)}
                              onAddItem={() => addGeneralSwotItem('weaknesses')}
                              onRemoveItem={(index) => removeGeneralSwotItem('weaknesses', index)}
                              onRevise={() => handleReviseCategory('weaknesses')}
                              onAiRefine={(index) => handleAiRefineItem('weaknesses', index)}
                              onAiRefineSection={() => handleAiRefineSection('weaknesses')}
                              onReorderItems={(oldIndex, newIndex) => reorderGeneralSwotItems('weaknesses', oldIndex, newIndex)}
                            />
                            )}
                            {(swotFilter === 'all' || swotFilter === 'O' || swotFilter === 'OT') && (
                            <SwotQuadrant
                              title="Opportunities"
                              category="opportunities"
                              items={selectedGeneralSwot.opportunities}
                              colorScheme="indigo"
                              icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>}
                              onUpdateItem={(index, updates) => updateGeneralSwotItem('opportunities', index, updates)}
                              onAddItem={() => addGeneralSwotItem('opportunities')}
                              onRemoveItem={(index) => removeGeneralSwotItem('opportunities', index)}
                              onRevise={() => handleReviseCategory('opportunities')}
                              onAiRefine={(index) => handleAiRefineItem('opportunities', index)}
                              onAiRefineSection={() => handleAiRefineSection('opportunities')}
                              onReorderItems={(oldIndex, newIndex) => reorderGeneralSwotItems('opportunities', oldIndex, newIndex)}
                            />
                            )}
                            {(swotFilter === 'all' || swotFilter === 'T' || swotFilter === 'OT') && (
                            <SwotQuadrant
                              title="Threats"
                              category="threats"
                              items={selectedGeneralSwot.threats}
                              colorScheme="rose"
                              icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>}
                              onUpdateItem={(index, updates) => updateGeneralSwotItem('threats', index, updates)}
                              onAddItem={() => addGeneralSwotItem('threats')}
                              onRemoveItem={(index) => removeGeneralSwotItem('threats', index)}
                              onRevise={() => handleReviseCategory('threats')}
                              onAiRefine={(index) => handleAiRefineItem('threats', index)}
                              onAiRefineSection={() => handleAiRefineSection('threats')}
                              onReorderItems={(oldIndex, newIndex) => reorderGeneralSwotItems('threats', oldIndex, newIndex)}
                            />
                            )}
                          </div>
                        </>

                        ) : (
                          <div className="text-center py-12 bg-slate-50 rounded-xl border-2 border-dashed border-slate-300">
                            <div className="w-16 h-16 bg-indigo-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                              <svg className="w-8 h-8 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                              </svg>
                            </div>
                            <h3 className="text-lg font-semibold text-slate-900 mb-2">No General SWOT Analysis Yet</h3>
                            <p className="text-slate-500 mb-4">
                              {files.length > 0
                                ? `You have ${files.length} document${files.length > 1 ? 's' : ''} ready. Generate your SWOT analysis.`
                                : 'Upload documents first to generate a SWOT analysis.'}
                            </p>
                            {files.length > 0 && (
                              <button
                                onClick={() => generateGeneralSwot()}
                                disabled={isGeneratingGeneral}
                                className="inline-flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white font-medium rounded-xl hover:bg-indigo-700 transition-colors disabled:opacity-50"
                              >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                                </svg>
                                Generate General SWOT
                              </button>
                            )}
                          </div>
                        )}
                        </>) : showCopilotPanel ? (
                          <div className="bg-slate-50/50 rounded-xl border-2 border-dashed border-slate-200 p-8">
                            <div className="flex flex-col items-center justify-center text-center mb-6">
                              <div className="w-16 h-16 bg-indigo-50 rounded-2xl flex items-center justify-center mb-4">
                                <svg className="w-8 h-8 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                                </svg>
                              </div>
                              <h3 className="text-lg font-bold text-slate-700 mb-2">Your SWOT analysis will appear here</h3>
                              <p className="text-sm text-slate-500 max-w-md">
                                Complete the session in the Copilot panel to generate your Situational Analysis. Your results will be displayed in this area once generated.
                              </p>
                            </div>

                            {/* SWOT Status Cards */}
                            <div className="grid grid-cols-2 gap-3 max-w-lg mx-auto">
                              {([
                                { key: 'strengths', label: 'Strengths', shortLabel: 'S', color: 'emerald' },
                                { key: 'weaknesses', label: 'Weaknesses', shortLabel: 'W', color: 'amber' },
                                { key: 'opportunities', label: 'Opportunities', shortLabel: 'O', color: 'indigo' },
                                { key: 'threats', label: 'Threats', shortLabel: 'T', color: 'rose' },
                              ] as const).map((cat) => {
                                const isActive = copilotPhase === 'swot' && copilotSwotCategory === cat.key
                                const session = guidedSessionSummary.find(s => s.category === cat.key)
                                const isCompleted = session?.status === 'completed'
                                const isInProgress = session?.status === 'in_progress' || isActive
                                const statusLabel = isCompleted ? 'Completed' : isInProgress ? 'In Progress' : 'Pending'

                                const colorMap = {
                                  emerald: { bg: isCompleted ? 'bg-emerald-50' : 'bg-slate-50', border: isCompleted ? 'border-emerald-200' : isInProgress ? 'border-indigo-200' : 'border-slate-200', icon: isCompleted ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-100 text-slate-400', title: isCompleted ? 'text-emerald-800' : 'text-slate-600', badge: isCompleted ? 'bg-emerald-100 text-emerald-700' : isInProgress ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-100 text-slate-500' },
                                  amber: { bg: isCompleted ? 'bg-amber-50' : 'bg-slate-50', border: isCompleted ? 'border-amber-200' : isInProgress ? 'border-indigo-200' : 'border-slate-200', icon: isCompleted ? 'bg-amber-100 text-amber-600' : 'bg-slate-100 text-slate-400', title: isCompleted ? 'text-amber-800' : 'text-slate-600', badge: isCompleted ? 'bg-amber-100 text-amber-700' : isInProgress ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-100 text-slate-500' },
                                  indigo: { bg: isCompleted ? 'bg-indigo-50' : 'bg-slate-50', border: isCompleted ? 'border-indigo-200' : isInProgress ? 'border-indigo-200' : 'border-slate-200', icon: isCompleted ? 'bg-indigo-100 text-indigo-600' : 'bg-slate-100 text-slate-400', title: isCompleted ? 'text-indigo-800' : 'text-slate-600', badge: isCompleted ? 'bg-indigo-100 text-indigo-700' : isInProgress ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-100 text-slate-500' },
                                  rose: { bg: isCompleted ? 'bg-rose-50' : 'bg-slate-50', border: isCompleted ? 'border-rose-200' : isInProgress ? 'border-indigo-200' : 'border-slate-200', icon: isCompleted ? 'bg-rose-100 text-rose-600' : 'bg-slate-100 text-slate-400', title: isCompleted ? 'text-rose-800' : 'text-slate-600', badge: isCompleted ? 'bg-rose-100 text-rose-700' : isInProgress ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-100 text-slate-500' },
                                }
                                const c = colorMap[cat.color]

                                return (
                                  <div key={cat.key} className={`${c.bg} ${c.border} border rounded-xl p-3 transition-all ${isInProgress ? 'ring-1 ring-indigo-300' : ''}`}>
                                    <div className="flex items-center gap-2">
                                      <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold ${c.icon}`}>
                                        {cat.shortLabel}
                                      </div>
                                      <div className="flex-1 min-w-0">
                                        <p className={`text-sm font-semibold ${c.title}`}>{cat.label}</p>
                                      </div>
                                      <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${c.badge}`}>
                                        {statusLabel}
                                      </span>
                                    </div>
                                  </div>
                                )
                              })}
                            </div>
                          </div>
                        ) : (
                          <div className="text-center py-12 bg-slate-50 rounded-xl border-2 border-dashed border-slate-300">
                            <div className="w-16 h-16 bg-indigo-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                              <svg className="w-8 h-8 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                              </svg>
                            </div>
                            <h3 className="text-lg font-semibold text-slate-900 mb-2">No Analysis Yet</h3>
                            <p className="text-slate-500 mb-4">Start the Copilot to build your Situational Analysis.</p>
                            <button
                              onClick={() => handleSelectMode('guided')}
                              className="inline-flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white font-medium rounded-xl hover:bg-indigo-700 transition-colors"
                            >
                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                              </svg>
                              Start Copilot
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Department Analysis Tab */}
                    {activeTab === 'department' && (
                      <DepartmentSwotTab
                        departments={departments}
                        departmentIterations={departmentIterations}
                        selectedDepartmentSwot={selectedDepartmentSwot}
                        selectedDepartmentIndex={selectedDepartmentIndex}
                        onSelectVersion={setSelectedDepartmentIndex}
                        selectedDepartment={selectedDepartment}
                        onSelectDepartment={setSelectedDepartment}
                        onUpdateItem={updateDepartmentSwotItem}
                        onAddItem={addDepartmentSwotItem}
                        onRemoveItem={removeDepartmentSwotItem}
                        projectId={projectId}
                        onGenerate={generateDepartmentSwot}
                        onRegenerateDepartment={generateSingleDepartmentSwot}
                        isGenerating={isGeneratingDepartment}
                        regeneratingDepartmentId={regeneratingDepartmentId}
                        hasFiles={files.length > 0}
                        hasUnsavedChanges={hasUnsavedChanges}
                        isSaving={isSaving}
                        onSave={saveDepartmentSwotChanges}
                        hasExistingSwot={generalIterations.length > 0}
                        onSwotMerge={(mode) => handleSwotMerge(mode)}
                      />
                    )}

                    {/* Micro Analysis Tab (Porter's 5 Forces) — results only */}
                    {activeTab === 'micro' && (
                      <MicroAnalysisTab
                        projectId={projectId}
                        iterations={microIterations}
                        selectedIndex={selectedMicroIndex}
                        onSelectVersion={setSelectedMicroIndex}
                        onRefresh={() => fetchAnalysisData()}
                        onStartAnalysis={() => {
                          setCopilotMode('guided')
                          setCopilotPhase('micro')
                          setShowCopilotPanel(true)
                        }}
                      />
                    )}

                    {/* Macro Analysis Tab (DESTEP) — results only */}
                    {activeTab === 'macro' && (
                      <MacroAnalysisTab
                        projectId={projectId}
                        iterations={macroIterations}
                        selectedIndex={selectedMacroIndex}
                        onSelectVersion={setSelectedMacroIndex}
                        onRefresh={() => fetchAnalysisData()}
                        onStartAnalysis={() => {
                          setCopilotMode('guided')
                          setCopilotPhase('macro')
                          setShowCopilotPanel(true)
                        }}
                      />
                    )}
                  </div>
                </div>
            </div>
          </div>
        </div>
      </div>
      )}

      {/* Floating Strategy Copilot Button — visible when panel is closed */}
      {!showCopilotPanel && currentView === 'analysis' && (
        <button
          onClick={() => {
            if (copilotMode) {
              setShowCopilotPanel(true)
            } else {
              setCurrentView('landing')
            }
          }}
          className="group fixed right-0 top-1/2 -translate-y-1/2 z-50
            bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-semibold
            rounded-l-xl shadow-lg shadow-indigo-200 hover:shadow-xl
            transition-all duration-300 ease-out flex items-center overflow-hidden"
          title="Open Strategy Copilot"
        >
          <div className="flex items-center gap-2 px-3 py-3 group-hover:px-4">
            <svg className="w-5 h-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
            </svg>
            <span className="text-sm tracking-wide whitespace-nowrap
              max-w-0 group-hover:max-w-[150px] overflow-hidden
              transition-all duration-300 ease-out opacity-0 group-hover:opacity-100">
              Strategy Copilot
            </span>
          </div>
        </button>
      )}
    </ProjectLayout>
  )
}

function SwotQuadrant({
  title,
  category,
  items,
  colorScheme,
  icon,
  onUpdateItem,
  onAddItem,
  onRemoveItem,
  onRevise,
  onAiRefine,
  onAiRefineSection,
  onReorderItems,
}: {
  title: string
  category: SwotCategory
  items: SwotItem[]
  colorScheme: 'emerald' | 'rose' | 'indigo' | 'amber'
  icon: React.ReactNode
  onUpdateItem: (index: number, updates: Partial<SwotItem>) => void
  onAddItem: () => void
  onRemoveItem: (index: number) => void
  onRevise?: () => void
  onAiRefine?: (index: number) => void
  onAiRefineSection?: () => void
  onReorderItems?: (oldIndex: number, newIndex: number) => void
}) {
  const colors = {
    emerald: { bg: 'bg-emerald-50', border: 'border-emerald-200', iconBg: 'bg-emerald-100', iconColor: 'text-emerald-600', title: 'text-emerald-800', badge: 'bg-emerald-100 text-emerald-600', itemBorder: 'border-emerald-100', addBtn: 'text-emerald-600 hover:bg-emerald-100' },
    rose: { bg: 'bg-rose-50', border: 'border-rose-200', iconBg: 'bg-rose-100', iconColor: 'text-rose-600', title: 'text-rose-800', badge: 'bg-rose-100 text-rose-600', itemBorder: 'border-rose-100', addBtn: 'text-rose-600 hover:bg-rose-100' },
    indigo: { bg: 'bg-indigo-50', border: 'border-indigo-200', iconBg: 'bg-indigo-100', iconColor: 'text-indigo-600', title: 'text-indigo-800', badge: 'bg-indigo-100 text-indigo-600', itemBorder: 'border-indigo-100', addBtn: 'text-indigo-600 hover:bg-indigo-100' },
    amber: { bg: 'bg-amber-50', border: 'border-amber-200', iconBg: 'bg-amber-100', iconColor: 'text-amber-600', title: 'text-amber-800', badge: 'bg-amber-100 text-amber-600', itemBorder: 'border-amber-100', addBtn: 'text-amber-600 hover:bg-amber-100' },
  }
  const style = colors[colorScheme]

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  const itemIds = items.map((_, i) => `${category}-${i}`)

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    if (over && active.id !== over.id && onReorderItems) {
      const oldIndex = itemIds.indexOf(active.id as string)
      const newIndex = itemIds.indexOf(over.id as string)
      onReorderItems(oldIndex, newIndex)
    }
  }

  return (
    <div className={`${style.bg} ${style.border} border rounded-2xl p-4`}>
      <div className="flex items-center gap-2 mb-3">
        <div className={`w-8 h-8 ${style.iconBg} rounded-lg flex items-center justify-center`}>
          <div className={style.iconColor}>{icon}</div>
        </div>
        <span className={`font-semibold ${style.title}`}>{title}</span>
        <span className={`text-sm px-2.5 py-0.5 rounded-full font-medium ${style.badge}`}>{items.length}</span>
        {/* Pill buttons — Revise & AI Refine */}
        <div className="ml-auto flex items-center gap-1">
          {onRevise && (
            <button
              onClick={onRevise}
              className="text-[9px] font-bold px-2 py-1 rounded-md text-amber-600 hover:text-amber-700 bg-amber-50 hover:bg-amber-100 transition-colors"
              title="Revise answers in the copilot"
            >
              Revise
            </button>
          )}
          {onAiRefineSection && items.length > 0 && (
            <button
              onClick={onAiRefineSection}
              className="text-[9px] font-bold px-2 py-1 rounded-md text-purple-600 hover:text-purple-700 bg-purple-50 hover:bg-purple-100 transition-colors"
              title="AI Refine all items in this section"
            >
              AI Refine
            </button>
          )}
        </div>
      </div>
      <div className="space-y-2">
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={itemIds} strategy={verticalListSortingStrategy}>
            {items.map((item, index) => (
              <SortableSwotItem
                key={`${category}-${index}`}
                id={`${category}-${index}`}
                item={item}
                borderColor={style.itemBorder}
                onUpdate={(updates) => onUpdateItem(index, updates)}
                onRemove={() => onRemoveItem(index)}
                onAiRefine={onAiRefine ? () => onAiRefine(index) : undefined}
              />
            ))}
          </SortableContext>
        </DndContext>
        <button
          onClick={onAddItem}
          className={`w-full py-2.5 border-2 border-dashed rounded-xl text-sm font-medium transition-colors ${style.addBtn} border-current opacity-60 hover:opacity-100`}
        >
          <svg className="w-4 h-4 inline mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Add Custom {title.slice(0, -1)}
        </button>
      </div>
    </div>
  )
}

function SortableSwotItem({
  id,
  item,
  borderColor,
  onUpdate,
  onRemove,
  onAiRefine,
}: {
  id: string
  item: SwotItem
  borderColor: string
  onUpdate: (updates: Partial<SwotItem>) => void
  onRemove: () => void
  onAiRefine?: () => void
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    zIndex: isDragging ? 50 : undefined,
  }

  return (
    <div ref={setNodeRef} style={style}>
      <SwotItemCard
        item={item}
        borderColor={borderColor}
        onUpdate={onUpdate}
        onRemove={onRemove}
        onAiRefine={onAiRefine}
        dragHandleProps={{ ...attributes, ...listeners }}
      />
    </div>
  )
}

function SwotItemCard({
  item,
  borderColor,
  onUpdate,
  onRemove,
  onAiRefine,
  dragHandleProps,
}: {
  item: SwotItem
  borderColor: string
  onUpdate: (updates: Partial<SwotItem>) => void
  onRemove: () => void
  onAiRefine?: () => void
  dragHandleProps?: Record<string, any>
}) {
  const [showEvidence, setShowEvidence] = useState(false)
  const [isEditing, setIsEditing] = useState(item.isCustom && !item.title)
  const popoverRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setShowEvidence(false)
      }
    }
    if (showEvidence) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [showEvidence])

  if (isEditing) {
    return (
      <div className={`bg-white rounded-xl p-3 border-2 border-indigo-300 shadow-sm`}>
        <input
          type="text"
          value={item.title}
          onChange={(e) => onUpdate({ title: e.target.value })}
          placeholder="Enter title..."
          className="w-full px-2 py-1.5 text-sm font-medium border border-slate-200 rounded-lg mb-2 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          autoFocus
        />
        <textarea
          value={item.description}
          onChange={(e) => {
            onUpdate({ description: e.target.value })
            e.target.style.height = 'auto'
            e.target.style.height = e.target.scrollHeight + 'px'
          }}
          ref={(el) => {
            if (el) {
              el.style.height = 'auto'
              el.style.height = el.scrollHeight + 'px'
            }
          }}
          placeholder="Enter description..."
          className="w-full px-2 py-1.5 text-sm border border-slate-200 rounded-lg resize-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          rows={3}
          style={{ minHeight: '72px' }}
        />
        <div className="flex justify-end gap-2 mt-2">
          <button
            onClick={() => setIsEditing(false)}
            className="px-3 py-1 text-xs text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={() => setIsEditing(false)}
            className="px-3 py-1 text-xs text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors"
          >
            Save
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className={`relative ${showEvidence ? 'z-30' : ''} bg-white rounded-xl p-3 border ${borderColor} shadow-sm group hover:border-slate-300 transition-colors flex gap-2`}>
      {/* Drag handle */}
      {dragHandleProps && (
        <div
          {...dragHandleProps}
          className="flex-shrink-0 flex items-center cursor-grab active:cursor-grabbing text-slate-300 hover:text-slate-500 transition-colors pt-0.5"
          title="Drag to reorder"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
            <circle cx="9" cy="5" r="1.5" /><circle cx="15" cy="5" r="1.5" />
            <circle cx="9" cy="10" r="1.5" /><circle cx="15" cy="10" r="1.5" />
            <circle cx="9" cy="15" r="1.5" /><circle cx="15" cy="15" r="1.5" />
            <circle cx="9" cy="20" r="1.5" /><circle cx="15" cy="20" r="1.5" />
          </svg>
        </div>
      )}
      <div className="flex-1 min-w-0">
        <div className="cursor-pointer" onClick={() => setIsEditing(true)}>
          <h4 className="font-medium text-slate-900 text-sm group-hover:text-indigo-600 transition-colors pr-8">
            {item.title || <span className="text-slate-400 italic">Click to edit...</span>}
          </h4>
          <p className="text-sm text-slate-500 mt-0.5">{item.description}</p>
        </div>
      {/* Floating action icons — overlay on hover */}
      <div className="absolute top-2 right-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity bg-white/90 backdrop-blur-sm rounded-lg px-1 py-0.5 shadow-sm border border-slate-100">
        {onAiRefine && item.title && (
          <button
            onClick={(e) => { e.stopPropagation(); onAiRefine(); }}
            className="text-[9px] font-bold px-2 py-1 rounded-md text-purple-600 hover:text-purple-700 bg-purple-50 hover:bg-purple-100 transition-colors"
            title="AI Refine this item"
          >
            AI Refine
          </button>
        )}
        <button
          onClick={(e) => { e.stopPropagation(); setIsEditing(true); }}
          className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
          title="Edit"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
          </svg>
        </button>
        {item.evidence && (
          <div className="relative" ref={popoverRef}>
            <button onClick={(e) => { e.stopPropagation(); setShowEvidence(!showEvidence); }} className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors" title="View evidence">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </button>
            {showEvidence && (
              <div className="absolute right-0 top-8 z-20 w-64 p-3 bg-white rounded-xl shadow-lg border border-slate-200">
                <div className="flex items-center gap-2 mb-2">
                  <svg className="w-4 h-4 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <span className="text-xs font-semibold text-slate-700">Evidence</span>
                </div>
                <p className="text-xs text-slate-600">{item.evidence}</p>
              </div>
            )}
          </div>
        )}
        <button
          onClick={(e) => { e.stopPropagation(); onRemove(); }}
          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
          title="Remove"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
        </button>
      </div>
      </div>
    </div>
  )
}

// Department SWOT Tab Component
function DepartmentSwotTab({
  departments,
  departmentIterations,
  selectedDepartmentSwot,
  selectedDepartmentIndex,
  onSelectVersion,
  selectedDepartment,
  onSelectDepartment,
  onUpdateItem,
  onAddItem,
  onRemoveItem,
  projectId,
  onGenerate,
  onRegenerateDepartment,
  isGenerating,
  regeneratingDepartmentId,
  hasFiles,
  hasUnsavedChanges,
  isSaving,
  onSave,
  hasExistingSwot = false,
  onSwotMerge,
}: {
  departments: Department[]
  departmentIterations: DepartmentSwotIteration[]
  selectedDepartmentSwot: DepartmentSwotIteration | undefined
  selectedDepartmentIndex: number
  onSelectVersion: (index: number) => void
  selectedDepartment: string
  onSelectDepartment: (id: string) => void
  onUpdateItem: (deptId: string, category: 'strengths' | 'weaknesses', index: number, updates: Partial<SwotItem>) => void
  onAddItem: (deptId: string, category: 'strengths' | 'weaknesses') => void
  onRemoveItem: (deptId: string, category: 'strengths' | 'weaknesses', index: number) => void
  projectId: string
  onGenerate: (options?: { skipCache?: boolean }) => void
  onRegenerateDepartment: (departmentId: string, departmentName: string) => void
  isGenerating: boolean
  regeneratingDepartmentId: string | null
  hasFiles: boolean
  hasUnsavedChanges: boolean
  isSaving: boolean
  onSave: () => void
  hasExistingSwot?: boolean
  onSwotMerge?: (mode: 'new_version' | 'update_current') => void
}) {
  const [showMergeModal, setShowMergeModal] = useState(false)
  const [wasGenerating, setWasGenerating] = useState(false)

  // Detect when generation completes and show merge modal if a General SWOT exists
  useEffect(() => {
    if (isGenerating) {
      setWasGenerating(true)
    } else if (wasGenerating) {
      setWasGenerating(false)
      // Generation just finished — show merge prompt if General SWOT exists
      if (hasExistingSwot && departmentIterations.length > 0) {
        setShowMergeModal(true)
      }
    }
  }, [isGenerating, wasGenerating, hasExistingSwot, departmentIterations.length])

  // If no departments configured, show message
  if (departments.length === 0) {
    return (
      <div className="text-center py-12 bg-slate-50 rounded-xl border-2 border-dashed border-slate-300">
        <svg className="w-16 h-16 mx-auto text-slate-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
        </svg>
        <h3 className="text-lg font-semibold text-slate-900 mb-2">No Departments Configured</h3>
        <p className="text-slate-500 mb-4 max-w-md mx-auto">
          To enable department-level SWOT analysis, please configure your organization's departments first.
        </p>
        <a
          href={`/projects/${projectId}/settings`}
          className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white font-medium rounded-xl hover:bg-indigo-700 transition-colors"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          Configure Departments in Settings
        </a>
      </div>
    )
  }

  // If no department SWOT yet, show generate button
  if (!selectedDepartmentSwot) {
    return (
      <div className="text-center py-12 bg-slate-50 rounded-xl border-2 border-dashed border-slate-300">
        <div className="w-16 h-16 bg-indigo-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <svg className="w-8 h-8 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
          </svg>
        </div>
        <h3 className="text-lg font-semibold text-slate-900 mb-2">No Department SWOT Analysis Yet</h3>
        <p className="text-slate-500 mb-4 max-w-md mx-auto">
          {hasFiles
            ? `Generate department-level strengths and weaknesses for ${departments.length} department${departments.length > 1 ? 's' : ''}.`
            : 'Upload documents first to generate department-level analysis.'}
        </p>
        {hasFiles && (
          <button
            onClick={() => onGenerate()}
            disabled={isGenerating}
            className="inline-flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white font-medium rounded-xl hover:bg-indigo-700 transition-colors disabled:opacity-50"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
            Generate Department SWOT
          </button>
        )}
      </div>
    )
  }

  // Filter departments based on selection
  const visibleDepartments = selectedDepartment === 'all'
    ? departments
    : departments.filter(d => d.id === selectedDepartment)

  const departmentSwot = selectedDepartmentSwot.departmentSwot || {}

  return (
    <div className="space-y-6">
      {/* Version Selector + Actions */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <SwotVersionHistory
            versions={departmentIterations.map(iter => {
              const swotData = iter.departmentSwot || {}
              const totalStrengths = Object.values(swotData).reduce((sum, d: any) => sum + (d?.strengths?.length || 0), 0)
              const totalWeaknesses = Object.values(swotData).reduce((sum, d: any) => sum + (d?.weaknesses?.length || 0), 0)
              return {
                id: iter.id,
                version: iter.version,
                createdAt: iter.createdAt,
                itemCounts: {
                  strengths: totalStrengths,
                  weaknesses: totalWeaknesses,
                },
              }
            })}
            selectedIndex={selectedDepartmentIndex}
            onSelect={onSelectVersion}
            type="department"
            isCompact={departmentIterations.length <= 3}
          />
        </div>

        <div className="flex gap-2">
          {hasUnsavedChanges && (
            <button
              onClick={onSave}
              disabled={isSaving}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-xl hover:bg-indigo-700 transition-colors disabled:opacity-50"
            >
              {isSaving ? (
                <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
              ) : (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              )}
              Save Changes
            </button>
          )}
          <button
            onClick={() => onGenerate()}
            disabled={isGenerating || !hasFiles}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-xl hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Regenerate Department SWOT
          </button>
        </div>
      </div>

      {/* Department Filter */}
      <div className="flex items-center gap-3">
        <label className="text-sm font-medium text-slate-700">Filter by Department:</label>
        <select
          value={selectedDepartment}
          onChange={(e) => onSelectDepartment(e.target.value)}
          className="flex-1 max-w-xs px-3 py-2 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
        >
          <option value="all">All Departments ({departments.length})</option>
          {departments.map(dept => (
            <option key={dept.id} value={dept.id}>{dept.name}</option>
          ))}
        </select>
      </div>

      {/* Department Cards */}
      <div className="space-y-6">
        {visibleDepartments.map(dept => {
          const deptData = departmentSwot[dept.id] || { strengths: [], weaknesses: [] }
          return (
            <div key={dept.id} className="bg-slate-50 rounded-2xl p-4 border border-slate-200">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-indigo-100 rounded-xl flex items-center justify-center">
                    <svg className="w-5 h-5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                    </svg>
                  </div>
                  <div>
                    <h4 className="font-semibold text-slate-900">{dept.name}</h4>
                    {dept.description && (
                      <p className="text-xs text-slate-500">{dept.description}</p>
                    )}
                  </div>
                </div>
                {/* Per-department regenerate button */}
                <button
                  onClick={() => onRegenerateDepartment(dept.id, dept.name)}
                  disabled={isGenerating || regeneratingDepartmentId === dept.id || !hasFiles}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-indigo-600 bg-white border border-indigo-200 rounded-lg hover:bg-indigo-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  title={`Regenerate ${dept.name} SWOT`}
                >
                  {regeneratingDepartmentId === dept.id ? (
                    <svg className="animate-spin w-3.5 h-3.5" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                  ) : (
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                  )}
                  Regenerate
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Department Strengths */}
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-6 h-6 bg-emerald-100 rounded-lg flex items-center justify-center">
                      <svg className="w-4 h-4 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <span className="font-medium text-emerald-800 text-sm">Strengths</span>
                    <span className="ml-auto text-xs px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-600">{deptData.strengths.length}</span>
                  </div>
                  <div className="space-y-2">
                    {deptData.strengths.map((item, index) => (
                      <DepartmentSwotItemCard
                        key={index}
                        item={item}
                        colorScheme="emerald"
                        onUpdate={(updates) => onUpdateItem(dept.id, 'strengths', index, updates)}
                        onRemove={() => onRemoveItem(dept.id, 'strengths', index)}
                      />
                    ))}
                    <button
                      onClick={() => onAddItem(dept.id, 'strengths')}
                      className="w-full py-2 border-2 border-dashed border-emerald-300 rounded-lg text-xs font-medium text-emerald-600 hover:bg-emerald-100 transition-colors"
                    >
                      + Add Strength
                    </button>
                  </div>
                </div>

                {/* Department Weaknesses */}
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-6 h-6 bg-amber-100 rounded-lg flex items-center justify-center">
                      <svg className="w-4 h-4 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <span className="font-medium text-amber-800 text-sm">Weaknesses</span>
                    <span className="ml-auto text-xs px-2 py-0.5 rounded-full bg-amber-100 text-amber-600">{deptData.weaknesses.length}</span>
                  </div>
                  <div className="space-y-2">
                    {deptData.weaknesses.map((item, index) => (
                      <DepartmentSwotItemCard
                        key={index}
                        item={item}
                        colorScheme="amber"
                        onUpdate={(updates) => onUpdateItem(dept.id, 'weaknesses', index, updates)}
                        onRemove={() => onRemoveItem(dept.id, 'weaknesses', index)}
                      />
                    ))}
                    <button
                      onClick={() => onAddItem(dept.id, 'weaknesses')}
                      className="w-full py-2 border-2 border-dashed border-amber-300 rounded-lg text-xs font-medium text-amber-600 hover:bg-amber-100 transition-colors"
                    >
                      + Add Weakness
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Merge Prompt Modal */}
      <MergePromptModal
        isOpen={showMergeModal}
        onClose={() => setShowMergeModal(false)}
        analysisType="department"
        onMerge={(mode) => {
          onSwotMerge?.(mode)
          setShowMergeModal(false)
        }}
      />
    </div>
  )
}

// Simple editable card for department SWOT items
function DepartmentSwotItemCard({
  item,
  colorScheme,
  onUpdate,
  onRemove,
}: {
  item: SwotItem
  colorScheme: 'emerald' | 'rose' | 'amber'
  onUpdate: (updates: Partial<SwotItem>) => void
  onRemove: () => void
}) {
  const [isEditing, setIsEditing] = useState(item.isCustom && !item.title)

  if (isEditing) {
    return (
      <div className="bg-white rounded-lg p-2 border-2 border-indigo-300">
        <input
          type="text"
          value={item.title}
          onChange={(e) => onUpdate({ title: e.target.value })}
          placeholder="Title..."
          className="w-full px-2 py-1 text-xs border border-slate-200 rounded mb-1 focus:ring-1 focus:ring-indigo-500"
          autoFocus
        />
        <textarea
          value={item.description}
          onChange={(e) => onUpdate({ description: e.target.value })}
          placeholder="Description..."
          className="w-full px-2 py-1 text-xs border border-slate-200 rounded resize-none focus:ring-1 focus:ring-indigo-500"
          rows={2}
        />
        <div className="flex justify-end gap-1 mt-1">
          <button onClick={() => setIsEditing(false)} className="px-2 py-0.5 text-xs text-slate-600 hover:bg-slate-100 rounded">
            Cancel
          </button>
          <button onClick={() => setIsEditing(false)} className="px-2 py-0.5 text-xs text-white bg-indigo-600 rounded">
            Save
          </button>
        </div>
      </div>
    )
  }

  const borderColor = colorScheme === 'emerald' ? 'border-emerald-100' : colorScheme === 'amber' ? 'border-amber-100' : 'border-rose-100'

  return (
    <div className={`bg-white rounded-lg p-2 border ${borderColor} group hover:border-slate-300 cursor-pointer`} onClick={() => setIsEditing(true)}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <p className="text-xs font-medium text-slate-900 truncate">
            {item.title || <span className="text-slate-400 italic">Click to edit...</span>}
          </p>
          {item.description && (
            <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{item.description}</p>
          )}
        </div>
        <button
          onClick={(e) => { e.stopPropagation(); onRemove(); }}
          className="p-1 text-slate-400 hover:text-rose-600 opacity-0 group-hover:opacity-100 transition-opacity"
        >
          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  )
}
