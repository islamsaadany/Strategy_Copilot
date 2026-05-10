'use client'

import { useState, useEffect, useRef } from 'react'

interface Feature {
  id: string
  name: string
  description: string
  category: 'Foundation' | 'Analysis' | 'Strategy' | 'Settings' | 'UI' | 'Chat' | 'Export' | 'Admin' | string
  dateCreated: string
  filesModified: string[]
  tested: boolean
  status: 'Working' | 'Bug Found' | 'Needs Refinement' | 'Not Tested'
  notes: string
  bugs?: { id: string; title: string; status: string }[]
  isDynamic?: boolean // True for auto-created features from resolved bugs/enhancements/ideas
  sourceType?: string // For dynamic features: 'BUG' | 'ENHANCEMENT' | 'IDEA'
  sourceId?: string   // For dynamic features: the original feedback ID
}

interface FeatureTestingState {
  id: string
  tested: boolean
  status: string
  notes: string | null
  bugs?: { id: string; title: string; status: string }[]
}

interface FeatureHistoryEntry {
  id: string
  featureId: string
  action: string
  fromStatus: string | null
  toStatus: string | null
  details: string | null
  bugId: string | null
  changedBy: string | null
  createdAt: string
}

// Dynamic features are auto-created when standalone bugs/enhancements/ideas are resolved
interface DynamicFeature {
  id: string
  name: string
  description: string
  category: string
  dateCreated: string
  filesModified: string[]
  tested: boolean
  status: string
  notes: string | null
  sourceType: string // 'BUG' | 'ENHANCEMENT' | 'IDEA'
  sourceId: string
  isDynamic: true
}

// History Popup Component
function HistoryPopup({
  isOpen,
  featureId,
  featureName,
  onClose,
  anchorRect
}: {
  isOpen: boolean
  featureId: string
  featureName: string
  onClose: () => void
  anchorRect: DOMRect | null
}) {
  const [history, setHistory] = useState<FeatureHistoryEntry[]>([])
  const [loading, setLoading] = useState(true)
  const popupRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (isOpen && featureId) {
      setLoading(true)
      fetch(`/api/admin/features-testing/history?featureId=${featureId}`)
        .then(res => res.json())
        .then(data => {
          if (data.success) {
            setHistory(data.data || [])
          }
        })
        .catch(err => console.error('Failed to fetch history:', err))
        .finally(() => setLoading(false))
    }
  }, [isOpen, featureId])

  // Close on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (popupRef.current && !popupRef.current.contains(e.target as Node)) {
        onClose()
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isOpen, onClose])

  if (!isOpen) return null

  const getActionLabel = (action: string) => {
    switch (action) {
      case 'status_changed': return 'Status Changed'
      case 'bug_created': return 'Bug Created'
      case 'bug_resolved': return 'Bug Resolved'
      default: return action
    }
  }

  const getActionColor = (action: string) => {
    switch (action) {
      case 'status_changed': return 'bg-blue-100 text-blue-700'
      case 'bug_created': return 'bg-red-100 text-red-700'
      case 'bug_resolved': return 'bg-green-100 text-green-700'
      default: return 'bg-gray-100 text-gray-700'
    }
  }

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr)
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  return (
    <div
      ref={popupRef}
      className="fixed z-50 bg-white rounded-lg shadow-xl border border-gray-200 w-80 max-h-96 overflow-hidden"
      style={{
        top: anchorRect ? anchorRect.bottom + 8 : '50%',
        left: anchorRect ? Math.min(anchorRect.left, window.innerWidth - 340) : '50%',
        transform: anchorRect ? 'none' : 'translate(-50%, -50%)'
      }}
    >
      {/* Header */}
      <div className="px-4 py-3 border-b border-gray-200 bg-gray-50 flex items-center justify-between">
        <div>
          <h4 className="text-sm font-semibold text-gray-900">History</h4>
          <p className="text-xs text-gray-500 truncate max-w-[200px]">{featureName}</p>
        </div>
        <button
          onClick={onClose}
          className="p-1 text-gray-400 hover:text-gray-600 rounded"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* Content */}
      <div className="max-h-72 overflow-y-auto">
        {loading ? (
          <div className="p-4 text-center text-sm text-gray-500">Loading...</div>
        ) : history.length === 0 ? (
          <div className="p-4 text-center text-sm text-gray-500">No history yet</div>
        ) : (
          <div className="divide-y divide-gray-100">
            {history.map(entry => (
              <div key={entry.id} className="p-3">
                <div className="flex items-center justify-between mb-1">
                  <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${getActionColor(entry.action)}`}>
                    {getActionLabel(entry.action)}
                  </span>
                  <span className="text-[10px] text-gray-400">{formatDate(entry.createdAt)}</span>
                </div>
                {entry.fromStatus && entry.toStatus && (
                  <div className="text-xs text-gray-600 mb-1">
                    {entry.fromStatus} → {entry.toStatus}
                  </div>
                )}
                {entry.details && (
                  <p className="text-xs text-gray-500 line-clamp-2">{entry.details}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

// Bug Description Modal Component with Screenshot Support
function BugDescriptionModal({
  isOpen,
  featureName,
  onSubmit,
  onCancel
}: {
  isOpen: boolean
  featureName: string
  onSubmit: (description: string, screenshots?: string[]) => void
  onCancel: () => void
}) {
  const [description, setDescription] = useState('')
  const [screenshots, setScreenshots] = useState<string[]>([])
  const fileInputRef = useRef<HTMLInputElement>(null)
  const modalId = 'bug-modal'

  // Handle paste from clipboard (only when this specific modal is open)
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      if (!isOpen) return
      // Check if the active element is within this modal
      const activeElement = document.activeElement
      const modalElement = document.getElementById(modalId)
      if (!modalElement?.contains(activeElement)) return

      const items = e.clipboardData?.items
      if (!items) return

      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile()
          if (file) {
            convertFileToBase64(file)
          }
          break
        }
      }
    }

    document.addEventListener('paste', handlePaste)
    return () => document.removeEventListener('paste', handlePaste)
  }, [isOpen])

  const convertFileToBase64 = (file: File) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      const base64 = e.target?.result as string
      setScreenshots(prev => [...prev, base64])
    }
    reader.readAsDataURL(file)
  }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files) {
      Array.from(files).forEach(file => convertFileToBase64(file))
    }
    // Reset input so same file can be selected again
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleRemoveScreenshot = (index: number) => {
    setScreenshots(prev => prev.filter((_, i) => i !== index))
  }

  const handleSubmit = () => {
    if (description.trim()) {
      onSubmit(description, screenshots.length > 0 ? screenshots : undefined)
      setDescription('')
      setScreenshots([])
    }
  }

  const handleCancel = () => {
    setDescription('')
    setScreenshots([])
    onCancel()
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div id={modalId} className="bg-white rounded-xl p-6 max-w-lg w-full mx-4 shadow-xl max-h-[90vh] overflow-y-auto">
        <h3 className="text-lg font-semibold text-gray-900 mb-2">Bug Found in: {featureName}</h3>
        <p className="text-sm text-gray-600 mb-4">
          Describe the bug so Claude can fix it. This will create a bug report in the Bugs tab.
        </p>

        {/* Description */}
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Describe what's broken, expected behavior, and how to reproduce..."
          className="w-full h-32 p-3 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
          autoFocus
        />

        {/* Screenshots Section */}
        <div className="mt-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Screenshots (optional)
          </label>

          {/* Display existing screenshots */}
          {screenshots.length > 0 && (
            <div className="flex flex-wrap gap-3 mb-3">
              {screenshots.map((screenshot, index) => (
                <div key={index} className="relative group">
                  <img
                    src={screenshot}
                    alt={`Bug screenshot ${index + 1}`}
                    className="h-20 w-auto rounded-lg border border-gray-200 object-cover"
                  />
                  <button
                    onClick={() => handleRemoveScreenshot(index)}
                    className="absolute -top-2 -right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600 opacity-0 group-hover:opacity-100 transition-opacity"
                    title="Remove screenshot"
                  >
                    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Upload controls */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-3 py-1.5 text-xs border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              {screenshots.length > 0 ? 'Add More' : 'Upload Image'}
            </button>
            <span className="text-xs text-gray-500">or paste from clipboard (Ctrl+V)</span>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleFileUpload}
              className="hidden"
            />
          </div>
          {screenshots.length > 0 && (
            <p className="text-xs text-gray-500 mt-2">{screenshots.length} screenshot{screenshots.length !== 1 ? 's' : ''} attached</p>
          )}
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3 mt-4">
          <button
            onClick={handleCancel}
            className="px-4 py-2 text-sm font-medium text-gray-600 hover:text-gray-800"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={!description.trim()}
            className="px-4 py-2 text-sm font-medium bg-red-500 text-white rounded-lg hover:bg-red-600 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Create Bug Report
          </button>
        </div>
      </div>
    </div>
  )
}

// Refinement Modal Component with Screenshot Support (similar to Bug Modal but for enhancements)
function RefinementModal({
  isOpen,
  featureName,
  featureId,
  onSubmit,
  onCancel
}: {
  isOpen: boolean
  featureName: string
  featureId: string
  onSubmit: (description: string, screenshots?: string[]) => void
  onCancel: () => void
}) {
  const [description, setDescription] = useState('')
  const [screenshots, setScreenshots] = useState<string[]>([])
  const [isSubmitting, setIsSubmitting] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const modalId = 'refinement-modal'

  // Handle paste from clipboard (only when this specific modal is open)
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      if (!isOpen) return
      // Check if the active element is within this modal
      const activeElement = document.activeElement
      const modalElement = document.getElementById(modalId)
      if (!modalElement?.contains(activeElement)) return

      const items = e.clipboardData?.items
      if (!items) return

      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile()
          if (file) {
            convertFileToBase64(file)
          }
          break
        }
      }
    }

    document.addEventListener('paste', handlePaste)
    return () => document.removeEventListener('paste', handlePaste)
  }, [isOpen])

  const convertFileToBase64 = (file: File) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      const base64 = e.target?.result as string
      setScreenshots(prev => [...prev, base64])
    }
    reader.readAsDataURL(file)
  }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files) {
      Array.from(files).forEach(file => convertFileToBase64(file))
    }
    // Reset input so same file can be selected again
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleRemoveScreenshot = (index: number) => {
    setScreenshots(prev => prev.filter((_, i) => i !== index))
  }

  const handleSubmit = async () => {
    if (description.trim() && !isSubmitting) {
      setIsSubmitting(true)
      try {
        // Create enhancement via feedback API
        const response = await fetch('/api/feedback', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type: 'ENHANCEMENT',
            title: `Refinement needed: ${featureName}`,
            description: description.trim(),
            page: '/admin/features-log',
            screenshots: screenshots.length > 0 ? screenshots : [],
            featureId: featureId
          })
        })

        if (response.ok) {
          onSubmit(description, screenshots.length > 0 ? screenshots : undefined)
        } else {
          console.error('Failed to create enhancement')
        }
      } catch (error) {
        console.error('Error creating enhancement:', error)
      } finally {
        setIsSubmitting(false)
        setDescription('')
        setScreenshots([])
      }
    }
  }

  const handleCancel = () => {
    setDescription('')
    setScreenshots([])
    onCancel()
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div id={modalId} className="bg-white rounded-xl p-6 max-w-lg w-full mx-4 shadow-xl max-h-[90vh] overflow-y-auto">
        <h3 className="text-lg font-semibold text-gray-900 mb-2">Refinement Needed: {featureName}</h3>
        <p className="text-sm text-gray-600 mb-4">
          Describe what needs to be refined or improved. This will create an enhancement request in the Enhancements tab.
        </p>

        {/* Description */}
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Describe what needs improvement, expected behavior, and any specific changes..."
          className="w-full h-32 p-3 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent"
          autoFocus
        />

        {/* Screenshots Section */}
        <div className="mt-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Screenshots (optional)
          </label>

          {/* Display existing screenshots */}
          {screenshots.length > 0 && (
            <div className="flex flex-wrap gap-3 mb-3">
              {screenshots.map((screenshot, index) => (
                <div key={index} className="relative group">
                  <img
                    src={screenshot}
                    alt={`Refinement screenshot ${index + 1}`}
                    className="h-20 w-auto rounded-lg border border-gray-200 object-cover"
                  />
                  <button
                    onClick={() => handleRemoveScreenshot(index)}
                    className="absolute -top-2 -right-2 p-1 bg-amber-500 text-white rounded-full hover:bg-amber-600 opacity-0 group-hover:opacity-100 transition-opacity"
                    title="Remove screenshot"
                  >
                    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Upload controls */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-3 py-1.5 text-xs border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              {screenshots.length > 0 ? 'Add More' : 'Upload Image'}
            </button>
            <span className="text-xs text-gray-500">or paste from clipboard (Ctrl+V)</span>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleFileUpload}
              className="hidden"
            />
          </div>
          {screenshots.length > 0 && (
            <p className="text-xs text-gray-500 mt-2">{screenshots.length} screenshot{screenshots.length !== 1 ? 's' : ''} attached</p>
          )}
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3 mt-4">
          <button
            onClick={handleCancel}
            className="px-4 py-2 text-sm font-medium text-gray-600 hover:text-gray-800"
            disabled={isSubmitting}
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={!description.trim() || isSubmitting}
            className="px-4 py-2 text-sm font-medium bg-amber-500 text-white rounded-lg hover:bg-amber-600 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? 'Creating...' : 'Create Enhancement Request'}
          </button>
        </div>
      </div>
    </div>
  )
}

// Initial features data - add new features here when implementing
const INITIAL_FEATURES: Feature[] = [
  // Unified Foundation Chat (May 2026) - TEST THIS!
  {
    id: 'unified-foundation-chat',
    name: 'Unified Foundation Chat (replaces Guided/Consultant tracks)',
    description: `Replaced the two-track Foundation UX (Guided vs Consultant) with a single unified chat experience. Roads visible inside the chat are gated by the user's plan tier (Self-Serve vs Internal Consultant).

TEST CASES:
1. SELF-SERVE TIER:
   - Set a test user's plan tier to Self-Serve in /admin/users
   - Open Foundation in a project as that user
   - Should see chat greeting + AnswerQuestionsRoad mounted directly (no road picker)
   - Walk through all 5 elements one by one (existing guided session UX, just embedded in chat)
   - On completion, an iteration v1 should be committed and appear on the right-side panel

2. INTERNAL CONSULTANT TIER:
   - Set the user's plan tier to Internal Consultant
   - Open Foundation
   - Should see road picker chips: Answer questions / Upload my data / Download template / Import finished work
   - Pick "Upload my data" → drop interview docs → AI synthesizes → v1 committed
   - Pick "Download template" → existing template + upload pipeline → v1
   - Pick "Import finished work" → drop a finished Foundation doc → AI parses → v1

3. POST-V1 REFINEMENT:
   - After v1 exists, type a refinement request in the chat input (e.g. "make Purpose punchier")
   - AI proposes v(N+1) as a card showing all 5 elements with "Changed" tags
   - Click "Apply this revision" → v(N+1) committed → right-side panel updates
   - Click "Discard" → no version created, system message confirms

4. CHAT HISTORY PERSISTENCE:
   - Refresh mid-flow — chat history should rehydrate from PhaseChatMessage table
   - Messages from the previous session should still be visible

5. COHERENCE REVIEW:
   - Click "Run coherence review" on the right panel — both tiers should be able to access this
   - Modal opens with the active version; existing flow

6. CONTINUE TO ANALYSIS:
   - "Continue to Analysis" button enabled only after v1 exists
   - Opens FoundationCelebration → routes to /analysis`,
    category: 'Foundation',
    dateCreated: '2026-05-06',
    filesModified: [
      'components/phases/foundation/FoundationPage.tsx',
      'components/foundation/FoundationChat.tsx',
      'components/foundation/FoundationProposalCard.tsx',
      'components/foundation/roads/AnswerQuestionsRoad.tsx',
      'components/foundation/roads/UploadRawRoad.tsx',
      'components/foundation/roads/TemplateRoad.tsx',
      'components/foundation/roads/ImportFinishedRoad.tsx',
      'components/foundation/index.ts',
      'app/api/foundation/refine-preview/route.ts',
      'app/api/foundation/commit-version/route.ts',
      'app/api/foundation/import/route.ts',
      'lib/chat/foundationRoadConfig.ts',
    ],
    tested: false,
    status: 'Not Tested',
    notes: '',
  },
  // Chat shell primitives + plan tier scaffolding (May 2026)
  {
    id: 'chat-shell-primitive',
    name: 'ChatShell + plan-tier gating + phase-chat persistence',
    description: `Cross-cutting infrastructure for the unified chat experience. Built once for Foundation, reused across Analysis/Strategy/Plans in subsequent ships.

TEST CASES:
1. PLAN TIER ADMIN TOGGLE:
   - In /admin/users, change a user's Plan from Self-Serve to Internal Consultant
   - Verify the change persists and appears in the user's session on next login
   - Verify Foundation chat shows different roads based on the tier

2. CHAT MESSAGE PERSISTENCE:
   - Verify messages persist via /api/phase-chat/[projectId]/FOUNDATION
   - Cross-session: log out and back in — chat history should still load
   - Test with multiple projects — chat history should be scoped per project per phase

3. APPROVAL-GATED VERSIONING:
   - Verify that ONLY explicit user approval (per-element approve in answer-questions road, or single-package approve in upload roads, or Apply v(N+1) in refinement) creates a FoundationIteration row in the DB
   - Refinement preview (refine-preview API) should NOT write to the database`,
    category: 'Foundation',
    dateCreated: '2026-05-06',
    filesModified: [
      'prisma/schema.prisma',
      'lib/auth/auth.ts',
      'lib/hooks/usePlanTier.ts',
      'lib/chat/types.ts',
      'lib/chat/foundationRoadConfig.ts',
      'components/chat/ChatShell.tsx',
      'components/chat/MessageBubble.tsx',
      'components/chat/RoadPicker.tsx',
      'components/chat/ApproveGate.tsx',
      'app/api/phase-chat/[projectId]/[phase]/route.ts',
      'app/api/admin/users/[id]/plan-tier/route.ts',
      'app/admin/users/page.tsx',
    ],
    tested: false,
    status: 'Not Tested',
    notes: '',
  },
  // Foundation Flow UX Improvements Phase 2 (February 2026) - TEST THIS!
  {
    id: 'foundation-flow-ux-phase2',
    name: 'Foundation Flow UX Improvements - Phase 2',
    description: `Continuation of Foundation guided session improvements.

TEST CASES:
1. SESSION IN-PROGRESS BANNER:
   - Start a guided session on any component, answer at least 1 question
   - Click "Continue Later" to exit
   - Verify banner appears at top of Foundation page
   - Banner should show which component(s) are in progress
   - Click "Resume Session" → should open the in-progress component

2. COMPONENT STATUS INDICATORS:
   - Open guided session modal
   - Verify row of 5 numbered circles appears at top (1-2-3-4-5)
   - Current component should be highlighted with indigo ring
   - Completed components should show green checkmark
   - In-progress components should be amber
   - Not started components should be gray
   - Hover over each for tooltip showing component name and status

3. FOUNDATION COHERENCE REVIEW:
   - Complete all 5 Foundation components via guided session
   - When finishing Core Values (last component), should see "Review Foundation Coherence?" modal
   - Option 1: Click "Review Foundation Coherence" → AI analyzes all 5 components
   - Should show: Score (1-10), Summary, Strengths, Gaps, Suggestions
   - Click "Complete Foundation" → shows celebration
   - Option 2: Click "Skip Review & Complete" → goes directly to celebration

4. AUTO-COLLAPSE LEFT PANEL:
   - Open guided session modal
   - Sidebar should automatically collapse
   - Close modal → sidebar should restore to previous state
   - If sidebar was already collapsed, it should stay collapsed`,
    category: 'Foundation',
    dateCreated: '2026-02-03',
    filesModified: [
      'components/phases/foundation/FoundationPage.tsx',
      'components/copilot/GuidedSessionPanel.tsx',
      'components/layout/ProjectLayout.tsx',
      'components/foundation/FoundationCoherenceReview.tsx',
      'app/api/foundation/coherence-review/route.ts'
    ],
    tested: false,
    status: 'Not Tested',
    notes: ''
  },
  // Foundation Flow UX Improvements Phase 1 (February 2026) - TEST THIS!
  {
    id: 'foundation-flow-ux-phase1',
    name: 'Foundation Flow UX Improvements - Phase 1',
    description: `Major UX improvements to the Foundation guided session modal.

TEST CASES:
1. SLIDING ANIMATION:
   - Click "Guide Me" on any Foundation component
   - Modal should slide in smoothly from the right (not appear suddenly)

2. THINKING DOTS SCROLL:
   - Answer a question and wait
   - When thinking dots appear, chat should auto-scroll to keep them visible

3. BRIEF ANSWER POPUP:
   - Type a very short answer (less than 15 characters)
   - Press Enter → should show "Your answer seems brief" popup
   - Enter key = "Add More Detail" (stays in input)
   - "Continue Anyway" proceeds with short answer
   - Textarea should be disabled/dimmed while popup is visible

4. "LET'S BEGIN" BUTTON:
   - Open a fresh session (no prior progress)
   - Should show welcome message + tip, then "Let's Begin" button
   - Press Enter OR click button to start first question

5. CMD/CTRL+ENTER SHORTCUTS:
   - In Summary view: Cmd/Ctrl+Enter triggers "Generate"
   - In Review view: Cmd/Ctrl+Enter triggers "Regenerate"

6. SEGMENTED PROGRESS BAR:
   - Progress bar should show 7 separate segments (one per question)
   - Completed segments should be indigo, remaining should be gray

7. SMOOTH COMPONENT TRANSITIONS:
   - Complete one component and click "Continue to [Next]"
   - Should see "Moving to [Component]..." transition message
   - Should NOT feel like a page refresh

8. AUTO-SAVE TYPED INPUT:
   - Type in the answer textarea but don't submit
   - Close the modal (Continue Later)
   - Reopen the session → typed text should be restored`,
    category: 'Foundation',
    dateCreated: '2026-02-03',
    filesModified: [
      'components/copilot/GuidedSessionPanel.tsx'
    ],
    tested: false,
    status: 'Not Tested',
    notes: ''
  },
  // Auth Error Handling & Forgot Password (January 2026) - TEST THIS!
  {
    id: 'auth-error-handling-forgot-password',
    name: 'Auth Error Handling & Forgot Password Flow',
    description: `Improved login error handling with user-friendly messages and forgot password flow.

TEST CASES:
1. FORGOT PASSWORD - Happy Path:
   - Go to /login → click "Forgot password?"
   - Enter valid email → click "Send Reset Link"
   - Should show success message (always, even for non-existent emails)
   - Check email inbox for reset link

2. RESET PASSWORD - Happy Path:
   - Click reset link from email → should open /reset-password?token=xxx
   - Enter new password meeting requirements (8+ chars, uppercase, lowercase, number)
   - Green checkmarks should appear as requirements are met
   - Click "Reset Password" → should redirect to login with success message

3. RESET PASSWORD - Invalid/Expired Token:
   - Go to /reset-password?token=invalid123
   - Should show "link is invalid or has expired" error
   - "Request new reset link" button should link to /forgot-password

4. LOGIN ERROR - Wrong Password:
   - Enter valid email + wrong password
   - Should show: "The email or password you entered is incorrect." [AUTH_002]
   - Should show "Reset your password" link

5. LOGIN ERROR - Unverified Email:
   - Login with unverified email account
   - Should show: "Please verify your email before signing in." [AUTH_010]
   - Should show "Resend verification email" button
   - Button should send new verification email

6. LOGIN ERROR - Pending Approval:
   - Login with verified but not approved account
   - Should show: "Your account is awaiting approval..." [AUTH_011]
   - Should show "Report Issue to Platform Admin" button

7. ERROR REPORTING:
   - When any "Report Issue to Platform Admin" button appears
   - Click it → should show "Report sent" confirmation
   - SUPER_USER admins should receive email notification`,
    category: 'Admin',
    dateCreated: '2026-01-31',
    filesModified: [
      'app/(auth)/login/page.tsx',
      'app/(auth)/forgot-password/page.tsx',
      'app/(auth)/reset-password/page.tsx',
      'app/api/auth/forgot-password/route.ts',
      'app/api/auth/reset-password/route.ts',
      'app/api/feedback/report-error/route.ts',
      'lib/auth/email.ts'
    ],
    tested: false,
    status: 'Not Tested',
    notes: ''
  },
  // Foundation Settings Requirement (January 2026) - TEST THIS!
  {
    id: 'foundation-settings-requirement',
    name: 'Foundation Requires Settings Completion',
    description: 'Foundation page is blocked until all 7 "Who We Are" questions are answered in Settings. Shows a nice message with link to Settings.',
    category: 'Foundation',
    dateCreated: '2026-01-30',
    filesModified: [
      'components/phases/foundation/FoundationPage.tsx'
    ],
    tested: false,
    status: 'Not Tested',
    notes: ''
  },
  // Sticky F Logo Navigation (January 2026) - TEST THIS!
  {
    id: 'sticky-f-logo-home',
    name: 'Sticky F Logo - Home Navigation',
    description: 'The F logo in the sidebar and header is always visible and links to home. Works on all pages including project pages.',
    category: 'UI',
    dateCreated: '2026-01-30',
    filesModified: [
      'components/layout/ProjectLayout.tsx',
      'components/layout/Header.tsx'
    ],
    tested: false,
    status: 'Not Tested',
    notes: ''
  },
  // Feedback Button in Project Pages (January 2026) - TEST THIS!
  {
    id: 'feedback-in-project-pages',
    name: 'Feedback Button in Project Pages',
    description: 'Added Feedback (megaphone) button to the ProjectLayout sidebar. Allows submitting bugs/enhancements from within project pages.',
    category: 'UI',
    dateCreated: '2026-01-30',
    filesModified: [
      'components/layout/ProjectLayout.tsx',
      'components/feedback/FeedbackModal.tsx'
    ],
    tested: false,
    status: 'Not Tested',
    notes: ''
  },
  // Screenshot Bug Modal Feature (January 2026) - TEST THIS!
  {
    id: 'screenshot-bug-modal',
    name: 'Screenshot Paste in Bug Modal',
    description: 'Testing Log bug modal now supports screenshot paste (Ctrl+V) and file upload. Screenshots are stored with bug reports for visual context.',
    category: 'Admin',
    dateCreated: '2026-01-30',
    filesModified: [
      'app/admin/features-log/tabs/TestingLogTab.tsx',
      'app/api/admin/features-testing/create-bug/route.ts'
    ],
    tested: false,
    status: 'Not Tested',
    notes: ''
  },
  // Feature Workflow System (January 2026)
  {
    id: 'feature-workflow-system',
    name: 'Feature Testing Workflow with Bug Tracking',
    description: 'Complete workflow: Testing Log → Bug Found → Bugs Tab → Claude Fixes → Back to Testing. Includes history tracking and feature-bug linking.',
    category: 'Admin',
    dateCreated: '2026-01-30',
    filesModified: [
      'prisma/schema.prisma',
      'app/api/claude/features/route.ts',
      'app/api/admin/features-testing/migrate-bugs/route.ts'
    ],
    tested: false,
    status: 'Not Tested',
    notes: ''
  },
  // Feedback System (January 2026)
  {
    id: 'feedback-system',
    name: 'Bug & Feature Suggestion System',
    description: 'Users can submit bugs, enhancement requests, and new ideas via megaphone button. Super users manage submissions in Features Log tabs.',
    category: 'Admin',
    dateCreated: '2026-01-30',
    filesModified: [
      'prisma/schema.prisma',
      'components/feedback/FeedbackModal.tsx',
      'components/icons/MegaphoneIcon.tsx',
      'app/api/feedback/route.ts',
      'app/admin/features-log/page.tsx'
    ],
    tested: false,
    status: 'Not Tested',
    notes: ''
  },
  // Rich Text Editor for AI Instructions (January 2026)
  {
    id: 'ai-instructions-rich-editor',
    name: 'Rich Text Editor for AI Instructions',
    description: 'AI Instructions editor now uses Tiptap rich text editor. Users edit content like a document, AI converts to JSON structure on save.',
    category: 'Admin',
    dateCreated: '2026-01-30',
    filesModified: [
      'components/ui/RichTextEditor.tsx',
      'components/admin/AIInstructionEditor.tsx',
      'app/api/ai-instructions/convert/route.ts'
    ],
    tested: false,
    status: 'Not Tested',
    notes: ''
  },
  // AI Instructions Editable Feature (January 2026)
  {
    id: 'ai-instructions-editable',
    name: 'Editable AI Instructions with Version History',
    description: 'Super users can now edit AI instructions through the UI with version history, change notes, and sync to hardcoded files.',
    category: 'Admin',
    dateCreated: '2026-01-30',
    filesModified: [
      'prisma/schema.prisma',
      'app/api/ai-instructions/route.ts',
      'app/api/ai-instructions/[phase]/[component]/route.ts',
      'app/knowledge/ai-instructions/page.tsx',
      'components/admin/AIInstructionEditor.tsx'
    ],
    tested: false,
    status: 'Not Tested',
    notes: ''
  },
  // Chat Interaction Features (January 2026)
  {
    id: 'chat-help-system',
    name: 'Interactive Help System for Analysis Chat',
    description: 'Added "Help me understand" button to Macro/Micro analysis chats with industry-specific explanations.',
    category: 'Chat',
    dateCreated: '2026-01-30',
    filesModified: [
      'components/phases/analysis/MacroAnalysisTab.tsx',
      'components/phases/analysis/MicroAnalysisTab.tsx',
      'lib/data/expanded-explanations.ts'
    ],
    tested: false,
    status: 'Not Tested',
    notes: ''
  },
  {
    id: 'project-name-suggestion',
    name: 'Auto-suggest Project Name',
    description: 'Project creation now includes Company Name field and auto-suggests project name.',
    category: 'UI',
    dateCreated: '2026-01-30',
    filesModified: ['components/projects/CreateProjectWizard.tsx'],
    tested: false,
    status: 'Not Tested',
    notes: ''
  },
  {
    id: 'features-log-page',
    name: 'Features Log Page',
    description: 'Super user page to track all features with tested toggle, status, and notes.',
    category: 'Admin',
    dateCreated: '2026-01-30',
    filesModified: ['app/admin/features-log/page.tsx', 'CLAUDE.md'],
    tested: false,
    status: 'Not Tested',
    notes: ''
  },
  {
    id: 'user-profile-photo',
    name: 'User Profile Photo Support',
    description: 'Added ability to upload and display user profile photos.',
    category: 'Settings',
    dateCreated: '2026-01-29',
    filesModified: ['app/settings/page.tsx', 'app/api/user/upload-image/route.ts'],
    tested: false,
    status: 'Not Tested',
    notes: ''
  },
  // Micro/Macro AI Instructions Calibration (January 2026)
  {
    id: 'micro-macro-ai-instructions',
    name: 'Centralized Micro/Macro AI Instructions',
    description: 'Extracted hardcoded prompts from API routes to centralized instruction files. Added Micro (Porter\'s 5 Forces) and Macro (DESTEP) to AI Instructions page.',
    category: 'Admin',
    dateCreated: '2026-01-30',
    filesModified: [
      'lib/ai/prompts/instructions/micro.ts',
      'lib/ai/prompts/instructions/macro.ts',
      'app/api/analysis/micro/generate/route.ts',
      'app/api/analysis/macro/generate/route.ts',
      'app/knowledge/ai-instructions/page.tsx'
    ],
    tested: false,
    status: 'Not Tested',
    notes: ''
  },
  // Priority Setting for Super Users (January 2026)
  {
    id: 'feedback-priority-super-user',
    name: 'Priority Setting for Super Users in Feedback',
    description: 'Super users can now set priority (Low/Medium/High/Critical) when submitting feedback via the Feedback Modal. Other users do not see this field.',
    category: 'Admin',
    dateCreated: '2026-01-30',
    filesModified: [
      'components/feedback/FeedbackModal.tsx',
      'app/api/feedback/route.ts'
    ],
    tested: false,
    status: 'Not Tested',
    notes: ''
  },
  // KB Content for Micro/Macro Analysis (January 2026)
  {
    id: 'kb-micro-macro-content',
    name: 'Knowledge Hub: Micro & Macro Analysis Content',
    description: 'Added detailed KB content for Micro Analysis (Porter\'s 5 Forces) and Macro Analysis (DESTEP) to the Analysis Knowledge Hub page.',
    category: 'Analysis',
    dateCreated: '2026-01-30',
    filesModified: [
      'app/knowledge/analysis/page.tsx'
    ],
    tested: false,
    status: 'Not Tested',
    notes: ''
  },
  // Context-Aware Help Panel (January 2026)
  {
    id: 'help-panel-context-aware',
    name: 'Context-Aware Help Panel',
    description: 'Floating help button (?) at bottom-right that opens a slide-in panel with KB content relevant to the current phase. Includes summary view and expandable full content.',
    category: 'UI',
    dateCreated: '2026-01-30',
    filesModified: [
      'lib/knowledge/content.ts',
      'components/help/HelpPanel.tsx',
      'app/providers.tsx'
    ],
    tested: false,
    status: 'Not Tested',
    notes: ''
  },
  // Multiple Screenshots Support (January 2026)
  {
    id: 'multiple-screenshots-support',
    name: 'Multiple Screenshots in Feedback & Bug Reports',
    description: 'Both the Feedback Modal and Testing Log Bug Modal now support multiple screenshots. Users can upload multiple images or paste from clipboard repeatedly. All screenshots are stored with the submission.',
    category: 'Admin',
    dateCreated: '2026-01-30',
    filesModified: [
      'prisma/schema.prisma',
      'components/feedback/FeedbackModal.tsx',
      'app/api/feedback/route.ts',
      'app/api/admin/features-testing/create-bug/route.ts',
      'app/admin/features-log/tabs/TestingLogTab.tsx'
    ],
    tested: false,
    status: 'Not Tested',
    notes: ''
  },
  // Needs Refinement Modal (January 2026)
  {
    id: 'needs-refinement-modal',
    name: 'Needs Refinement Modal with Enhancement Creation',
    description: 'When selecting "Needs Refinement" status in Testing Log, a modal appears (similar to bug modal) to describe what needs improvement. Creates an enhancement request linked to the feature.',
    category: 'Admin',
    dateCreated: '2026-01-30',
    filesModified: [
      'app/admin/features-log/tabs/TestingLogTab.tsx',
      'app/api/feedback/route.ts'
    ],
    tested: false,
    status: 'Not Tested',
    notes: ''
  },
  // Unified Super User Header (January 2026)
  {
    id: 'unified-super-user-header',
    name: 'Unified Super User Header with Inline Navigation',
    description: 'Created a unified sticky dark header for all admin/super user pages. Includes F logo with FOREFRONT branding, inline navigation tabs (Users, AI Instructions, Features Log, Knowledge), and white underline for active state. Renamed Admin Dashboard to Super User Settings.',
    category: 'Admin',
    dateCreated: '2026-01-30',
    filesModified: [
      'components/admin/SuperUserHeader.tsx',
      'app/admin/layout.tsx',
      'app/admin/page.tsx',
      'app/knowledge/layout.tsx',
      'app/knowledge/page.tsx'
    ],
    tested: false,
    status: 'Not Tested',
    notes: ''
  },
  // Workspace Enhancement Feature (February 2026) - TEST THIS!
  {
    id: 'workspace-enhancement',
    name: 'Workspace & Two-Layer Role System',
    description: `Complete workspace enhancement with two-layer role architecture.

FEATURES:
1. TWO-LAYER ROLE SYSTEM:
   - Platform roles: SUPER_USER, PLATFORM_ADMIN, USER
   - Workspace roles: WORKSPACE_ADMIN, PROJECT_LEAD, PROJECT_SUPPORT
   - Users can belong to multiple workspaces with different roles

2. WORKSPACE MANAGEMENT:
   - Any user can create up to 2 workspaces (configurable)
   - Creating workspace makes user WORKSPACE_ADMIN
   - Workspace dropdown in header for navigation

3. PROJECT VISIBILITY:
   - Projects can be marked "visible to leads" (read-only access)
   - Workspace admins can toggle project visibility
   - My Projects / All Projects filter on landing page

4. WORKSPACE SETTINGS PAGE:
   - General tab: Edit name/description
   - Members tab: Add/remove members, change roles
   - Danger zone: Archive workspace

5. PERMISSION GUARDS:
   - All project APIs check workspace-based permissions
   - Delete restricted to owner, workspace admin, or super user

TEST CASES:
1. Create a new workspace from header dropdown
2. Switch between workspaces
3. Add members to workspace with different roles
4. Create project in workspace
5. Toggle project visibility (admin only)
6. Filter between "My Projects" and "All Projects"
7. Access workspace settings (admin only)
8. Archive workspace (danger zone)`,
    category: 'Admin',
    dateCreated: '2026-02-01',
    filesModified: [
      'prisma/schema.prisma',
      'lib/auth/auth.ts',
      'lib/auth/permissions.ts',
      'scripts/migrate-roles.mjs',
      'app/api/workspaces/route.ts',
      'app/api/workspaces/[id]/route.ts',
      'app/api/workspaces/[id]/members/route.ts',
      'app/api/workspaces/[id]/members/[userId]/route.ts',
      'app/api/workspaces/[id]/projects/route.ts',
      'app/api/workspaces/[id]/projects/[projectId]/route.ts',
      'app/api/projects/route.ts',
      'app/api/projects/[id]/route.ts',
      'app/api/projects/[id]/duplicate/route.ts',
      'components/layout/Header.tsx',
      'components/layout/WorkspaceDropdown.tsx',
      'components/projects/ProjectDashboard.tsx',
      'components/projects/CreateProjectWizard.tsx',
      'app/page.tsx',
      'app/workspace/[id]/settings/page.tsx'
    ],
    tested: false,
    status: 'Not Tested',
    notes: ''
  },
  // Foundation Rollout & Expert Mode Redesign (February 2026)
  {
    id: 'foundation-rollout-expert-mode',
    name: 'Foundation Rollout & Expert Mode Redesign',
    description: `Major enhancement to Foundation phase with new user flows:

**Copilot Post-Completion Flow:**
- "Save & Continue to [Next Component]" button in ReviewView
- "Save & Exit" option for users to leave session
- Automatic navigation to next Foundation component
- "Save & Complete Foundation" for last component

**Foundation Celebration Modal:**
- Celebration UI with animated check marks
- Checklist of all 5 completed components
- Options to "Review Foundation" or "Continue to Situational Analysis"

**Mode Choice Screen:**
- Shows when Foundation is empty (no content)
- Two cards: Expert Mode and Copilot Mode
- Visual feedback on hover with feature lists

**Expert Mode with Excel Template:**
- Template download API (/api/foundation/template)
- 25 questions organized by component with color coding
- Instructions worksheet with usage guide

**Template Upload & Parsing:**
- File upload with drag-and-drop support
- Parse API (/api/foundation/template/parse)
- Fill rate statistics and component breakdown
- Warning for low fill rate files`,
    category: 'Foundation',
    dateCreated: '2026-02-02',
    filesModified: [
      'components/copilot/GuidedSessionPanel.tsx',
      'components/phases/foundation/FoundationPage.tsx',
      'components/foundation/FoundationCelebration.tsx',
      'components/foundation/ModeChoiceScreen.tsx',
      'components/foundation/ExpertModeUpload.tsx',
      'components/foundation/index.ts',
      'app/api/foundation/template/route.ts',
      'app/api/foundation/template/parse/route.ts'
    ],
    tested: false,
    status: 'Not Tested',
    notes: ''
  },
  {
    id: 'workspace-resolve-endpoint',
    name: 'Workspace Resolution Fix',
    description: 'Fixed persistent "Failed to load workspaces" error. Added atomic /api/workspaces/resolve endpoint that guarantees a valid workspace ID (find-or-create). Refactored ProjectDashboard to use server-side resolution instead of fragile client-side recovery. Added proactive JWT self-healing so null defaultWorkspaceId is resolved on token refresh. Invalid ?workspace= URL params are now stripped and re-resolved automatically.',
    category: 'Foundation',
    dateCreated: '2026-02-06',
    filesModified: [
      'lib/auth/auth.ts',
      'app/api/workspaces/resolve/route.ts',
      'components/projects/ProjectDashboard.tsx'
    ],
    tested: false,
    status: 'Not Tested',
    notes: ''
  },
  {
    id: 'analysis-flow-enhancements-v3',
    name: 'Situational Analysis Flow Enhancements v3',
    description: `Comprehensive improvements to the Situational Analysis guided flow.

TEST CASES:
1. GENERATE SWOT BUG FIX:
   - Start Guided Mode, answer SWOT questions (at least Strengths)
   - Navigate to Generate step → click "Generate SWOT Analysis"
   - Should show progress bar and complete (was previously stuck silently)
   - If error occurs, should display error message with retry button

2. WELCOME PAGE - VERTICAL STEP LIST:
   - Go to Analysis page (no existing SWOT)
   - Flow indicator should show vertical list with step names
   - Steps grouped: SWOT Analysis, External Analysis, Enhancement, Finalize
   - Each step shows name, description, and Required/Recommended/Optional badge

3. TAB AUTO-SYNC WITH COPILOT:
   - Start Guided Mode → should switch to analysis view
   - During SWOT Q&A → General tab should be active
   - During Micro analysis → Micro tab should be active
   - During Macro analysis → Macro tab should be active
   - During Functional → Department tab should be active

4. SESSION STATUS BANNER:
   - When copilot panel is open, banner shows current phase + step number
   - Close copilot panel mid-session → "Resume Session" banner appears
   - Click "Resume Session" → copilot panel reopens

5. EMPTY STATE OVERLAY:
   - When copilot is open but no SWOT generated yet
   - Tab area should show "Your SWOT analysis will appear here" message
   - Shows current phase being worked on

6. ANSWER SAVE RELIABILITY:
   - Answer a question → if save fails, warning appears above input
   - Before generation, all answers are bulk-saved as safety net
   - Error messages show clearly during generation failures

7. DEPARTMENT SWOT FROM GUIDED ANSWERS:
   - Complete Functional Q&A in copilot (per-department questions)
   - Department SWOT should generate from guided answers (no docs required)
   - Merge prompt should appear after successful generation`,
    category: 'Analysis',
    dateCreated: '2026-02-06',
    filesModified: [
      'components/analysis/AnalysisCopilotPanel.tsx',
      'components/analysis/AnalysisLandingView.tsx',
      'components/phases/analysis/AnalysisPage.tsx',
      'app/api/swot/department/generate-stream/route.ts',
      'lib/ai/prompts/swot.ts'
    ],
    tested: false,
    status: 'Not Tested',
    notes: ''
  },
  {
    id: 'analysis-ux-refinements-v4',
    name: 'Analysis UX Refinements v4 — Horizontal Stepper + Revise/AI Refine',
    description: `UX refinements for the Situational Analysis page.

TEST CASES:
1. WELCOME PAGE — HORIZONTAL STEPPER:
   - Go to Analysis page (no existing SWOT)
   - Flow should show horizontal compact stepper with 6 phases
   - SWOT (S/W/O/T combined into 1 phase), Micro, Macro, Functional, Documents, Generate
   - Hover over any phase → tooltip appears with description and type badge
   - Required phases (SWOT, Generate) in indigo; Recommended (Micro, Macro) in violet; Optional (Functional, Documents) dashed

2. COPILOT AUTO-START:
   - Click "Start Guided" → Copilot panel opens
   - Should jump directly to first Strengths question (no "Let's Begin" screen)
   - Previously showed a waiting screen that required clicking "Let's Begin"

3. YOUR INPUTS REMOVED:
   - When SWOT is generated, General SWOT tab shows only the 4 quadrants
   - No "Your Inputs" section above the quadrants anymore
   - The Documents dropdown in header + copilot panel are sufficient

4. REVISE PILL BUTTON:
   - Each SWOT quadrant header has a "Revise" pill button (amber)
   - Clicking "Revise" opens the copilot panel for that SWOT category
   - Follows Foundation page pill button pattern

5. AI REFINE PILL BUTTON:
   - Hover over any SWOT item → "AI Refine" button appears (purple)
   - Clicking "AI Refine" opens a right-side refinement panel
   - Panel shows current item, quick refinements (Make concise, More specific, etc.)
   - Type custom refinement request → AI returns refined title + description
   - Click "Apply Refinement" → item updates in place
   - Click "Keep Original" → panel closes, no changes`,
    category: 'Analysis',
    dateCreated: '2026-02-06',
    filesModified: [
      'components/analysis/AnalysisLandingView.tsx',
      'components/analysis/AnalysisCopilotPanel.tsx',
      'components/analysis/SwotRefinementPanel.tsx',
      'components/phases/analysis/AnalysisPage.tsx',
      'app/api/swot/refine-item/route.ts'
    ],
    tested: false,
    status: 'Not Tested',
    notes: ''
  },
  {
    id: 'analysis-ux-fixes-v5',
    name: 'Analysis UX Fixes v5 — Copilot Mode, Progress Bars, Color Swap, Status Cards',
    description: `Comprehensive UX fixes for the Situational Analysis page.

TEST CASES:
1. RENAME TO COPILOT MODE:
   - Go to Analysis landing page
   - Mode card should say "Copilot Mode" (not "Guided Mode")
   - "Start Copilot" button label, help text says "Copilot Mode"

2. PHASE LABELS — 2 LINES:
   - Horizontal stepper shows 2-line labels:
     "SWOT / Analysis", "Micro / Analysis", "Macro / Analysis"
     "Functional / Analysis", "Reports & / Documents", "Final / Outcome"
   - Hover tooltips still work correctly

3. SIDEBAR AUTO-COLLAPSE:
   - Click "Start Copilot" → left sidebar collapses automatically
   - Close copilot panel → sidebar restores to previous state
   - Same behavior as Foundation page

4. OLD GETTING STARTED BLOCK REMOVED:
   - When viewing analysis page with copilot closed and no SWOT:
     Shows simple "No Analysis Yet" with "Start Copilot" button
   - No more Copilot Mode / Document Upload cards or SWOT category buttons

5. PROGRESS BAR OVER CHAT INPUT:
   - During Q&A in copilot, segmented progress bar appears above input
   - Shows "X of Y questions" with individual segments filling as answered
   - Current question segment is light indigo, completed are dark indigo

6. SWOT STATUS CARDS (EMPTY STATE):
   - When copilot is open but no SWOT generated:
     4 cards showing S, W, O, T with status badges
   - Pending = grey, In Progress = indigo ring, Completed = category color
   - Status updates in real-time as copilot progresses

7. COLOR SWAP — WEAKNESSES=AMBER, THREATS=ROSE:
   - Weaknesses quadrant uses amber/yellow colors (was rose/red)
   - Threats quadrant uses rose/red colors (was amber/yellow)
   - Applied across: SwotQuadrant, CopilotPanel CATEGORY_CONFIG,
     SwotRefinementPanel, DepartmentSwotTab, empty state cards

8. CMD+ENTER SHORTCUT:
   - In Summary/Review view, press Cmd+Enter (or Ctrl+Enter)
   - Triggers "Save & Continue" action
   - Button shows keyboard shortcut badge (⌘+⏎ on Mac, Ctrl+⏎ on Windows)

9. SECTION-LEVEL AI REFINE:
   - Each SWOT quadrant header has "AI Refine" pill button (purple)
   - Opens refinement panel for the first item in that section
   - Works alongside per-item "AI Refine" buttons on hover`,
    category: 'Analysis',
    dateCreated: '2026-02-06',
    filesModified: [
      'components/analysis/AnalysisLandingView.tsx',
      'components/analysis/AnalysisCopilotPanel.tsx',
      'components/analysis/SwotRefinementPanel.tsx',
      'components/phases/analysis/AnalysisPage.tsx',
      'app/admin/features-log/tabs/TestingLogTab.tsx'
    ],
    tested: false,
    status: 'Not Tested',
    notes: ''
  },
  {
    id: 'copilot-micro-macro-rich-flow',
    name: 'Copilot Micro/Macro Rich Question Flow',
    description: `Selective rich features for Micro (Porter's 5 Forces) and Macro (DESTEP) questions in the copilot panel.

TEST CASES:
1. HELP ME UNDERSTAND (MICRO):
   - Start guided mode → complete SWOT → enter Micro phase
   - Each question shows two buttons: "Help me understand" and "Ready to answer"
   - Click "Help me understand" → shows explanation with simpler terms, think-about points, example response
   - After explanation, see "Answer for me" and "Got it, I'll answer" buttons

2. ANSWER FOR ME (MICRO):
   - After viewing explanation, click "Answer for me"
   - Loading spinner shows while AI generates answer
   - Editable answer card appears with Save/Edit/Reject options
   - Save → answer is submitted and moves to next question
   - Reject → returns to text input for manual answer

3. READY TO ANSWER / GOT IT:
   - Click "Ready to answer" on Stage 1 → text input appears
   - Click "Got it, I'll answer" on Stage 2 → text input appears
   - Text input is hidden while action buttons are showing

4. MACRO (DESTEP) FLOW:
   - Same behavior as Micro but with DESTEP framework questions
   - Explanations use DESTEP-specific content

5. USE FULL TAB LINK:
   - On the "Let's Begin" screen for Micro or Macro phase
   - Below the Begin button, subtle link: "use the full Micro/Macro Analysis tab"
   - Clicking closes the copilot panel (tab is already synced)

6. NON-MICRO/MACRO PHASES:
   - SWOT and Functional phases work unchanged (no action buttons)`,
    category: 'Chat',
    dateCreated: '2026-02-07',
    filesModified: [
      'components/analysis/AnalysisCopilotPanel.tsx',
      'components/chat/QuickReplyButtons.tsx',
      'components/chat/EditableAnswer.tsx'
    ],
    tested: false,
    status: 'Not Tested',
    notes: ''
  },
  // Analysis Phase 2: Enhanced Guided Flow (January 2026)
  {
    id: 'analysis-enhanced-guided-flow',
    name: 'Analysis Enhanced Guided Flow (Micro/Macro/Functional)',
    description: `Extended the guided Copilot Panel flow to include Micro (Porter's 5 Forces), Macro (DESTEP), and Functional (Department SWOT) analysis steps — all inside the same panel — before generating the General SWOT.

TEST CASES:
1. FULL GUIDED FLOW:
   - Start Guided Mode from Analysis landing page
   - Complete S → W → O → T questions (4 each)
   - After Threats, see Micro/Macro recommendation prompt
   - Complete Micro (5 Porter's questions) → generates into Micro tab
   - Complete Macro (6 DESTEP questions) → generates into Macro tab
   - See Functional prompt → configure departments if needed
   - Complete per-department questions (2 each)
   - Skip or upload documents
   - Final summary shows all completed analyses with green checks
   - Generate General SWOT → enriched with Micro/Macro/Dept context

2. SKIP MICRO/MACRO:
   - After SWOT, click "Skip" on Micro/Macro prompt
   - Should jump to Functional prompt
   - Final summary shows Micro/Macro as skipped

3. CONTEXTUAL STEPPER:
   - Verify stepper changes per phase (S-W-O-T, then Micro-Macro, then dept names, then Docs-Generate)

4. MERGE FLOW FROM TABS:
   - Skip Micro during guided flow, generate SWOT
   - Go to Micro tab, generate Porter's analysis
   - Should see "incorporate into General SWOT?" prompt (MergePromptModal)`,
    category: 'Analysis',
    dateCreated: '2026-01-15',
    filesModified: [
      'components/analysis/AnalysisCopilotPanel.tsx',
      'components/analysis/AnalysisLandingView.tsx',
      'components/analysis/MergePromptModal.tsx',
      'components/phases/analysis/AnalysisPage.tsx',
      'components/phases/analysis/MicroAnalysisTab.tsx',
      'components/phases/analysis/MacroAnalysisTab.tsx',
      'lib/ai/prompts/analysis/swot-guided.ts',
      'app/api/swot/generate-stream/route.ts'
    ],
    tested: false,
    status: 'Not Tested',
    notes: ''
  },
  // Analysis Phase 4: Expert Mode (January 2026)
  {
    id: 'analysis-expert-mode',
    name: 'Analysis Expert Mode (Document Validation Flow)',
    description: `Expert Mode for Analysis phase: template download → upload → AI validation → gap resolution → multi-output generation.

TEST CASES:
1. TEMPLATE DOWNLOAD:
   - Select Expert Mode from landing page
   - Download Interview Template → should be .xlsx with 3 sheets
   - Download Porter's Template → 5 rows x 20 columns
   - Download DESTEP Template → 6 rows x 20 columns

2. UPLOAD & VALIDATE:
   - Upload a completed interview template to Internal Data zone
   - Upload docs to Micro/Macro zones
   - Click "Validate & Continue"
   - AI validation report should show coverage per area (green/yellow/red)

3. GAP RESOLUTION:
   - If validation shows gaps, upload additional docs
   - Re-validate or force generation

4. MULTI-OUTPUT GENERATION:
   - Click Generate → streams SWOT, Dept SWOT, Micro, Macro sequentially
   - Results appear in respective tabs

5. DEEP SEARCH TOGGLES:
   - Note: Deep Search is UI-only, not yet wired to a search API`,
    category: 'Analysis',
    dateCreated: '2026-01-20',
    filesModified: [
      'app/api/analysis/template/route.ts',
      'app/api/analysis/template/parse/route.ts',
      'app/api/analysis/expert/validate/route.ts',
      'app/api/analysis/expert/generate/route.ts',
      'components/analysis/AnalysisCopilotPanel.tsx',
      'components/phases/analysis/AnalysisPage.tsx'
    ],
    tested: false,
    status: 'Not Tested',
    notes: ''
  },
  // Phase 5: Infrastructure Fixes (February 2026)
  {
    id: 'infrastructure-jsonmode-fix',
    name: 'AI JSON Mode Fix (All Generate Routes)',
    description: `Added jsonMode: true to all 14 non-streaming AI generation calls to prevent JSON parse failures. Also fixed invalid pipe separators in AI prompt JSON examples.

TEST CASES:
1. MACRO (DESTEP) GENERATION:
   - Go to Macro Analysis tab, trigger generation
   - Should complete without JSON parse errors

2. MICRO (PORTER'S) GENERATION:
   - Go to Micro Analysis tab, trigger generation
   - Should complete without errors

3. ALL OTHER GENERATIONS:
   - Foundation refine, Objectives generate, Plans generate
   - Capabilities generate, Competitive generate, Corporate generate
   - All should return valid JSON without parse failures`,
    category: 'Foundation',
    dateCreated: '2026-02-08',
    filesModified: [
      'app/api/analysis/macro/generate/route.ts',
      'app/api/analysis/micro/generate/route.ts',
      'app/api/analysis/expert/generate/route.ts',
      'app/api/analysis/department-swot/prefill/route.ts',
      'lib/ai/prompts/instructions/macro.ts',
      'lib/ai/prompts/instructions/micro.ts'
    ],
    tested: false,
    status: 'Not Tested',
    notes: ''
  },
  // Bug Fix: Micro/Macro state loss on navigation (February 2026)
  {
    id: 'fix-micro-macro-state-loss',
    name: 'Fix: Micro/Macro Showing "Skipped" After Navigation',
    description: `Fixed bug where Micro/Macro analyses showed as "skipped" in the final pre-generation summary if user navigated away (e.g., to Settings) and reopened the copilot panel.

ROOT CAUSE: Panel state (microCompleted, macroCompleted, functionalCompleted) was volatile React state that reset on unmount. The data existed in the database but the panel didn't check it.

FIX: Added useEffect to sync DB-backed props (hasMicroData, hasMacroData, hasFunctionalData) into panel state on mount/reopen. Also updated pre-generation summary to use props as fallback.

TEST CASES:
1. Complete SWOT + Micro + Macro in guided flow
2. Navigate to Settings (panel closes)
3. Come back, reopen copilot panel
4. Continue through to final generate screen
5. Verify Micro and Macro show as completed (green), not skipped`,
    category: 'Analysis',
    dateCreated: '2026-02-08',
    filesModified: [
      'components/analysis/AnalysisCopilotPanel.tsx',
      'components/phases/analysis/AnalysisPage.tsx'
    ],
    tested: false,
    status: 'Not Tested',
    notes: ''
  },
  // Fix: Department SWOT merge prompt (February 2026)
  {
    id: 'fix-department-merge-prompt',
    name: 'Fix: Department SWOT Merge Prompt Trigger',
    description: `Wired the MergePromptModal in DepartmentSwotTab to actually trigger after generation completes. The modal existed but setShowMergeModal(true) was never called.

TEST CASES:
1. Generate a General SWOT first
2. Go to Department tab, generate Department SWOT
3. After generation completes, merge prompt should appear
4. Choose "Create New Version" or "Update Current" → General SWOT regenerates with department context`,
    category: 'Analysis',
    dateCreated: '2026-02-08',
    filesModified: [
      'components/phases/analysis/AnalysisPage.tsx'
    ],
    tested: false,
    status: 'Not Tested',
    notes: ''
  },
  // Prisma cleanup (February 2026)
  {
    id: 'prisma-unused-packages-cleanup',
    name: 'Prisma: Remove Unused Packages (adapter-neon, config)',
    description: `Removed @prisma/adapter-neon (v6) and @prisma/config (v7) which were never imported or used by the application. Deleted prisma.config.cjs. This resolves the version mismatch that was causing prisma db push to malfunction during Vercel builds.

TEST CASES:
1. Deploy to Vercel → build should succeed
2. Check Vercel build logs → "prisma db push" step should complete without errors
3. Verify all existing database operations still work (SWOT generation, Foundation, etc.)`,
    category: 'Foundation',
    dateCreated: '2026-02-08',
    filesModified: [
      'package.json',
      'prisma.config.cjs (deleted)'
    ],
    tested: false,
    status: 'Not Tested',
    notes: ''
  },
  // Strategy Selection Revamp - Phase 1 (February 2026)
  {
    id: 'strategy-landing-view',
    name: 'Strategy Selection Landing View',
    description: `New landing page for Strategy Selection phase with mode choice (Guided vs Expert).

TEST CASES:
1. LANDING PAGE DISPLAY:
   - Navigate to Strategy Selection for a project with NO strategy data
   - Verify the landing page appears (not the tabs view)
   - Verify header shows icon + "Strategy Selection" title + subtitle
   - Verify 4-node horizontal flow stepper (Corporate → Competitive → Directional → Capabilities)
   - Hover over each node → tooltip should appear with description

2. MODE SELECTION CARDS:
   - Verify two cards: Guided (with "Recommended" badge) and Expert
   - Click Guided → should switch to strategy view with tabs, mode set to guided
   - Click Expert → should switch to strategy view with all tabs unlocked

3. EXISTING DATA DETECTION:
   - Navigate to Strategy Selection for a project WITH existing strategy data
   - Verify it auto-detects and shows strategy view (skips landing page)
   - In strategy view, click "Start Fresh" → should return to landing page
   - Verify "View Results" banner appears on landing if data exists

4. VIEW RESULTS BANNER:
   - On landing with existing data, click "View Results" → should go to strategy view`,
    category: 'Strategy',
    dateCreated: '2026-02-09',
    filesModified: [
      'components/strategy/StrategyLandingView.tsx',
      'components/phases/strategy/StrategyPage.tsx'
    ],
    tested: false,
    status: 'Not Tested',
    notes: ''
  },
  {
    id: 'foundation-delete-version',
    name: 'Foundation: Delete Version',
    description: `Ability to delete duplicate/unwanted versions of foundation components.

TEST CASES:
1. Open Foundation dashboard with a component that has 2+ versions
2. Navigate to any version using the version dots/arrows
3. A small trash icon should appear next to the navigation arrows (on hover)
4. Click the trash icon → "Delete" / "Cancel" confirmation should appear inline
5. Click "Delete" → version should be removed, success message shown
6. Cannot delete the last remaining version (API returns error)
7. After deletion, version navigation updates correctly`,
    category: 'Foundation',
    dateCreated: '2026-02-10',
    filesModified: [
      'app/api/foundation/drafts/delete-version/route.ts',
      'components/foundation/FoundationDashboardView.tsx',
      'components/phases/foundation/FoundationPage.tsx'
    ],
    tested: false,
    status: 'Not Tested',
    notes: ''
  },
  {
    id: 'strategy-progress-banner',
    name: 'Strategy Selection Progress Banner',
    description: `Persistent progress banner above strategy tabs showing completion state of all 4 components.

TEST CASES:
1. BANNER DISPLAY:
   - Navigate to Strategy Selection with some data
   - Verify progress banner appears above tab content
   - Shows "Strategy Selection Progress — X of 4 complete"
   - Each component shows correct status icon (check/clock/lock/circle)

2. COMPLETION STATES:
   - Completed components show green checkmark
   - Active/current component shows amber clock
   - Locked components (guided mode only) show gray lock
   - Pending components (expert mode) show gray circle

3. GUIDED MODE LOCKING:
   - Select Guided mode from landing
   - Only Corporate tab should be unlocked initially
   - Competitive should be locked until Corporate is complete
   - Directional locked until Competitive is complete
   - Capabilities locked until Directional is complete

4. EXPERT MODE (NO LOCKING):
   - Select Expert mode from landing
   - All 4 tabs should be accessible
   - No lock icons on any tab

5. CONTEXTUAL CTA:
   - When not all complete: "Continue: [Next Step]" button
   - When all complete: "Review Alignment" button
   - Banner gradient changes to green when all 4 complete

6. SIDEBAR COLLAPSE:
   - When copilot panel opens (future), sidebar should collapse
   - When copilot panel closes, sidebar should restore`,
    category: 'Strategy',
    dateCreated: '2026-02-09',
    filesModified: [
      'components/phases/strategy/StrategyPage.tsx'
    ],
    tested: false,
    status: 'Not Tested',
    notes: ''
  },
  {
    id: 'swot-info-popup-z-index-fix',
    name: 'SWOT: Info Popup Z-Index Fix',
    description: `Fixed the Evidence info popup on SWOT items being hidden behind other cards.

TEST CASES:
1. Open General SWOT analysis with items that have evidence
2. Hover over a SWOT item → action icons appear
3. Click the info (ⓘ) button → Evidence popup should appear ON TOP of other cards
4. The popup should not be cut off or hidden behind sibling cards`,
    category: 'Analysis',
    dateCreated: '2026-02-10',
    filesModified: [
      'components/phases/analysis/AnalysisPage.tsx'
    ],
    tested: false,
    status: 'Not Tested',
    notes: ''
  },
  {
    id: 'strategy-orchestrator-rewrite',
    name: 'Strategy Page Orchestrator Rewrite',
    description: `Major rewrite of StrategyPage.tsx to support view states, copilot integration, completion tracking, and guided/expert mode flow.

TEST CASES:
1. VIEW STATE MANAGEMENT:
   - Landing view shows when no strategy data exists
   - Strategy view shows when data exists (auto-detected on mount)
   - "Start Fresh" button returns to landing from strategy view

2. COMPLETION TRACKING:
   - On mount, fetches strategy data via /api/strategies/[projectId]
   - Correctly determines which components have data
   - Progress banner reflects actual completion state

3. TAB NAVIGATION:
   - All tabs accessible in expert mode
   - Linear locking in guided mode
   - Active tab highlighted with indigo
   - Locked tabs show lock icon and are disabled

4. CONTENT MARGIN:
   - When copilot panel is open (future), content shifts left with mr-[37%]
   - Smooth transition-all duration-300

5. MODE PERSISTENCE:
   - After selecting guided mode, tab locking persists
   - After selecting expert mode, all tabs remain unlocked`,
    category: 'Strategy',
    dateCreated: '2026-02-09',
    filesModified: [
      'components/phases/strategy/StrategyPage.tsx'
    ],
    tested: false,
    status: 'Not Tested',
    notes: ''
  },
  {
    id: 'swot-edit-textarea-auto-expand',
    name: 'SWOT: Edit Textarea Auto-Expand',
    description: `Made the SWOT item edit description textarea auto-expand to fit content instead of being fixed at 2 rows.

TEST CASES:
1. Open General SWOT analysis
2. Click on any SWOT item to edit it
3. The description textarea should auto-size to fit existing content
4. As you type more text, the textarea should grow automatically
5. Minimum height is 3 rows (~72px)`,
    category: 'Analysis',
    dateCreated: '2026-02-10',
    filesModified: [
      'components/phases/analysis/AnalysisPage.tsx'
    ],
    tested: false,
    status: 'Not Tested',
    notes: ''
  },
  // Strategy Selection Revamp - Phase 2-5 (February 2026)
  {
    id: 'strategy-copilot-panel',
    name: 'Strategy Copilot Panel (Guided Mode)',
    description: `Full copilot panel for guided strategy selection. Slides in from right with portal rendering. Contains all 4 strategy steps with custom UIs.

TEST CASES:
1. PANEL OPEN/CLOSE:
   - Select Guided mode from landing → copilot panel should slide in from right
   - Content area shifts left (mr-[37%]) when panel is open
   - Click X to close panel → "Open Copilot" button appears in header
   - Click "Open Copilot" → panel slides back in

2. CORPORATE STEP:
   - Panel loads and calls generate-guided API
   - Shows IFE/EFE score bars
   - Shows key internal/external drivers
   - Shows IE Matrix position with color-coded zone
   - "Makes sense — Continue" confirms and advances to Competitive
   - "Why this position?" opens discussion view

3. COMPETITIVE STEP:
   - Shows 3 value disciplines with allocation bars (sum to 100%)
   - Each discipline has rationale explaining the recommendation
   - Primary discipline marked with star
   - "Agree — Continue" confirms and advances to Directional

4. DIRECTIONAL STEP (4 sub-steps):
   - Identification: Shows recommended directions grouped by category, with checkboxes
   - Case Building: Shows factors for/against each direction, one at a time
   - Scoring: Shows ranked priority list with score bars
   - Mapping: Shows 3-year roadmap (Year 1/2/3) with tactics

5. CAPABILITIES STEP:
   - Shows capabilities grouped by type (Core/Pillar/Cross-Cutting)
   - Each capability has Keep/Remove buttons
   - "Finalize Capabilities" confirms and triggers celebration

6. MINI STEPPER:
   - Shows 4-step stepper in panel header (numbered circles)
   - Completed steps show green checkmark
   - Current step has indigo ring
   - Completed steps are clickable to navigate back`,
    category: 'Strategy',
    dateCreated: '2026-02-09',
    filesModified: [
      'components/strategy/StrategyCopilotPanel.tsx',
      'components/phases/strategy/StrategyPage.tsx'
    ],
    tested: false,
    status: 'Not Tested',
    notes: ''
  },
  // Workspace & Analysis UX Improvements (February 2026)
  {
    id: 'duplicate-project-rename',
    name: 'Duplicate Project: Rename Before Duplication',
    description: `When duplicating a project, a modal now appears prompting the user to name the copy before it is created.

TEST CASES:
1. Go to project dashboard
2. Click duplicate on any project
3. A modal should appear with pre-filled name "(Original Name) (Copy)"
4. Edit the name and click Duplicate
5. The new project should be created with the custom name
6. Cancel should abort the duplication`,
    category: 'UI',
    dateCreated: '2026-02-10',
    filesModified: [
      'components/projects/ProjectDashboard.tsx',
      'lib/hooks/useWorkspaceProjects.ts',
      'app/api/projects/[id]/duplicate/route.ts'
    ],
    tested: false,
    status: 'Not Tested',
    notes: ''
  },
  {
    id: 'strategy-guided-apis',
    name: 'Strategy Guided API Endpoints',
    description: `4 new API endpoints that generate simplified strategy data for the guided copilot.

TEST CASES:
1. CORPORATE GUIDED API (POST /api/strategies/corporate/generate-guided):
   - Requires SWOT data to exist
   - Returns IFE/EFE scores, key drivers, IE Matrix position
   - Saves to CorporateStrategyIteration
   - Handles rate limiting (429) and service overloaded (503)

2. COMPETITIVE GUIDED API (POST /api/strategies/competitive/generate-guided):
   - Requires SWOT + Corporate data
   - Returns 3 value disciplines with allocations (sum to 100%)
   - Saves to CompetitiveStrategyIteration

3. DIRECTIONAL GUIDED API (POST /api/strategies/directional/generate-guided):
   - Action-based: identify, cases, score, map
   - "identify" returns grouped directions with recommendations
   - "cases" returns factors for/against each direction
   - "score" returns ranked priority list
   - "map" returns 3-year roadmap

4. CAPABILITIES GUIDED API (POST /api/strategies/capabilities/generate-guided):
   - Returns capabilities grouped by type (core/pillar/cross-cutting)
   - Each has name, rationale, keyMeasures, keyTactics, owner`,
    category: 'Strategy',
    dateCreated: '2026-02-09',
    filesModified: [
      'app/api/strategies/corporate/generate-guided/route.ts',
      'app/api/strategies/competitive/generate-guided/route.ts',
      'app/api/strategies/directional/generate-guided/route.ts',
      'app/api/strategies/capabilities/generate-guided/route.ts'
    ],
    tested: false,
    status: 'Not Tested',
    notes: ''
  },
  {
    id: 'edit-project-name-settings',
    name: 'Edit Project Name in Settings',
    description: `Added editable project name field at the top of the Settings > Company Info tab.

TEST CASES:
1. Open any project and go to Settings
2. At the top of Company Info tab, there should be a "Project Name" card
3. Edit the name and click Update
4. Refresh the page — name should persist
5. Empty name should not be allowed`,
    category: 'Settings',
    dateCreated: '2026-02-10',
    filesModified: [
      'components/phases/settings/SettingsPage.tsx',
      'app/api/projects/[id]/route.ts'
    ],
    tested: false,
    status: 'Not Tested',
    notes: ''
  },
  {
    id: 'strategy-coherence-review',
    name: 'Strategy Coherence Review',
    description: `Modal that runs AI-powered coherence check across all 4 strategy components.

TEST CASES:
1. COHERENCE CHECK:
   - Complete all 4 strategy components
   - Click "Review Alignment" in progress banner → modal opens
   - AI analyzes alignment between: Corporate→Competitive, Corporate→Directional, Competitive→Directional, Directional→Capabilities, Overall
   - Shows overall score (0-100%) with color-coded result
   - Shows each coherence check with aligned/partial/misaligned status
   - "Re-check" button to re-run the check
   - "Done" button to close modal

2. CELEBRATION → COHERENCE FLOW:
   - Complete all 4 steps in guided mode
   - Celebration modal appears with summary of completed steps
   - Click "Run Coherence Review" → transitions to coherence modal`,
    category: 'Strategy',
    dateCreated: '2026-02-09',
    filesModified: [
      'components/strategy/StrategyCoherenceReview.tsx',
      'components/strategy/StrategyCelebration.tsx',
      'app/api/strategies/coherence-check/route.ts'
    ],
    tested: false,
    status: 'Not Tested',
    notes: ''
  },
  {
    id: 'copilot-initial-phase',
    name: 'Copilot Opens at Correct Micro/Macro Phase',
    description: `When starting copilot from the Micro or Macro environment tab, the copilot now opens directly at that phase instead of defaulting to SWOT Strengths.

TEST CASES:
1. Go to Analysis > Micro Environment tab
2. Click "Start Copilot" — copilot should open at Micro phase
3. Go to Analysis > Macro Environment tab
4. Click "Start Copilot" — copilot should open at Macro phase
5. Go to Analysis > SWOT tab and start copilot — should start at Strengths as before`,
    category: 'Analysis',
    dateCreated: '2026-02-10',
    filesModified: [
      'components/phases/analysis/AnalysisPage.tsx',
      'components/analysis/AnalysisCopilotPanel.tsx'
    ],
    tested: false,
    status: 'Not Tested',
    notes: ''
  },
  {
    id: 'strategy-adjust-sliders',
    name: 'Strategy Adjust Sliders (Corporate + Competitive)',
    description: `Adjust sliders in the guided copilot panel for Corporate and Competitive strategies.

TEST CASES:
1. CORPORATE ADJUST:
   - In guided mode, on Corporate step, click "I'd adjust this"
   - Two range sliders appear: IFE (1.0-4.0) and EFE (1.0-4.0)
   - Live IE Matrix position preview updates as you drag sliders
   - Color-coded zone card: green (Grow & Build), yellow (Hold & Maintain), red (Harvest or Divest)
   - Click "Apply Changes" → returns to presenting view with updated values
   - Click "Makes sense — Continue" → adjusted values are saved to DB via /api/strategies/corporate/adjust

2. COMPETITIVE ADJUST:
   - On Competitive step, click "Adjust allocation"
   - Three connected range sliders (one per discipline) that auto-balance to 100%
   - Dragging one slider proportionally redistributes the others
   - Star icon shows which discipline is primary (highest allocation)
   - Total indicator shows 100% in green, or red if somehow off
   - Click "Apply Changes" → returns to presenting with updated allocations
   - Click "Agree — Continue" → adjusted values saved to DB via /api/strategies/competitive/adjust`,
    category: 'Strategy',
    dateCreated: '2026-02-09',
    filesModified: [
      'components/strategy/StrategyCopilotPanel.tsx',
      'app/api/strategies/corporate/adjust/route.ts',
      'app/api/strategies/competitive/adjust/route.ts'
    ],
    tested: false,
    status: 'Not Tested',
    notes: ''
  },
  {
    id: 'swot-drag-drop-reorder',
    name: 'SWOT Card Drag-and-Drop Reordering',
    description: `SWOT items can now be reordered via drag-and-drop within each quadrant. Order persists to the database when saved.

TEST CASES:
1. Go to Analysis > SWOT tab (General SWOT)
2. Each SWOT item should have a grip handle on the left
3. Drag an item to reorder within the same quadrant
4. The "Save Changes" button should appear
5. Click Save — the order should persist after refresh`,
    category: 'Analysis',
    dateCreated: '2026-02-10',
    filesModified: [
      'components/phases/analysis/AnalysisPage.tsx',
      'package.json'
    ],
    tested: false,
    status: 'Not Tested',
    notes: ''
  },
  {
    id: 'strategy-expert-assistant',
    name: 'Strategy Expert Mode Floating Assistant',
    description: `Floating AI assistant button and compact panel for expert mode in Strategy Selection.

TEST CASES:
1. FLOATING BUTTON:
   - Select "Expert Mode" on landing page
   - Floating pill button "AI Assistant" appears at bottom-right corner
   - Button stays fixed as you scroll

2. EXPANDED PANEL:
   - Click the floating button → 350x500px panel opens at bottom-right
   - Shows context-sensitive tips that change per strategy tab (Corporate/Competitive/Directional/Capabilities)
   - Switch tabs → tips auto-update to match the active step
   - Chat input with placeholder responses
   - Minimize button collapses back to floating pill

3. EXPERT MODE COMPLETION:
   - Generate data in expert mode tabs → switch to another tab
   - Progress banner should update to reflect completed steps (re-fetches on tab change)`,
    category: 'Strategy',
    dateCreated: '2026-02-09',
    filesModified: [
      'components/strategy/StrategyExpertAssistant.tsx',
      'components/phases/strategy/StrategyPage.tsx'
    ],
    tested: false,
    status: 'Not Tested',
    notes: ''
  },
  {
    id: 'remove-swot-custom-tag',
    name: 'Remove "Custom" Tag from SWOT Items',
    description: `Removed the "Custom" badge that appeared on self-created SWOT items. All items now look uniform regardless of source.

TEST CASES:
1. Go to Analysis > SWOT tab
2. Items that were previously marked "Custom" should no longer show any tag
3. All items should look the same regardless of how they were created`,
    category: 'Analysis',
    dateCreated: '2026-02-10',
    filesModified: [
      'components/phases/analysis/AnalysisPage.tsx'
    ],
    tested: false,
    status: 'Not Tested',
    notes: ''
  },
  {
    id: 'strategy-coherence-celebration-flow',
    name: 'Coherence → Celebration Flow + Go-Back-to-Fix',
    description: `Revised flow: Coherence Review opens first as quality gate, then Celebration with dynamic stats.

TEST CASES:
1. COHERENCE-FIRST FLOW:
   - Complete all 4 strategy steps in guided mode
   - Coherence Review modal opens automatically (NOT celebration)
   - Review alignment checks → click "Proceed" → Celebration opens with alignment score

2. GO-BACK-TO-FIX:
   - In Coherence Review, find a partial/misaligned item
   - Click "Fix: Go to [Step]" button
   - Coherence closes, copilot re-opens on that step in presenting mode (NOT confirmed mode)
   - User can adjust and re-confirm, then run coherence again from progress banner

3. DYNAMIC CELEBRATION:
   - Celebration shows: IE Position, Competitive Focus, Directions count, Year 1 Focus count, Capabilities count, Alignment score
   - Confetti animation plays for 3 seconds
   - "Continue to Objectives & Plans" as primary CTA
   - "Review Strategies" as secondary action`,
    category: 'Strategy',
    dateCreated: '2026-02-09',
    filesModified: [
      'components/strategy/StrategyCoherenceReview.tsx',
      'components/strategy/StrategyCelebration.tsx',
      'components/phases/strategy/StrategyPage.tsx'
    ],
    tested: false,
    status: 'Not Tested',
    notes: ''
  },
  {
    id: 'swot-filter-pills',
    name: 'SWOT Filter Pills for Presentation View',
    description: `Added filter pills above the SWOT grid: [All] [S] [W] [O] [T] [S+W] [O+T]. Filters adjust the grid layout (single column for individual, 2-column for pairs).

TEST CASES:
1. Go to Analysis > SWOT tab
2. Filter pills should appear above the SWOT grid
3. Click [S] — only Strengths quadrant should show (full width)
4. Click [S+W] — Strengths and Weaknesses show side by side
5. Click [O+T] — Opportunities and Threats show side by side
6. Click [All] — all 4 quadrants show in 2x2 grid`,
    category: 'Analysis',
    dateCreated: '2026-02-10',
    filesModified: [
      'components/phases/analysis/AnalysisPage.tsx'
    ],
    tested: false,
    status: 'Not Tested',
    notes: ''
  },
  {
    id: 'competitive-strategy-point-based-revamp',
    name: 'Competitive Strategy Point-Based Assessment',
    description: `Revamped the Competitive Strategy (Value Discipline) assessment from percentage sliders to a point-based click-to-cycle system.

TEST CASES:
1. EXPERT MODE ASSESSMENT:
   - Open Competitive Strategy tab → Assessment sub-tab
   - See 20 factors (10 External + 10 Internal) each with 3 answer cards (BTC/BTS/BP)
   - Click a circle: empty → full (2 pts) → half (1 pt) → empty (0 pts)
   - Clicking the card itself also cycles the circle
   - Number badge turns green when factor is touched
   - Progress indicators show X/10 for each dimension
   - "View Results" button requires all 20 factors touched

2. RESULTS TAB:
   - Shows external and internal percentage bars (BTC/BTS/BP)
   - Gap analysis cards with zone badges (Clear Direction / Leaning / No Clear Signal)
   - Alignment verdict (green if aligned, amber if misaligned)
   - CTA to generate value proposition

3. OUTCOME TAB:
   - Generates AI value proposition canvas (same as before)
   - Discipline selector buttons, collapsible reasoning
   - Editable value proposition table (VALUE/HOW/MEASURE rows)

4. GUIDED MODE (Copilot Panel):
   - AI analyzes SWOT + Corporate and shows results (not individual factors)
   - External/Internal bars with gap zone badges
   - Alignment verdict
   - "Agree — Continue" or "Challenge this" buttons (no more slider adjustment)

5. DATA PERSISTENCE:
   - Save and reload — selections persist correctly
   - New point-based format stored in existing JSON fields (no migration needed)`,
    category: 'Strategy' as const,
    dateCreated: '2026-02-11',
    filesModified: [
      'lib/strategy/competitiveStrategyConfig.ts',
      'components/strategy/CompetitiveStrategy.tsx',
      'app/api/strategies/competitive/[projectId]/route.ts',
      'components/strategy/StrategyCopilotPanel.tsx',
      'app/api/strategies/competitive/generate-guided/route.ts'
    ],
    tested: false,
    status: 'Not Tested',
    notes: ''
  },
  {
    id: 'progress-pills-redesign',
    name: 'Phase Progress Pills Redesign',
    description: `Redesigned project card progress pills: removed percentage text, added filling bar background with color coding (green=complete, blue=in-progress, gray=not started). Tooltip shows percentage on hover. Also removed project description from cards.

TEST CASES:
1. Go to project dashboard
2. Each project card should show phase pills with filling bars (no % text)
3. Green fill = 100% complete phase
4. Blue fill = in-progress phase (partial %)
5. Gray/empty = not started phase (0%)
6. Hover over a pill — tooltip should show only the percentage (e.g. "75%")
7. No project description should be visible on the cards`,
    category: 'UI',
    dateCreated: '2026-02-10',
    filesModified: [
      'components/projects/ProjectDashboard.tsx'
    ],
    tested: false,
    status: 'Not Tested',
    notes: ''
  },
  // Strategic Pillars (Guided Mode Revamp) — February 2026
  {
    id: 'strategic-pillars-database',
    name: 'Strategic Pillars — Database Schema',
    description: `New StrategicPillarsIteration table in Prisma schema with fields for competitiveResult, pillars (4-7 domain-based), coherenceResult, currentStep, and confirmedAt. Added strategySubMode and expertSubMode fields to ProjectSettings for the new 2-mode architecture.

TEST CASES:
1. Run npx prisma studio — StrategicPillarsIteration table should exist
2. ProjectSettings should have strategySubMode and expertSubMode columns
3. Creating a new project should not break (null defaults for new fields)`,
    category: 'Strategy',
    dateCreated: '2026-02-19',
    filesModified: ['prisma/schema.prisma'],
    tested: false,
    status: 'Not Tested',
    notes: ''
  },
  {
    id: 'strategic-pillars-landing-redesign',
    name: 'Strategic Pillars — Landing Page Redesign',
    description: `Redesigned Strategy Selection landing page with 2-mode layout: Guided Mode (Pillars) as recommended, and Expert Mode (Full Framework) with two sub-buttons (Generate with AI / Build Manually). Dynamic flow stepper switches between Pillars 5-step flow and Expert 4-step flow on hover.

TEST CASES:
1. Navigate to Strategy Selection phase for a new project
2. Landing page should show 2 cards: Guided Mode (recommended badge) and Expert Mode
3. Hovering over Guided shows 5-step pillars flow in stepper
4. Hovering over Expert shows 4-step expert flow in stepper
5. Expert card has two buttons: "Generate with AI" and "Build Manually"
6. Clicking "Start Guided" should enter pillars mode with copilot
7. Clicking "Generate with AI" should enter expert+AI mode with copilot
8. Clicking "Build Manually" should enter expert manual mode without copilot`,
    category: 'Strategy',
    dateCreated: '2026-02-19',
    filesModified: ['components/strategy/StrategyLandingView.tsx'],
    tested: false,
    status: 'Not Tested',
    notes: ''
  },
  {
    id: 'strategic-pillars-ai-prompts',
    name: 'Strategic Pillars — AI Prompts & Instructions',
    description: `New AI prompt instructions and builders for the 5-step pillars flow: simplified competitive discipline, pillar generation (SWOT clustering with verb selection matrix), year allocation, tactics generation, and coherence check. Hard-coded instructions in pillars.ts, prompt builders in strategies/pillars.ts.

TEST CASES:
1. Files should exist: lib/ai/prompts/instructions/pillars.ts and lib/ai/prompts/strategies/pillars.ts
2. TypeScript should compile without errors
3. Each prompt builder function should be exported and callable`,
    category: 'Strategy',
    dateCreated: '2026-02-19',
    filesModified: ['lib/ai/prompts/instructions/pillars.ts', 'lib/ai/prompts/strategies/pillars.ts'],
    tested: false,
    status: 'Not Tested',
    notes: ''
  },
  {
    id: 'strategic-pillars-api-route',
    name: 'Strategic Pillars — API Route',
    description: `Multi-action API endpoint at /api/strategies/pillars/generate-guided with 5 actions: competitive-simplified, generate, allocate, tactics, coherence. Follows the generateAndParse retry pattern with SHA-256 caching. GET/DELETE route for pillar iterations.

TEST CASES:
1. POST with action "competitive-simplified" should return discipline + reasoning + value proposition
2. POST with action "generate" should return 4-7 pillars with SWOT evidence
3. POST with action "allocate" should return year allocations per pillar
4. POST with action "tactics" should return tactics per pillar per year
5. POST with action "coherence" should return SWOT coverage + Foundation alignment scores
6. GET /api/strategies/pillars/[projectId] should return iterations
7. DELETE /api/strategies/pillars/[projectId] should delete all iterations`,
    category: 'Strategy',
    dateCreated: '2026-02-19',
    filesModified: ['app/api/strategies/pillars/generate-guided/route.ts', 'app/api/strategies/pillars/[projectId]/route.ts'],
    tested: false,
    status: 'Not Tested',
    notes: ''
  },
  {
    id: 'strategic-pillars-copilot-flow',
    name: 'Strategic Pillars — Copilot Panel Flow',
    description: `Extended StrategyCopilotPanel with flowMode prop ('pillars' | 'expert-ai'). When in pillars mode, uses the usePillarsCopilotFlow hook for 5-step guided flow with auto-advance, regenerate, and step navigation. Header stepper dynamically shows pillars or expert steps.

TEST CASES:
1. Select Guided Mode on landing page
2. Copilot panel should open with 5-step stepper (Focus → Pillars → Years → Tactics → Review)
3. Each step should auto-generate, show presenting state, then allow confirm/regenerate
4. Confirming a step should auto-advance to next step after brief delay
5. Step dots in header should turn green when completed
6. Clicking a completed step dot should navigate back to it`,
    category: 'Strategy',
    dateCreated: '2026-02-19',
    filesModified: ['components/strategy/StrategyCopilotPanel.tsx', 'lib/hooks/usePillarsCopilotFlow.ts'],
    tested: false,
    status: 'Not Tested',
    notes: ''
  },
  {
    id: 'strategic-pillars-tab-components',
    name: 'Strategic Pillars — Tab View Components',
    description: `5 new tab view components for pillars mode: PillarsCompetitiveView (discipline card + value proposition canvas), PillarsGuidedView (editable pillar cards with SWOT evidence), PillarsAllocationView (year allocation matrix with toggles), PillarsTacticsView (tactics per pillar per year, expandable), PillarsCoherenceView (2-check coherence with scores + recommendations).

TEST CASES:
1. Each tab should show loading state → empty state → data state
2. PillarsGuidedView should support add/remove pillar and expand/collapse
3. PillarsAllocationView should support toggling year checkboxes
4. PillarsCoherenceView should show scores with color coding (green ≥80, amber ≥60, red <60)
5. All tabs should listen for copilot:pillars-*-update events and update`,
    category: 'Strategy',
    dateCreated: '2026-02-19',
    filesModified: [
      'components/strategy/PillarsCompetitiveView.tsx',
      'components/strategy/PillarsGuidedView.tsx',
      'components/strategy/PillarsAllocationView.tsx',
      'components/strategy/PillarsTacticsView.tsx',
      'components/strategy/PillarsCoherenceView.tsx',
    ],
    tested: false,
    status: 'Not Tested',
    notes: ''
  },
]

export default function TestingLogTab() {
  const [features, setFeatures] = useState<Feature[]>(INITIAL_FEATURES)
  const [filter, setFilter] = useState<string>('all')
  const [testedFilter, setTestedFilter] = useState<'all' | 'tested' | 'not-tested'>('not-tested')
  const [isLoading, setIsLoading] = useState(true)
  const hasFetchedRef = useRef(false)

  // Bug modal state
  const [bugModalOpen, setBugModalOpen] = useState(false)
  const [pendingBugFeature, setPendingBugFeature] = useState<{ id: string; name: string } | null>(null)

  // Refinement modal state
  const [refinementModalOpen, setRefinementModalOpen] = useState(false)
  const [pendingRefinementFeature, setPendingRefinementFeature] = useState<{ id: string; name: string } | null>(null)

  // History popup state
  const [historyPopup, setHistoryPopup] = useState<{
    isOpen: boolean
    featureId: string
    featureName: string
    anchorRect: DOMRect | null
  }>({ isOpen: false, featureId: '', featureName: '', anchorRect: null })

  const openHistoryPopup = (featureId: string, featureName: string, e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    setHistoryPopup({ isOpen: true, featureId, featureName, anchorRect: rect })
  }

  const closeHistoryPopup = () => {
    setHistoryPopup({ isOpen: false, featureId: '', featureName: '', anchorRect: null })
  }

  // Load saved state from API (with localStorage migration) and dynamic features
  useEffect(() => {
    if (hasFetchedRef.current) return
    hasFetchedRef.current = true

    const loadTestingStates = async () => {
      try {
        // Fetch testing states and dynamic features in parallel
        const [testingResponse, dynamicResponse] = await Promise.all([
          fetch('/api/admin/features-testing'),
          fetch('/api/admin/dynamic-features')
        ])

        const testingData = await testingResponse.json()
        const dynamicData = await dynamicResponse.json()

        // Start with INITIAL_FEATURES merged with saved state
        let mergedFeatures: Feature[] = INITIAL_FEATURES.map(feature => {
          if (testingData.success && testingData.data.length > 0) {
            const savedState = testingData.data.find((s: FeatureTestingState) => s.id === feature.id)
            if (savedState) {
              return {
                ...feature,
                tested: savedState.tested,
                status: savedState.status as Feature['status'],
                notes: savedState.notes || '',
                bugs: savedState.bugs || []
              }
            }
          }
          return feature
        })

        // If no data in database, check localStorage for migration
        if (!testingData.success || testingData.data.length === 0) {
          const localData = localStorage.getItem('features-log-state')
          if (localData) {
            try {
              const savedFeatures = JSON.parse(localData)
              // Migrate to database silently
              const featuresToMigrate = savedFeatures
                .filter((f: Feature) => f.tested || f.status !== 'Not Tested' || f.notes)
                .map((f: Feature) => ({
                  id: f.id,
                  tested: f.tested,
                  status: f.status,
                  notes: f.notes || ''
                }))

              if (featuresToMigrate.length > 0) {
                await fetch('/api/admin/features-testing', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ features: featuresToMigrate })
                })
              }

              // Apply to local state
              mergedFeatures = INITIAL_FEATURES.map(feature => {
                const savedFeature = savedFeatures.find((f: Feature) => f.id === feature.id)
                if (savedFeature) {
                  return { ...feature, tested: savedFeature.tested, status: savedFeature.status, notes: savedFeature.notes || '' }
                }
                return feature
              })
            } catch (e) {
              console.error('Failed to migrate localStorage data:', e)
            }
          }
        }

        // Merge dynamic features (auto-created from resolved bugs/enhancements/ideas)
        if (dynamicData.success && dynamicData.data && dynamicData.data.length > 0) {
          const dynamicFeatures: Feature[] = dynamicData.data.map((df: any) => ({
            id: df.id,
            name: df.name,
            description: df.description,
            category: df.category as Feature['category'],
            dateCreated: df.dateCreated,
            filesModified: df.filesModified || [],
            tested: df.tested,
            status: df.status as Feature['status'],
            notes: df.notes || '',
            isDynamic: true,
            sourceType: df.sourceType,
            sourceId: df.sourceId
          }))
          // Add dynamic features at the beginning (they're newer/resolved items)
          mergedFeatures = [...dynamicFeatures, ...mergedFeatures]
        }

        setFeatures(mergedFeatures)
      } catch (error) {
        console.error('Failed to fetch testing states:', error)
        // Fallback to localStorage if API fails
        const localData = localStorage.getItem('features-log-state')
        if (localData) {
          try {
            const savedFeatures = JSON.parse(localData)
            const mergedFeatures = INITIAL_FEATURES.map(feature => {
              const savedFeature = savedFeatures.find((f: Feature) => f.id === feature.id)
              if (savedFeature) {
                return { ...feature, tested: savedFeature.tested, status: savedFeature.status, notes: savedFeature.notes || '' }
              }
              return feature
            })
            setFeatures(mergedFeatures)
          } catch (e) {
            console.error('Failed to parse localStorage:', e)
          }
        }
      } finally {
        setIsLoading(false)
      }
    }

    loadTestingStates()
  }, [])

  const updateFeatureInDB = async (id: string, updates: { tested?: boolean; status?: string; notes?: string }, bugDescription?: string, screenshots?: string[], isDynamic?: boolean) => {
    try {
      // If status is "Bug Found" and we have a bug description, use the special endpoint
      if (updates.status === 'Bug Found' && bugDescription) {
        const response = await fetch('/api/admin/features-testing/create-bug', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            featureId: id,
            status: updates.status,
            notes: updates.notes,
            bugDescription,
            screenshots,
            isDynamic
          })
        })
        const data = await response.json()
        if (data.success && data.bug) {
          // Update local state with the new bug
          setFeatures(prev => prev.map(f =>
            f.id === id
              ? { ...f, bugs: [...(f.bugs || []), { id: data.bug.id, title: data.bug.title, status: data.bug.status }] }
              : f
          ))
        }
        return
      }

      // Use different endpoint for dynamic features
      if (isDynamic) {
        await fetch('/api/admin/dynamic-features', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id, ...updates })
        })
      } else {
        // Normal update for static features
        await fetch('/api/admin/features-testing', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id, ...updates })
        })
      }
    } catch (error) {
      console.error('Failed to update feature in database:', error)
    }
  }

  const updateFeature = (id: string, updates: Partial<Feature>, bugDescription?: string, screenshots?: string[]) => {
    const feature = features.find(f => f.id === id)
    const updatedFeatures = features.map(f =>
      f.id === id ? { ...f, ...updates } : f
    )
    setFeatures(updatedFeatures)
    // Also save to localStorage as backup (only for non-dynamic features)
    if (!feature?.isDynamic) {
      localStorage.setItem('features-log-state', JSON.stringify(updatedFeatures.filter(f => !f.isDynamic)))
    }
    // Save to database silently
    updateFeatureInDB(id, {
      tested: updates.tested,
      status: updates.status,
      notes: updates.notes
    }, bugDescription, screenshots, feature?.isDynamic)
  }

  const handleStatusChange = (id: string, newStatus: Feature['status']) => {
    const feature = features.find(f => f.id === id)
    if (!feature) return

    // If changing to "Bug Found", open modal to get bug description
    if (newStatus === 'Bug Found') {
      setPendingBugFeature({ id, name: feature.name })
      setBugModalOpen(true)
      return
    }

    // If changing to "Needs Refinement", open modal to get refinement description
    if (newStatus === 'Needs Refinement') {
      setPendingRefinementFeature({ id, name: feature.name })
      setRefinementModalOpen(true)
      return
    }

    // Otherwise, just update the status
    updateFeature(id, {
      status: newStatus,
      tested: newStatus !== 'Not Tested'
    })
  }

  const handleBugSubmit = (description: string, screenshots?: string[]) => {
    if (pendingBugFeature) {
      updateFeature(pendingBugFeature.id, {
        status: 'Bug Found',
        tested: true,
        notes: features.find(f => f.id === pendingBugFeature.id)?.notes || ''
      }, description, screenshots)
    }
    setBugModalOpen(false)
    setPendingBugFeature(null)
  }

  const handleBugCancel = () => {
    setBugModalOpen(false)
    setPendingBugFeature(null)
  }

  const handleRefinementSubmit = (description: string, screenshots?: string[]) => {
    if (pendingRefinementFeature) {
      // Update the feature status
      updateFeature(pendingRefinementFeature.id, {
        status: 'Needs Refinement',
        tested: true,
        notes: features.find(f => f.id === pendingRefinementFeature.id)?.notes || ''
      })
    }
    setRefinementModalOpen(false)
    setPendingRefinementFeature(null)
  }

  const handleRefinementCancel = () => {
    setRefinementModalOpen(false)
    setPendingRefinementFeature(null)
  }

  const toggleTested = (id: string) => {
    const feature = features.find(f => f.id === id)
    if (feature) {
      const newTested = !feature.tested
      updateFeature(id, {
        tested: newTested,
        status: newTested ? 'Working' : 'Not Tested'
      })
    }
  }

  // Filter out "Bug Found" features that have linked bugs - they show in Bugs tab only
  const featuresForTesting = features.filter(f => {
    // If status is "Bug Found" and has linked bugs, hide from Testing Log
    if (f.status === 'Bug Found' && f.bugs && f.bugs.length > 0) {
      return false
    }
    return true
  })

  // Apply category filter
  const categoryFiltered = filter === 'all'
    ? featuresForTesting
    : featuresForTesting.filter(f => f.category === filter)

  // Apply tested filter
  const filteredFeatures = testedFilter === 'all'
    ? categoryFiltered
    : testedFilter === 'tested'
      ? categoryFiltered.filter(f => f.tested)
      : categoryFiltered.filter(f => !f.tested)

  const categories = ['all', ...Array.from(new Set(features.map(f => f.category)))]

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Working': return 'bg-green-100 text-green-700'
      case 'Bug Found': return 'bg-red-100 text-red-700'
      case 'Needs Refinement': return 'bg-amber-100 text-amber-700'
      default: return 'bg-slate-100 text-slate-600'
    }
  }

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      Foundation: 'bg-blue-100 text-blue-700',
      Analysis: 'bg-purple-100 text-purple-700',
      Strategy: 'bg-indigo-100 text-indigo-700',
      Settings: 'bg-slate-100 text-slate-700',
      UI: 'bg-cyan-100 text-cyan-700',
      Chat: 'bg-emerald-100 text-emerald-700',
      Export: 'bg-orange-100 text-orange-700',
      Admin: 'bg-rose-100 text-rose-700',
    }
    return colors[category] || 'bg-slate-100 text-slate-600'
  }

  const totalCount = features.length
  const workingCount = features.filter(f => f.status === 'Working').length
  const bugCount = features.filter(f => f.status === 'Bug Found' && f.bugs && f.bugs.length > 0).length
  const inTestingCount = featuresForTesting.length
  const testedInTesting = featuresForTesting.filter(f => f.tested).length

  return (
    <div>
      {/* Bug Description Modal */}
      <BugDescriptionModal
        isOpen={bugModalOpen}
        featureName={pendingBugFeature?.name || ''}
        onSubmit={handleBugSubmit}
        onCancel={handleBugCancel}
      />

      {/* Refinement Modal */}
      <RefinementModal
        isOpen={refinementModalOpen}
        featureName={pendingRefinementFeature?.name || ''}
        featureId={pendingRefinementFeature?.id || ''}
        onSubmit={handleRefinementSubmit}
        onCancel={handleRefinementCancel}
      />

      {/* History Popup */}
      <HistoryPopup
        isOpen={historyPopup.isOpen}
        featureId={historyPopup.featureId}
        featureName={historyPopup.featureName}
        onClose={closeHistoryPopup}
        anchorRect={historyPopup.anchorRect}
      />

      {/* Progress Bar */}
      <div className="mb-6 bg-white rounded-lg border border-gray-200 p-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-gray-700">Testing Progress</span>
          <span className="text-sm text-gray-500">
            {workingCount}/{totalCount} features working
          </span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className="bg-green-500 h-2 rounded-full transition-all duration-300"
            style={{ width: `${(workingCount / totalCount) * 100}%` }}
          />
        </div>
        <div className="flex gap-4 mt-3 text-xs text-gray-500">
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-green-500"></span>
            Working: {workingCount}
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-red-500"></span>
            In Bugs Tab: {bugCount}
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-gray-400"></span>
            Not Tested: {inTestingCount - testedInTesting}
          </span>
        </div>
      </div>

      {/* Filters */}
      <div className="mb-4 flex flex-col sm:flex-row gap-3">
        {/* Category Filter */}
        <div className="flex gap-2 flex-wrap">
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setFilter(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-full border transition-colors ${
                filter === cat
                  ? 'bg-blue-50 border-blue-200 text-blue-700'
                  : 'bg-white border-gray-200 text-gray-600 hover:border-gray-300'
              }`}
            >
              {cat === 'all' ? 'All Categories' : cat}
            </button>
          ))}
        </div>

        {/* Separator */}
        <div className="hidden sm:block w-px bg-gray-200"></div>

        {/* Tested Filter */}
        <div className="flex gap-2">
          <button
            onClick={() => setTestedFilter('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-full border transition-colors ${
              testedFilter === 'all'
                ? 'bg-indigo-50 border-indigo-200 text-indigo-700'
                : 'bg-white border-gray-200 text-gray-600 hover:border-gray-300'
            }`}
          >
            All Status
          </button>
          <button
            onClick={() => setTestedFilter('tested')}
            className={`px-3 py-1.5 text-xs font-medium rounded-full border transition-colors ${
              testedFilter === 'tested'
                ? 'bg-green-50 border-green-200 text-green-700'
                : 'bg-white border-gray-200 text-gray-600 hover:border-gray-300'
            }`}
          >
            ✓ Tested
          </button>
          <button
            onClick={() => setTestedFilter('not-tested')}
            className={`px-3 py-1.5 text-xs font-medium rounded-full border transition-colors ${
              testedFilter === 'not-tested'
                ? 'bg-amber-50 border-amber-200 text-amber-700'
                : 'bg-white border-gray-200 text-gray-600 hover:border-gray-300'
            }`}
          >
            Not Tested
          </button>
        </div>
      </div>

      {/* Features Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 w-10">Tested</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">Feature</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 w-24">Category</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 w-24">Date</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 w-28">Status</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">Notes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filteredFeatures.map(feature => (
              <tr key={feature.id} className="hover:bg-gray-50">
                <td className="px-4 py-3">
                  <button
                    onClick={() => toggleTested(feature.id)}
                    className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-colors ${
                      feature.tested
                        ? 'bg-green-500 border-green-500'
                        : 'border-gray-300 hover:border-gray-400'
                    }`}
                  >
                    {feature.tested && (
                      <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                  </button>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-sm text-gray-900">{feature.name}</span>
                    {/* Show source badge for dynamic features */}
                    {feature.isDynamic && feature.sourceType && (
                      <span className={`text-[9px] px-1.5 py-0.5 rounded font-medium ${
                        feature.sourceType === 'BUG' ? 'bg-red-100 text-red-600' :
                        feature.sourceType === 'ENHANCEMENT' ? 'bg-blue-100 text-blue-600' :
                        'bg-purple-100 text-purple-600'
                      }`}>
                        From {feature.sourceType.charAt(0) + feature.sourceType.slice(1).toLowerCase()}
                      </span>
                    )}
                    <button
                      onClick={(e) => openHistoryPopup(feature.id, feature.name, e)}
                      className="p-1 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                      title="View history"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </button>
                  </div>
                  <div className="text-xs text-gray-500 mt-0.5">{feature.description}</div>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {feature.filesModified.slice(0, 3).map((file, i) => (
                      <span key={i} className="text-[10px] px-1.5 py-0.5 bg-gray-100 text-gray-600 rounded">
                        {file.split('/').pop()}
                      </span>
                    ))}
                    {feature.filesModified.length > 3 && (
                      <span className="text-[10px] px-1.5 py-0.5 bg-gray-100 text-gray-600 rounded">
                        +{feature.filesModified.length - 3} more
                      </span>
                    )}
                  </div>
                  {/* Show linked bugs */}
                  {feature.bugs && feature.bugs.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {feature.bugs.map(bug => (
                        <span
                          key={bug.id}
                          className={`text-[10px] px-1.5 py-0.5 rounded ${
                            bug.status === 'RESOLVED' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                          }`}
                        >
                          Bug: {bug.status}
                        </span>
                      ))}
                    </div>
                  )}
                </td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-1 text-xs font-medium rounded ${getCategoryColor(feature.category)}`}>
                    {feature.category}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span className="text-xs text-gray-600">{feature.dateCreated}</span>
                </td>
                <td className="px-4 py-3">
                  <select
                    value={feature.status}
                    onChange={(e) => handleStatusChange(feature.id, e.target.value as Feature['status'])}
                    className={`text-xs px-2 py-1 rounded border-0 ${getStatusColor(feature.status)}`}
                  >
                    <option value="Not Tested">Not Tested</option>
                    <option value="Working">Working</option>
                    <option value="Bug Found">Bug Found</option>
                    <option value="Needs Refinement">Needs Refinement</option>
                  </select>
                </td>
                <td className="px-4 py-3">
                  <input
                    type="text"
                    value={feature.notes}
                    onChange={(e) => updateFeature(feature.id, { notes: e.target.value })}
                    placeholder="Add notes..."
                    className="w-full text-xs px-2 py-1 border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
