'use client'

import { useState, useEffect, useRef } from 'react'
import { type ParsedExpertData } from './ExpertModeUpload'

interface FoundationContent {
  whoWeAre: string
  purpose: string
  winningAspiration: string
  northStar: string
  coreValues: string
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

interface CoreValue {
  name: string
  behaviors: string[]
}

interface FoundationDashboardViewProps {
  content: FoundationContent
  sessionStates: Record<string, 'in_progress' | 'completed'>
  onRevise: (component: string) => void
  onAIRefine: (component: string) => void
  onRegenerate?: (component: string) => void // Issue #3: For Expert Mode - regenerate component
  onSaveAsVersion?: (component: string, newContent: string) => void // Issue #14: Save as versioned checkpoint
  onDeleteVersion?: (versionId: string) => void
  onStartFresh: () => void
  onOpenCopilot: () => void
  onEditComponent: (component: string, newContent: string) => void
  targetYear: string
  onTargetYearChange: (year: string) => void
  expertParsedData?: ParsedExpertData | null
  onViewAnswers?: () => void
  draftVersions?: DraftVersion[]
  isPanelOpen?: boolean // FIX: Track if copilot panel is open to hide floating button
  activeComponent?: string | null // Which component the copilot panel is currently working on
  // AI Refine mode tracking
  isRefining?: boolean // True when AI Refine panel is open
  refiningComponent?: string | null // Which component is being refined (e.g., 'who-we-are')
  // Revise mode tracking (Edit Previous Answers flow)
  isRevising?: boolean // True when revising a completed component via Edit Previous Answers
  revisingComponent?: string | null // Which component is being revised
  // Issue #3: Track if content was generated from Expert Mode
  isExpertGenerated?: boolean
}

// Parse core values text into structured format
function parseCoreValues(coreValuesText: string): CoreValue[] {
  if (!coreValuesText?.trim()) return []

  const lines = coreValuesText.split('\n')
  const values: CoreValue[] = []
  let currentValue: CoreValue | null = null

  lines.forEach(line => {
    const trimmedLine = line.trim()
    if (!trimmedLine) return

    // Check if this is a Value header (e.g., "Value 1: Excellence")
    const valueMatch = trimmedLine.match(/^Value\s*\d+\s*:\s*(.+)$/i)
    if (valueMatch) {
      if (currentValue) {
        values.push(currentValue)
      }
      currentValue = { name: valueMatch[1].trim(), behaviors: [] }
    } else if (currentValue && (trimmedLine.startsWith('-') || trimmedLine.startsWith('•'))) {
      currentValue.behaviors.push(trimmedLine.replace(/^[-•]\s*/, '').trim())
    } else if (currentValue) {
      currentValue.behaviors.push(trimmedLine)
    }
  })

  if (currentValue) {
    values.push(currentValue)
  }

  return values
}

// Status badge component
function StatusBadge({ status }: { status: 'in_progress' | 'completed' | undefined }) {
  if (status === 'completed') {
    return (
      <div className="flex items-center gap-1.5 text-emerald-600">
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <span className="text-xs font-semibold">Completed</span>
      </div>
    )
  }
  if (status === 'in_progress') {
    return (
      <div className="flex items-center gap-1.5 text-indigo-600">
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <span className="text-xs font-semibold">In Progress</span>
      </div>
    )
  }
  return (
    <div className="flex items-center gap-1.5 text-slate-400">
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
      <span className="text-xs font-semibold">Pending</span>
    </div>
  )
}

// Action pills for completed cards
// Issue #3: Expert Mode shows "Regenerate" + "AI Refine" (no "Revise/Edit Previous Answers")
function ActionPills({
  component,
  onRevise,
  onAIRefine,
  onRegenerate,
  isExpertGenerated,
}: {
  component: string
  onRevise: (component: string) => void
  onAIRefine: (component: string) => void
  onRegenerate?: (component: string) => void
  isExpertGenerated?: boolean
}) {
  return (
    <div className="flex items-center gap-2">
      {isExpertGenerated && onRegenerate ? (
        <button
          onClick={() => onRegenerate(component)}
          className="px-2.5 py-1 text-xs font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-full transition-colors"
        >
          Regenerate
        </button>
      ) : (
        <button
          onClick={() => onRevise(component)}
          className="px-2.5 py-1 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-full transition-colors"
        >
          Revise
        </button>
      )}
      <button
        onClick={() => onAIRefine(component)}
        className="px-2.5 py-1 text-xs font-medium text-purple-600 bg-purple-50 hover:bg-purple-100 rounded-full transition-colors"
      >
        AI Refine
      </button>
    </div>
  )
}

// Version navigation component for cards
function VersionNavigation({
  versions,
  currentIndex,
  onNavigate,
  onDelete,
}: {
  versions: Array<{ version: number; content: string; id?: string }>
  currentIndex: number
  onNavigate: (index: number) => void
  onDelete?: (versionId: string, index: number) => void
}) {
  const [confirmDeleteIdx, setConfirmDeleteIdx] = useState<number | null>(null)

  if (versions.length < 2) return null

  // Safety clamp to prevent out-of-bounds access (min 0 for negative indices)
  const safeIndex = Math.max(0, Math.min(currentIndex, versions.length - 1))

  return (
    <div className="flex items-center gap-2 mt-3 pt-3 border-t border-slate-100">
      {/* Always visible: version label so users know versions exist */}
      <span className="text-[10px] text-slate-400">
        v{versions[safeIndex].version}
        {safeIndex === versions.length - 1 && ' (current)'}
        <span className="ml-1 text-slate-300">&middot; {versions.length} versions</span>
      </span>
      {/* Hover-to-reveal: navigation controls. Always visible on mobile. */}
      <div className="flex items-center gap-1 ml-auto opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity duration-200">
        <button
          onClick={() => onNavigate(Math.max(0, safeIndex - 1))}
          disabled={safeIndex === 0}
          className="p-1 text-slate-400 hover:text-slate-600 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <div className="flex items-center gap-1">
          {versions.map((_, idx) => (
            <button
              key={idx}
              onClick={() => onNavigate(idx)}
              className={`w-2 h-2 rounded-full transition-colors ${
                idx === safeIndex ? 'bg-indigo-600' : 'bg-slate-300 hover:bg-slate-400'
              }`}
            />
          ))}
        </div>
        <button
          onClick={() => onNavigate(Math.min(versions.length - 1, safeIndex + 1))}
          disabled={safeIndex === versions.length - 1}
          className="p-1 text-slate-400 hover:text-slate-600 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>
        {/* Delete version button */}
        {onDelete && versions[safeIndex]?.id && versions.length > 1 && (
          <>
            {confirmDeleteIdx === safeIndex ? (
              <div className="flex items-center gap-1 ml-1">
                <button
                  onClick={() => {
                    onDelete(versions[safeIndex].id!, safeIndex)
                    setConfirmDeleteIdx(null)
                  }}
                  className="px-1.5 py-0.5 text-[10px] font-medium text-white bg-rose-500 hover:bg-rose-600 rounded transition-colors"
                >
                  Delete
                </button>
                <button
                  onClick={() => setConfirmDeleteIdx(null)}
                  className="px-1.5 py-0.5 text-[10px] font-medium text-slate-500 hover:text-slate-700 transition-colors"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                onClick={() => setConfirmDeleteIdx(safeIndex)}
                className="p-1 ml-1 text-slate-300 hover:text-rose-500 transition-colors"
                title="Delete this version"
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
            )}
          </>
        )}
      </div>
    </div>
  )
}

// Foundation card component with inline editing
function FoundationCard({
  title,
  content,
  status,
  component,
  onRevise,
  onAIRefine,
  onRegenerate,
  onSave,
  onSaveAsVersion,
  onDeleteVersion,
  className = '',
  versions = [],
  isExpertGenerated = false,
}: {
  title: string
  content: string
  status: 'in_progress' | 'completed' | undefined
  component: string
  onRevise: (component: string) => void
  onAIRefine: (component: string) => void
  onRegenerate?: (component: string) => void
  onSave: (component: string, newContent: string) => void
  onSaveAsVersion?: (component: string, newContent: string) => void
  onDeleteVersion?: (versionId: string) => void
  className?: string
  versions?: Array<{ version: number; content: string; id?: string }>
  isExpertGenerated?: boolean
}) {
  const [isEditing, setIsEditing] = useState(false)
  const [editedContent, setEditedContent] = useState(content)
  const [viewingVersionIndex, setViewingVersionIndex] = useState(versions.length - 1)

  // Issue #20: Auto-update viewingVersionIndex when versions change
  const prevVersionsLengthRef = useRef(versions.length)
  useEffect(() => {
    if (versions.length !== prevVersionsLengthRef.current) {
      // Clamp index if now out of bounds (e.g., after deletion)
      if (viewingVersionIndex >= versions.length) {
        setViewingVersionIndex(Math.max(0, versions.length - 1))
      }
      // If was viewing the latest version, keep at latest
      else if (viewingVersionIndex === prevVersionsLengthRef.current - 1 || prevVersionsLengthRef.current === 0) {
        setViewingVersionIndex(versions.length - 1)
      }
      prevVersionsLengthRef.current = versions.length
    }
  }, [versions.length, viewingVersionIndex])

  // Clamp index for safe access during the render before useEffect fires
  // Must clamp to minimum 0 (viewingVersionIndex can be -1 when versions starts empty)
  const safeViewingIndex = Math.max(0, Math.min(viewingVersionIndex, versions.length - 1))

  // Get the content to display (either from version navigation or current)
  const displayContent = versions.length > 1 && safeViewingIndex < versions.length - 1
    ? versions[safeViewingIndex].content
    : content

  const handleSave = () => {
    onSave(component, editedContent)
    setIsEditing(false)
  }

  const handleCancel = () => {
    setEditedContent(content)
    setIsEditing(false)
  }

  // Handle keyboard shortcuts for editing
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault()
      handleSave()
    } else if (e.key === 'Escape') {
      e.preventDefault()
      handleCancel()
    }
  }

  const borderColor = status === 'completed'
    ? 'border-emerald-200'
    : status === 'in_progress'
    ? 'border-indigo-200'
    : 'border-slate-200'

  // Check if viewing an older version
  const isViewingOldVersion = versions.length > 1 && safeViewingIndex < versions.length - 1

  return (
    <div className={`group bg-white rounded-xl border-2 ${borderColor} p-4 relative ${className}`}>
      {/* Edit icon - only on completed cards when not editing and not viewing old version */}
      {/* Hover-to-reveal: hidden by default on desktop, visible on hover. Always visible on mobile (no hover). */}
      {status === 'completed' && !isEditing && !isViewingOldVersion && (
        <button
          onClick={() => {
            setEditedContent(content)
            setIsEditing(true)
          }}
          className="absolute top-3 right-3 p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-all duration-200 opacity-100 lg:opacity-0 lg:group-hover:opacity-100"
          title="Edit this component"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
          </svg>
        </button>
      )}

      {/* Viewing old version indicator */}
      {isViewingOldVersion && (
        <div className="absolute top-3 right-3 px-2 py-1 bg-amber-100 text-amber-700 text-[10px] font-medium rounded">
          Viewing v{versions[safeViewingIndex]?.version}
        </div>
      )}

      {/* Title */}
      <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-2">{title}</h3>

      {/* Content - edit mode or display mode */}
      {isEditing ? (
        <div className="mb-4">
          <textarea
            value={editedContent}
            onChange={(e) => {
              setEditedContent(e.target.value)
              e.target.style.height = 'auto'
              e.target.style.height = e.target.scrollHeight + 'px'
            }}
            ref={(el) => {
              if (el) {
                el.style.height = 'auto'
                el.style.height = el.scrollHeight + 'px'
                el.focus()
              }
            }}
            onKeyDown={handleKeyDown}
            className="w-full p-2 border border-slate-300 rounded-lg text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent min-h-[100px] resize-none overflow-hidden"
          />
          <div className="flex items-center justify-between mt-2">
            <p className="text-[10px] text-slate-400">
              <span className="inline-flex items-center px-1 py-0.5 bg-slate-100 rounded text-slate-500 font-mono mr-1">Esc</span>
              to cancel
            </p>
            <div className="flex gap-2">
              <button
                onClick={handleCancel}
                className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                className="px-3 py-1.5 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors flex items-center gap-1"
              >
                Save
                <span className="flex items-center px-1 py-0.5 bg-indigo-500 rounded text-[9px] font-mono">
                  ⌘↵
                </span>
              </button>
              {/* Issue #14: Save as Version button */}
              {onSaveAsVersion && (
                <button
                  onClick={() => {
                    onSaveAsVersion(component, editedContent)
                    setIsEditing(false)
                  }}
                  className="px-3 py-1.5 text-xs font-medium text-purple-600 bg-purple-50 hover:bg-purple-100 border border-purple-200 rounded-lg transition-colors"
                  title="Save as a new version"
                >
                  Save as Version
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <p className="text-sm text-slate-700 mb-4 whitespace-pre-wrap">
          {displayContent || <span className="text-slate-400 italic">Content will appear here after completion...</span>}
        </p>
      )}

      {/* Footer: Status + Actions - hidden when editing */}
      {!isEditing && (
        <div className="flex items-center justify-between pt-3 border-t border-slate-100">
          <StatusBadge status={status} />
          {/* Hover-to-reveal: hidden by default on desktop, visible on hover. Always visible on mobile. */}
          {status === 'completed' && !isViewingOldVersion && (
            <div className="opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity duration-200">
              <ActionPills component={component} onRevise={onRevise} onAIRefine={onAIRefine} onRegenerate={onRegenerate} isExpertGenerated={isExpertGenerated} />
            </div>
          )}
        </div>
      )}

      {/* Version Navigation - shown when there are multiple versions */}
      {!isEditing && versions.length > 1 && (
        <VersionNavigation
          versions={versions}
          currentIndex={safeViewingIndex}
          onNavigate={setViewingVersionIndex}
          onDelete={onDeleteVersion ? (versionId, idx) => {
            // Pre-adjust index before API call to avoid out-of-bounds during re-render
            if (idx >= versions.length - 1) {
              setViewingVersionIndex(Math.max(0, versions.length - 2))
            } else if (idx < viewingVersionIndex) {
              setViewingVersionIndex(viewingVersionIndex - 1)
            }
            onDeleteVersion(versionId)
          } : undefined}
        />
      )}
    </div>
  )
}

export default function FoundationDashboardView({
  content,
  sessionStates,
  onRevise,
  onAIRefine,
  onRegenerate,
  onSaveAsVersion,
  onDeleteVersion,
  onStartFresh,
  onOpenCopilot,
  onEditComponent,
  targetYear,
  onTargetYearChange,
  expertParsedData,
  onViewAnswers,
  draftVersions = [],
  isPanelOpen = false,
  activeComponent = null,
  isRefining = false,
  refiningComponent = null,
  isRevising = false,
  revisingComponent = null,
  isExpertGenerated = false,
}: FoundationDashboardViewProps) {
  // Helper to extract component versions from draft versions
  const getComponentVersions = (componentKey: keyof DraftVersion) => {
    return draftVersions
      .filter(v => v[componentKey])
      .map(v => ({
        id: v.id,
        version: v.version,
        content: v[componentKey] as string
      }))
  }

  // FIX: Helper to validate status - reconcile session state with actual content
  // 1. If session says 'completed' but no content → downgrade to 'in_progress'
  // 2. If no session record but content exists → upgrade to 'completed' (legacy project fix)
  const getValidatedStatus = (sessionStatus: 'in_progress' | 'completed' | undefined, componentContent: string): 'in_progress' | 'completed' | undefined => {
    if (sessionStatus === 'completed' && (!componentContent || !componentContent.trim())) {
      // Session says completed but no content - show as in_progress to prompt user action
      return 'in_progress'
    }
    // Legacy project fix: content exists but no guided session record was ever created
    // Treat as completed so the dashboard correctly reflects the project state
    if (!sessionStatus && componentContent && componentContent.trim()) {
      return 'completed'
    }
    return sessionStatus
  }
  const [expandedValues, setExpandedValues] = useState<Record<number, boolean>>({})
  const [allExpanded, setAllExpanded] = useState(false)
  const [isEditingYear, setIsEditingYear] = useState(false)
  const [yearInput, setYearInput] = useState(targetYear)

  // FIX: Calculate completed count using validated status (content must exist)
  const completedCount = [
    getValidatedStatus(sessionStates['who-we-are'], content.whoWeAre),
    getValidatedStatus(sessionStates['purpose'], content.purpose),
    getValidatedStatus(sessionStates['winning-aspiration'], content.winningAspiration),
    getValidatedStatus(sessionStates['north-star'], content.northStar),
    getValidatedStatus(sessionStates['core-values'], content.coreValues),
  ].filter(s => s === 'completed').length
  const coreValues = parseCoreValues(content.coreValues)

  // Helper to get effective status during AI Refine or Revise
  // When refining or revising a component, show it as 'in_progress' visually
  const getEffectiveStatus = (componentId: string, contentValue: string): 'in_progress' | 'completed' | undefined => {
    if (isRefining && refiningComponent === componentId) {
      return 'in_progress'
    }
    if (isRevising && revisingComponent === componentId) {
      return 'in_progress'
    }
    return getValidatedStatus(sessionStates[componentId], contentValue)
  }

  const toggleAllValues = () => {
    if (allExpanded) {
      // Collapse all
      setExpandedValues({})
      setAllExpanded(false)
    } else {
      // Expand all
      const allExpand: Record<number, boolean> = {}
      coreValues.forEach((_, index) => {
        allExpand[index] = true
      })
      setExpandedValues(allExpand)
      setAllExpanded(true)
    }
  }

  const handleYearSave = () => {
    onTargetYearChange(yearInput)
    setIsEditingYear(false)
  }

  // State for Core Values inline editing
  const [isEditingCoreValues, setIsEditingCoreValues] = useState(false)
  const [editedCoreValues, setEditedCoreValues] = useState(content.coreValues)

  const handleCoreValuesSave = () => {
    onEditComponent('core-values', editedCoreValues)
    setIsEditingCoreValues(false)
  }

  const handleCoreValuesCancel = () => {
    setEditedCoreValues(content.coreValues)
    setIsEditingCoreValues(false)
  }

  // Handle keyboard shortcuts for core values editing
  const handleCoreValuesKeyDown = (e: React.KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault()
      handleCoreValuesSave()
    } else if (e.key === 'Escape') {
      e.preventDefault()
      handleCoreValuesCancel()
    }
  }

  // FIX: Component order for banner navigation
  const COMPONENT_ORDER = ['who-we-are', 'purpose', 'winning-aspiration', 'north-star', 'core-values'] as const
  const COMPONENT_LABELS: Record<string, string> = {
    'who-we-are': 'Who We Are',
    'purpose': 'Purpose',
    'winning-aspiration': 'Winning Aspiration',
    'north-star': 'North Star',
    'core-values': 'Core Values',
  }
  const CONTENT_KEYS: Record<string, keyof typeof content> = {
    'who-we-are': 'whoWeAre',
    'purpose': 'purpose',
    'winning-aspiration': 'winningAspiration',
    'north-star': 'northStar',
    'core-values': 'coreValues',
  }

  // FIX: Find the first incomplete component (in_progress OR not started)
  // Use validated status to ensure we don't skip components that show as "completed" but have no content
  const nextIncompleteComponent = COMPONENT_ORDER.find(comp => {
    const validatedStatus = getValidatedStatus(sessionStates[comp], content[CONTENT_KEYS[comp]])
    return validatedStatus !== 'completed'
  })

  // Determine if the next component is "in progress" or "not started"
  const nextComponentStatus = nextIncompleteComponent
    ? getValidatedStatus(sessionStates[nextIncompleteComponent], content[CONTENT_KEYS[nextIncompleteComponent]])
    : null
  const isInProgress = nextComponentStatus === 'in_progress'
  const nextComponentLabel = nextIncompleteComponent ? COMPONENT_LABELS[nextIncompleteComponent] : null

  // Debug logging for AI Refine flow
  console.log('[DashboardView] AI Refine state:', { isRefining, refiningComponent })
  console.log('[DashboardView] sessionStates:', sessionStates)
  console.log('[DashboardView] nextIncompleteComponent:', nextIncompleteComponent)
  console.log('[DashboardView] isInProgress:', isInProgress)

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Combined Banner - single sticky header with progress + session state */}
      {(() => {
        // Determine current session state
        const isCreating = isPanelOpen && activeComponent
        const activeLabel = activeComponent ? COMPONENT_LABELS[activeComponent] || activeComponent : null
        const allComplete = !nextIncompleteComponent || completedCount === 5
        const isActiveRefine = isRefining && refiningComponent
        const isActiveRevise = !isRefining && isRevising && revisingComponent

        // Determine color scheme based on state
        let bannerBg = 'bg-white'
        let bannerBorder = 'border-slate-200'
        let accentColor = 'text-indigo-600'
        let accentBg = 'bg-indigo-100'
        let subtitleColor = 'text-slate-500'
        let ctaBg = 'bg-indigo-500 hover:bg-indigo-600'

        if (allComplete) {
          bannerBg = 'bg-emerald-50/50'; bannerBorder = 'border-emerald-200'
          accentColor = 'text-emerald-600'; accentBg = 'bg-emerald-100'
          subtitleColor = 'text-emerald-600'; ctaBg = 'bg-emerald-500 hover:bg-emerald-600'
        } else if (isActiveRefine || isActiveRevise) {
          bannerBg = 'bg-amber-50/50'; bannerBorder = 'border-amber-200'
          accentColor = 'text-amber-600'; accentBg = 'bg-amber-100'
          subtitleColor = 'text-amber-600'; ctaBg = 'bg-amber-500 hover:bg-amber-600'
        } else if (isCreating) {
          bannerBg = 'bg-emerald-50/50'; bannerBorder = 'border-emerald-200'
          accentColor = 'text-emerald-600'; accentBg = 'bg-emerald-100'
          subtitleColor = 'text-emerald-600'; ctaBg = 'bg-emerald-500 hover:bg-emerald-600'
        } else if (isInProgress) {
          bannerBg = 'bg-amber-50/50'; bannerBorder = 'border-amber-200'
          accentColor = 'text-amber-600'; accentBg = 'bg-amber-100'
          subtitleColor = 'text-amber-600'; ctaBg = 'bg-amber-500 hover:bg-amber-600'
        }

        // Determine subtitle
        let subtitle = ''
        if (isActiveRefine) {
          subtitle = `Refining ${COMPONENT_LABELS[refiningComponent!] || refiningComponent}...`
        } else if (isActiveRevise) {
          subtitle = `Revising ${COMPONENT_LABELS[revisingComponent!] || revisingComponent}`
        } else if (isCreating && activeLabel) {
          subtitle = `Creating ${activeLabel} with Strategy Copilot`
        } else if (allComplete) {
          subtitle = 'Review for coherence or refine individual components'
        } else if (isInProgress && nextComponentLabel) {
          subtitle = `Continue where you left off: ${nextComponentLabel}`
        } else if (nextComponentLabel) {
          subtitle = `Next up: ${nextComponentLabel}`
        }

        // Determine primary CTA (null when panel is already open)
        let ctaLabel = ''
        let ctaAction: (() => void) | null = null
        let ctaIcon: 'play' | 'arrow' | 'check' | null = null

        if (!isActiveRefine && !isActiveRevise && !isCreating) {
          if (allComplete) {
            ctaLabel = 'Review Coherence'; ctaAction = onOpenCopilot; ctaIcon = 'check'
          } else if (isInProgress && nextIncompleteComponent) {
            ctaLabel = 'Resume Session'; ctaAction = () => onRevise(nextIncompleteComponent); ctaIcon = 'play'
          } else if (nextIncompleteComponent) {
            ctaLabel = 'Start Next'; ctaAction = () => onRevise(nextIncompleteComponent); ctaIcon = 'arrow'
          }
        }

        return (
          <div className={`sticky top-0 z-10 ${bannerBg} border-b ${bannerBorder} px-4 lg:px-8 py-3`}>
            <div className="max-w-6xl mx-auto flex items-center justify-between">
              {/* Left: Icon + Title + Progress dots + Subtitle */}
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-full ${accentBg} flex items-center justify-center flex-shrink-0`}>
                  {(isActiveRefine || isActiveRevise || isCreating) ? (
                    <svg className={`w-5 h-5 ${accentColor} animate-pulse`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                    </svg>
                  ) : allComplete ? (
                    <svg className={`w-5 h-5 ${accentColor}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  ) : (
                    <svg className={`w-5 h-5 ${accentColor}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-bold text-slate-800">
                      {allComplete ? 'Foundation Complete' : 'Foundation'}
                    </p>
                    <span className="text-xs font-medium text-slate-400">{completedCount}/5</span>
                    {/* Progress dots */}
                    <div className="flex items-center gap-1 ml-1">
                      {COMPONENT_ORDER.map(comp => {
                        const status = getEffectiveStatus(comp, content[CONTENT_KEYS[comp]])
                        return (
                          <div
                            key={comp}
                            className={`w-2 h-2 rounded-full transition-colors ${
                              status === 'completed' ? 'bg-emerald-500'
                              : status === 'in_progress' ? 'bg-amber-400'
                              : 'bg-slate-300'
                            }`}
                            title={COMPONENT_LABELS[comp]}
                          />
                        )
                      })}
                    </div>
                  </div>
                  {subtitle && (
                    <p className={`text-sm ${subtitleColor}`}>{subtitle}</p>
                  )}
                </div>
              </div>

              {/* Right: Secondary actions + Primary CTA */}
              <div className="flex items-center gap-2">
                {expertParsedData && onViewAnswers && (
                  <button
                    onClick={onViewAnswers}
                    className="px-3 py-2 text-sm font-medium text-indigo-600 hover:text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors flex items-center gap-1.5"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    View Answers
                  </button>
                )}
                {ctaAction && ctaLabel && (
                  <button
                    onClick={ctaAction}
                    className={`px-4 py-2 text-sm font-semibold text-white ${ctaBg} rounded-lg transition-colors flex items-center gap-2`}
                  >
                    {ctaIcon === 'play' && (
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    )}
                    {ctaIcon === 'arrow' && (
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                      </svg>
                    )}
                    {ctaIcon === 'check' && (
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    )}
                    {ctaLabel}
                  </button>
                )}
              </div>
            </div>
          </div>
        )
      })()}

      {/* Main Content */}
      <div className="max-w-6xl mx-auto p-6 lg:p-8">
        {/* By end of 202X Header — above the grid */}
        <div className="bg-gradient-to-r from-indigo-50 to-purple-50 rounded-xl p-4 border border-indigo-100 mb-6">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-slate-600">By the end of</span>
            {isEditingYear ? (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={yearInput}
                  onChange={(e) => setYearInput(e.target.value)}
                  className="w-20 px-2 py-1 text-sm font-bold text-indigo-700 bg-white border border-indigo-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="202X"
                  autoFocus
                />
                <button
                  onClick={handleYearSave}
                  className="px-2 py-1 text-xs font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700"
                >
                  Save
                </button>
                <button
                  onClick={() => {
                    setYearInput(targetYear)
                    setIsEditingYear(false)
                  }}
                  className="px-2 py-1 text-xs font-medium text-slate-600 hover:text-slate-800"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                onClick={() => setIsEditingYear(true)}
                className="flex items-center gap-1 px-2 py-1 text-sm font-bold text-indigo-700 bg-white rounded-lg border border-indigo-200 hover:border-indigo-400 transition-colors"
              >
                {targetYear || '202X'}
                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                </svg>
              </button>
            )}
          </div>
        </div>

        {/* Two Column Layout — equalized cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {/* Left Column: Who We Are + Purpose */}
          <div className="space-y-6">
            <FoundationCard
              title="1. Who We Are"
              content={content.whoWeAre}
              status={getEffectiveStatus('who-we-are', content.whoWeAre)}
              component="who-we-are"
              onRevise={onRevise}
              onAIRefine={onAIRefine}
              onRegenerate={onRegenerate}
              onSave={onEditComponent}
              onSaveAsVersion={onSaveAsVersion}
              onDeleteVersion={onDeleteVersion}
              versions={getComponentVersions('whoWeAre')}
              isExpertGenerated={isExpertGenerated}
              className="min-h-[200px]"
            />
            <FoundationCard
              title="2. Purpose"
              content={content.purpose}
              status={getEffectiveStatus('purpose', content.purpose)}
              component="purpose"
              onRevise={onRevise}
              onAIRefine={onAIRefine}
              onRegenerate={onRegenerate}
              onSave={onEditComponent}
              onSaveAsVersion={onSaveAsVersion}
              onDeleteVersion={onDeleteVersion}
              versions={getComponentVersions('purpose')}
              isExpertGenerated={isExpertGenerated}
              className="min-h-[200px]"
            />
          </div>

          {/* Right Column: Winning Aspiration + North Star */}
          <div className="space-y-6">
            <FoundationCard
              title="3. Winning Aspiration"
              content={content.winningAspiration}
              status={getEffectiveStatus('winning-aspiration', content.winningAspiration)}
              component="winning-aspiration"
              onRevise={onRevise}
              onAIRefine={onAIRefine}
              onRegenerate={onRegenerate}
              onSave={onEditComponent}
              onSaveAsVersion={onSaveAsVersion}
              onDeleteVersion={onDeleteVersion}
              versions={getComponentVersions('winningAspiration')}
              isExpertGenerated={isExpertGenerated}
              className="min-h-[200px]"
            />
            <FoundationCard
              title="4. North Star"
              content={content.northStar}
              status={getEffectiveStatus('north-star', content.northStar)}
              component="north-star"
              onRevise={onRevise}
              onAIRefine={onAIRefine}
              onRegenerate={onRegenerate}
              onSave={onEditComponent}
              onSaveAsVersion={onSaveAsVersion}
              onDeleteVersion={onDeleteVersion}
              versions={getComponentVersions('northStar')}
              isExpertGenerated={isExpertGenerated}
              className="min-h-[200px]"
            />
          </div>
        </div>

        {/* Full Width: Core Values */}
        {/* FIX: Use effective status for core values (accounts for refining state) */}
        {(() => {
          const coreValuesStatus = getEffectiveStatus('core-values', content.coreValues)
          return (
        <div className={`group bg-white rounded-xl border-2 ${coreValuesStatus === 'completed' ? 'border-emerald-200' : coreValuesStatus === 'in_progress' ? 'border-indigo-200' : 'border-slate-200'} p-6 mb-8`}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest">5. Core Values</h3>
            <div className="flex items-center gap-2">
              {coreValues.length > 0 && !isEditingCoreValues && (
                <button
                  onClick={toggleAllValues}
                  className="px-3 py-1 text-xs font-medium text-indigo-600 hover:text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors"
                >
                  {allExpanded ? 'Collapse All' : 'Expand All'}
                </button>
              )}
              {/* Hover-to-reveal: hidden by default on desktop, visible on hover. Always visible on mobile. */}
              {coreValuesStatus === 'completed' && !isEditingCoreValues && (
                <button
                  onClick={() => {
                    setEditedCoreValues(content.coreValues)
                    setIsEditingCoreValues(true)
                  }}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-all duration-200 opacity-100 lg:opacity-0 lg:group-hover:opacity-100"
                  title="Edit this component"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                  </svg>
                </button>
              )}
            </div>
          </div>

          {/* Core Values - Edit mode or Display mode */}
          {isEditingCoreValues ? (
            <div className="mb-4">
              <textarea
                value={editedCoreValues}
                onChange={(e) => {
                  setEditedCoreValues(e.target.value)
                  e.target.style.height = 'auto'
                  e.target.style.height = e.target.scrollHeight + 'px'
                }}
                ref={(el) => {
                  if (el) {
                    el.style.height = 'auto'
                    el.style.height = el.scrollHeight + 'px'
                    el.focus()
                  }
                }}
                onKeyDown={handleCoreValuesKeyDown}
                className="w-full p-3 border border-slate-300 rounded-lg text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent min-h-[200px] resize-none overflow-hidden"
                placeholder="Value 1: Excellence&#10;- Behavior 1&#10;- Behavior 2&#10;&#10;Value 2: Innovation&#10;- Behavior 1..."
              />
              <div className="flex items-center justify-between mt-3">
                <p className="text-[10px] text-slate-400">
                  <span className="inline-flex items-center px-1 py-0.5 bg-slate-100 rounded text-slate-500 font-mono mr-1">Esc</span>
                  to cancel
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={handleCoreValuesCancel}
                    className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleCoreValuesSave}
                    className="px-3 py-1.5 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors flex items-center gap-1"
                  >
                    Save
                    <span className="flex items-center px-1 py-0.5 bg-indigo-500 rounded text-[9px] font-mono">
                      ⌘↵
                    </span>
                  </button>
                  {/* Issue #14: Save as Version button */}
                  {onSaveAsVersion && (
                    <button
                      onClick={() => {
                        onSaveAsVersion('core-values', editedCoreValues)
                        setIsEditingCoreValues(false)
                      }}
                      className="px-3 py-1.5 text-xs font-medium text-purple-600 bg-purple-50 hover:bg-purple-100 border border-purple-200 rounded-lg transition-colors"
                      title="Save as a new version"
                    >
                      Save as Version
                    </button>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <>
              {/* Core Values Grid with Expansion */}
              {coreValues.length > 0 ? (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                  {coreValues.map((value, index) => (
                    <div key={index} className="bg-slate-50 rounded-lg p-3">
                      <span className="font-semibold text-slate-800 text-sm">{value.name}</span>
                      {expandedValues[index] && value.behaviors.length > 0 && (
                        <ul className="mt-2 space-y-1 text-xs text-slate-600 border-t border-slate-200 pt-2">
                          {value.behaviors.map((behavior, i) => (
                            <li key={i} className="flex items-start gap-1">
                              <span className="text-slate-400">-</span>
                              <span>{behavior}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-400 italic mb-4 min-h-[60px]">
                  {content.coreValues || 'Core values will appear here after completion...'}
                </p>
              )}
            </>
          )}

          {/* Footer - hidden when editing */}
          {!isEditingCoreValues && (
            <div className="flex items-center justify-between pt-4 border-t border-slate-100">
              <StatusBadge status={coreValuesStatus} />
              {/* Hover-to-reveal: hidden by default on desktop, visible on hover. Always visible on mobile. */}
              {coreValuesStatus === 'completed' && (
                <div className="opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity duration-200">
                  <ActionPills component="core-values" onRevise={onRevise} onAIRefine={onAIRefine} onRegenerate={onRegenerate} isExpertGenerated={isExpertGenerated} />
                </div>
              )}
            </div>
          )}
        </div>
          )
        })()}

        </div>

      {/* FIX: Floating Strategy Copilot Button - Compact sparkle that expands on hover */}
      {/* Issue #18: Show context-aware label matching banner state */}
      {/* Hide when panel is open to avoid visual clutter */}
      {!isPanelOpen && (() => {
        // Issue #18: Match floating button to banner behavior
        const floatingLabel = nextIncompleteComponent
          ? (isInProgress ? 'Resume Session' : `Start ${nextComponentLabel}`)
          : 'Strategy Copilot'
        const floatingAction = nextIncompleteComponent
          ? () => onRevise(nextIncompleteComponent)
          : onOpenCopilot

        return (
          <button
            onClick={floatingAction}
            className="group fixed right-0 top-1/2 -translate-y-1/2 z-50 bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-semibold rounded-l-xl shadow-lg shadow-indigo-200 hover:shadow-xl transition-all duration-300 ease-out flex items-center overflow-hidden"
          >
            <div className="flex items-center gap-2 px-3 py-3 group-hover:px-4">
              <svg className="w-5 h-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
              </svg>
              <span className="text-sm tracking-wide whitespace-nowrap max-w-0 group-hover:max-w-[200px] overflow-hidden transition-all duration-300 ease-out opacity-0 group-hover:opacity-100">
                {floatingLabel}
              </span>
            </div>
          </button>
        )
      })()}
    </div>
  )
}
