# Foundation Refinement - Implementation Plan

> **Document Created:** 2026-02-04
> **Purpose:** Comprehensive implementation guide for Foundation page enhancements
> **Branch:** `claude/review-foundation-docs-TTi9N`

---

## Table of Contents

1. [Overview](#overview)
2. [Current State](#current-state)
3. [Implementation Phases](#implementation-phases)
4. [Phase 1: Bug Fixes](#phase-1-bug-fixes-critical)
5. [Phase 2: Panel & Layout](#phase-2-panel--layout)
6. [Phase 3: Copilot Chat UX](#phase-3-copilot-chat-ux)
7. [Phase 4: Buttons & Versioning](#phase-4-buttons--versioning)
8. [Phase 5: Onboarding](#phase-5-onboarding)
9. [Technical Specifications](#technical-specifications)
10. [File Change Summary](#file-change-summary)

---

## Overview

### What We're Building

A refined Foundation page experience with:
- **Platform Explainer** - Onboarding screen for new projects
- **Sliding Copilot Panel** - Reduced width (~35%), proper spacing
- **Dashboard View** - Stacked visual card layout when panel is closed
- **Enhanced UX** - Progress indicators, keyboard shortcuts, inline editing
- **Expert Mode in Panel** - No separate page, everything in Copilot panel
- **Component-Based Versioning** - Save only changed components on mode switch

### Key Design Decisions (Confirmed)

| Decision | Confirmed Behavior |
|----------|-------------------|
| **Card editing** | Small edit icon (✏️) in corner of card → click to edit → save creates component version |
| **Card click behavior** | Clicking card body does NOT open editing - must use edit icon |
| **Revise/AI Refine buttons** | Small pills below status icon |
| **Panel open button** | "Strategy Copilot ✨" button (not arrow) |
| **Panel dimming** | ⚠️ NO background dimming when panel is open |
| **Progress bar location** | Top of page |
| **Sequential enforcement** | ✅ Keep for Copilot sessions (shows "Complete X first") |
| **Manual editing** | Edit icon only on COMPLETED cards (not pending/in-progress) |
| **Versioning** | Component-based (each component has own version) |
| **Mode switch save** | Only save components with changes |
| **Start Fresh** | Goes back to mode choice screen |
| **Coherence review** | Optional but recommended |
| **"By end of 202X"** | Editable field in dashboard view |
| **Core Values** | Each value has expansion button for behaviors |
| **Card border colors** | Gray (Pending), Indigo (In Progress), Emerald (Completed) |
| **Team Chat** | Dropdown from header (not separate panel) |

---

## Current State

### Branch: `claude/review-foundation-redesign-uqfHd` (merged)

The redesign branch includes:
- `SlidingCopilotPanel.tsx` - Unified panel for Guided + Expert modes
- 3-state card system (Pending → In Progress → Completed)
- Sequential component enforcement
- Revise popup with "Start Fresh" / "Review & Edit" options

### Known Bugs to Fix

| Bug | Description | Location |
|-----|-------------|----------|
| **Bug 1** | Coherence review freezes app | `app/api/foundation/coherence-review/route.ts` |
| **Bug 2** | "Start Fresh" in Revise popup doesn't work | `SlidingCopilotPanel.tsx` |
| **Bug 3** | Expert mode generation doesn't update card status | `FoundationPage.tsx` |

### Features to Adjust

| Feature | Current State | Target State | Location |
|---------|--------------|--------------|----------|
| Examples display | Shows 2 examples | Change to 3 examples | `SlidingCopilotPanel.tsx` line 1022: change `.slice(0, 2)` to `.slice(0, 3)` |

### Already Implemented (No Change Needed)

These features already exist in the current branch:
- ✅ 7 progress bars at bottom of chat (SlidingCopilotPanel.tsx lines 902-907)
- ✅ "Q1/7" question indicator (SlidingCopilotPanel.tsx line 757)
- ✅ Save Progress modal on panel close
- ✅ 3-state card system with color-coded borders
- ✅ Sequential enforcement ("Complete X first")
- ✅ Component status dots (1-5) in panel header

### Intentionally Removed Components

These were removed from main branch as part of the redesign:
- `EmbeddedGuidedSession.tsx` - Replaced by SlidingCopilotPanel
- `TabbedRightPanel.tsx` - Replaced by single-column card layout
- `GuidedSessionPanel.tsx` (modal) - Replaced by SlidingCopilotPanel (sliding)

---

## Implementation Phases

| Phase | Focus | Priority | Tasks |
|-------|-------|----------|-------|
| **Phase 1** | Bug Fixes | 🔴 Critical | 3 tasks |
| **Phase 2** | Panel & Layout | 🟠 High | 6 tasks |
| **Phase 3** | Copilot Chat UX | 🟡 Medium | 5 tasks |
| **Phase 4** | Buttons & Versioning | 🟡 Medium | 5 tasks |
| **Phase 5** | Onboarding | 🟢 Low | 2 tasks |

**Total: 19 tasks** (2 already exist in current branch)

---

## Phase 1: Bug Fixes (Critical)

### Task 1.1: Fix Coherence Review Freeze

**Problem:** App freezes when running coherence review. Model name `gemini-2.5-flash-preview-05-20` may be invalid or rate-limited.

**File:** `app/api/foundation/coherence-review/route.ts`

**Changes:**
```typescript
// Line 96 - Change model name
// FROM:
const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash-preview-05-20' })

// TO:
const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' })
```

**Additional Improvements:**
1. Add 30-second timeout handling
2. Better error catching with user-friendly messages
3. Test with sample Foundation content

**AI Instructions (Confirmed as sufficient):**
- Strategic alignment - Do components tell a cohesive story?
- Consistency - Any contradictions or conflicting messages?
- Completeness - Gaps in the strategic narrative?
- Clarity - Is strategic direction clear and actionable?

**Expected Output Format:**
```json
{
  "overallScore": 1-10,
  "summary": "2-3 sentence overall assessment",
  "alignmentStrengths": ["strength 1", "strength 2", "strength 3"],
  "potentialGaps": ["gap 1", "gap 2"],
  "suggestions": ["suggestion 1", "suggestion 2", "suggestion 3"]
}
```

---

### Task 1.2: Fix Start Fresh in Revise Popup

**Problem:** "Start Fresh" button in Revise popup doesn't work. Should save current version + clear + restart from question 1.

**File:** `components/copilot/SlidingCopilotPanel.tsx`

**Implementation:**
```typescript
const handleStartFresh = async (component: string) => {
  // 1. Save current component version if has content
  if (currentContent[component]?.trim()) {
    await fetch('/api/foundation/drafts/save-component-version', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        projectId,
        component,
        content: currentContent[component]
      })
    })
  }

  // 2. Clear the component content
  setCurrentContent(prev => ({ ...prev, [component]: '' }))

  // 3. Reset session to question 1
  setCurrentQuestionIndex(0)
  setSession(null)
  setChatMessages([])

  // 4. Restart guided session
  await startNewSession(component)
}
```

---

### Task 1.3: Fix Expert Mode Card Status

**Problem:** When user is in Guided mode with some cards in-progress, then switches to Expert mode and generates, the cards keep their Guided mode status instead of showing Complete.

**File:** `components/phases/foundation/FoundationPage.tsx`

**Implementation:**
```typescript
const handleExpertGenerationComplete = (generatedContent: FoundationContent) => {
  // 1. Update all content
  setCurrentContent(generatedContent)

  // 2. Reset ALL session states to 'completed'
  setSessionStates({
    'who-we-are': 'completed',
    'purpose': 'completed',
    'winning-aspiration': 'completed',
    'north-star': 'completed',
    'core-values': 'completed'
  })

  // 3. Set mode to review
  setFoundationMode('review')

  // 4. Clear expert mode source tracking
  setExpertModeSource({
    totalAnswers: expertParsedData?.stats.totalAnswers || 0,
    totalInterviewees: expertParsedData?.stats.totalInterviewees || 0,
    generatedAt: new Date()
  })
}
```

---

## Phase 2: Panel & Layout

### Task 2.1: Reduce Copilot Panel Width

**Current:** Panel is ~40-45% width
**Target:** ~35% width with proper spacing (no overlap)

**File:** `components/copilot/SlidingCopilotPanel.tsx`

**IMPORTANT: No Background Dimming**
The panel should slide in WITHOUT dimming or darkening the background. The left side (cards) must remain fully visible and interactive.

**Changes:**
```typescript
// Find panel container div and update width
// FROM:
className="fixed right-0 top-0 h-full w-[52%] ..."

// TO:
className="fixed right-0 top-0 h-full w-[35%] bg-white shadow-xl ..."

// IMPORTANT: Do NOT add backdrop/overlay that dims background
// NO: <div className="fixed inset-0 bg-black/50" />  ← Don't do this

// Add spacing between panel and cards
// In FoundationPage.tsx, when panel is open:
<div className={`transition-all duration-300 ${isPanelOpen ? 'mr-[37%]' : ''}`}>
  {/* Card content - remains fully visible and interactive */}
</div>
```

**Panel Styling (No Overlay):**
```typescript
// Correct panel implementation - no backdrop
<div
  className={`
    fixed right-0 top-0 h-full w-[35%]
    bg-white shadow-2xl border-l border-slate-200
    transform transition-transform duration-300 ease-out
    ${isOpen ? 'translate-x-0' : 'translate-x-full'}
    z-40
  `}
>
  {/* Panel content */}
</div>

// Cards area adjusts margin but is NOT covered by overlay
```

---

### Task 2.2: Create Dashboard View (Panel Closed)

**When:** Copilot panel is closed
**Layout:** Stacked visual card arrangement

**New File:** `components/foundation/FoundationDashboardView.tsx`

**Visual Layout:**
```
┌─────────────────────────────────────────────────────────────────────────┐
│  ⏱ Foundation In Progress: 3/5 Complete              [Start Fresh]     │  ← TOP
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  ┌─────────────────────────────────┐  ┌──────────────────────────────┐  │
│  │  WHO WE ARE                     │  │  By the end of [202X] [edit] │  │
│  │  ───────────────────────────    │  │  ┌──────────────────────┐    │  │
│  │  "We are a leading F&B          │  │  │ WINNING ASPIRATION   │    │  │
│  │   retail company operating      │  │  │ "To become the #1    │    │  │
│  │   across the GCC region..."     │  │  │  F&B destination..." │    │  │
│  │                                 │  │  │ ✓ Completed          │    │  │
│  │  ✓ Completed                    │  │  │ [Revise] [AI Refine] │    │  │
│  │  [Revise] [AI Refine]           │  │  └──────────────────────┘    │  │
│  ├─────────────────────────────────┤  │  ┌──────────────────────┐    │  │
│  │  PURPOSE                        │  │  │ NORTH STAR           │    │  │
│  │  ───────────────────────────    │  │  │ "100 outlets by      │    │  │
│  │  "To bring joy and memorable    │  │  │  2027..."            │    │  │
│  │   dining experiences..."        │  │  │ ○ Pending            │    │  │
│  │                                 │  │  └──────────────────────┘    │  │
│  │  ✓ Completed                    │  └──────────────────────────────┘  │
│  │  [Revise] [AI Refine]           │                                    │
│  └─────────────────────────────────┘                                    │
│                                                                         │
│  ┌───────────────────────────────────────────────────────────────────┐  │
│  │  CORE VALUES                                           ✓ Completed │  │
│  │  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐              │  │
│  │  │Excellence│ │Integrity │ │Innovation│ │ Customer │              │  │
│  │  │    ▼     │ │    ▼     │ │    ▼     │ │  First ▼ │              │  │
│  │  └──────────┘ └──────────┘ └──────────┘ └──────────┘              │  │
│  │  [Revise] [AI Refine]                                             │  │
│  └───────────────────────────────────────────────────────────────────┘  │
│                                                                         │
│                        [✨ Strategy Copilot]                            │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

**Component Structure:**
```typescript
interface FoundationDashboardViewProps {
  content: FoundationContent
  sessionStates: Record<string, 'in_progress' | 'completed'>
  onContentChange: (field: keyof FoundationContent, value: string) => void
  onRevise: (component: string) => void
  onAIRefine: (component: string) => void
  onStartFresh: () => void
  onOpenCopilot: () => void
  targetYear: string
  onTargetYearChange: (year: string) => void
}
```

---

### Task 2.3: Card Edit Icon & Inline Editing

**Behavior:**
- Small edit icon (✏️) appears in top-right corner of each card
- Clicking the edit icon opens inline editing mode for that card
- Clicking card body does NOT trigger editing
- When user saves, a new version is created for that component
- This bypasses sequential enforcement (user can edit any card via icon)

**Implementation:**
```typescript
// Card component with edit icon
const FoundationCard = ({ component, content, status, onEdit, onSave }) => {
  const [isEditing, setIsEditing] = useState(false)
  const [editedContent, setEditedContent] = useState(content)

  const handleSave = async () => {
    // Save creates a new version for this component
    await fetch('/api/foundation/drafts/save-component-version', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        projectId,
        component,
        content: editedContent
      })
    })
    onSave(component, editedContent)
    setIsEditing(false)
  }

  return (
    <div className="relative bg-white rounded-xl border ...">
      {/* Edit Icon - Top Right Corner - ONLY for completed cards */}
      {status === 'completed' && (
        <button
          onClick={() => setIsEditing(true)}
          className="absolute top-3 right-3 p-1.5 rounded-lg
                     text-slate-400 hover:text-slate-600 hover:bg-slate-100
                     transition-colors"
          title="Edit this component"
        >
          <Pencil className="w-4 h-4" />
        </button>
      )}

      {/* Card Header */}
      <div className="p-4">
        <h3 className="font-bold text-slate-800">{componentLabel}</h3>
        <p className="text-sm text-slate-500">{componentSubtitle}</p>
      </div>

      {/* Card Content */}
      <div className="px-4 pb-4">
        {isEditing ? (
          <div className="space-y-3">
            <textarea
              value={editedContent}
              onChange={(e) => setEditedContent(e.target.value)}
              className="w-full p-3 border border-indigo-200 rounded-lg
                         focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400
                         min-h-[120px] resize-none"
              autoFocus
            />
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => {
                  setEditedContent(content)
                  setIsEditing(false)
                }}
                className="px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                className="px-3 py-1.5 text-sm bg-indigo-600 text-white rounded-lg
                           hover:bg-indigo-700"
              >
                Save Version
              </button>
            </div>
          </div>
        ) : (
          <p className="text-slate-600 line-clamp-3">
            {content || 'Content will appear here after completion...'}
          </p>
        )}
      </div>

      {/* Status + Pills */}
      <div className="px-4 pb-4 flex items-center justify-between">
        <StatusBadge status={status} />
        {status === 'completed' && (
          <div className="flex gap-2">
            <button className="px-2.5 py-1 text-xs ...">Revise</button>
            <button className="px-2.5 py-1 text-xs ...">AI Refine</button>
          </div>
        )}
      </div>
    </div>
  )
}
```

**Key Points:**
- Edit icon visible ONLY on COMPLETED cards
- Save always creates a new component version for that component
- Cancel reverts to original content

---

### Task 2.4: Core Values Expansion

**Behavior:** Each value shows expand button, clicking reveals behaviors list

**Implementation:**
```typescript
interface CoreValue {
  name: string
  behaviors: string[]
}

const parseCorValues = (coreValuesText: string): CoreValue[] => {
  // Parse "Value 1: Excellence\n- Behavior 1\n- Behavior 2" format
  // Return array of { name, behaviors }
}

// Render each value with expand/collapse
{coreValues.map((value, index) => (
  <div key={index} className="bg-slate-100 rounded-lg p-3">
    <button
      onClick={() => toggleExpand(index)}
      className="flex items-center justify-between w-full"
    >
      <span className="font-semibold">{value.name}</span>
      <ChevronDown className={`w-4 h-4 transition-transform ${
        expanded[index] ? 'rotate-180' : ''
      }`} />
    </button>
    {expanded[index] && (
      <ul className="mt-2 space-y-1 text-sm text-slate-600">
        {value.behaviors.map((behavior, i) => (
          <li key={i}>• {behavior}</li>
        ))}
      </ul>
    )}
  </div>
))}
```

---

### Task 2.5: Progress Bar at Top

**Location:** Top of page, sticky

**Implementation:**
```typescript
// In FoundationPage.tsx or FoundationDashboardView.tsx
<div className="sticky top-0 z-10 bg-white border-b border-slate-200 p-4">
  <div className="flex items-center justify-between max-w-7xl mx-auto">
    <div className="flex items-center gap-3">
      <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center">
        <Clock className="w-4 h-4 text-indigo-600" />
      </div>
      <div>
        <p className="font-semibold text-slate-800">Foundation In Progress</p>
        <p className="text-sm text-slate-500">{completedCount}/5 Complete</p>
      </div>
    </div>
    <button
      onClick={handleStartFresh}
      className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-800
                 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
    >
      Start Fresh
    </button>
  </div>
</div>
```

---

### Task 2.6: Strategy Copilot Button

**Replace:** Arrow toggle icon
**With:** Proper "Strategy Copilot" button

**Implementation:**
```typescript
// When panel is closed, show prominent button
{!isPanelOpen && (
  <button
    onClick={() => setIsPanelOpen(true)}
    className="fixed bottom-8 right-8 px-6 py-4
               bg-gradient-to-r from-indigo-600 to-purple-600
               text-white font-semibold rounded-2xl
               shadow-lg shadow-indigo-200
               hover:shadow-xl hover:-translate-y-1
               transition-all duration-200
               flex items-center gap-3"
  >
    <Sparkles className="w-5 h-5" />
    Strategy Copilot
  </button>
)}
```

---

## Phase 3: Copilot Chat UX

### Task 3.1: Save Progress Modal

**When:** User clicks to close panel mid-session
**Shows:** Confirmation modal

**Implementation:**
```typescript
const handlePanelClose = () => {
  // Check if session has unanswered questions
  const hasUnansweredQuestions = session &&
    currentQuestionIndex < session.questions.length

  if (hasUnansweredQuestions) {
    setShowSaveProgressModal(true)
  } else {
    closePanelDirectly()
  }
}

// Modal component
<Modal isOpen={showSaveProgressModal} onClose={() => setShowSaveProgressModal(false)}>
  <div className="p-6 text-center">
    <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
      <Save className="w-6 h-6 text-slate-600" />
    </div>
    <h3 className="text-lg font-bold text-slate-800 mb-2">Save your progress?</h3>
    <p className="text-sm text-slate-500 mb-1">
      You've answered {answeredCount} of {totalQuestions} questions
    </p>
    <p className="text-sm text-slate-500 mb-6">
      Your answers are saved automatically. You can come back anytime by
      clicking "Continue" on the {componentLabel} section.
    </p>
    <div className="flex gap-3">
      <button
        onClick={() => setShowSaveProgressModal(false)}
        className="flex-1 px-4 py-2.5 border border-slate-200 rounded-lg
                   font-medium text-slate-700 hover:bg-slate-50"
      >
        Keep Going
      </button>
      <button
        onClick={() => {
          setShowSaveProgressModal(false)
          closePanelDirectly()
        }}
        className="flex-1 px-4 py-2.5 bg-indigo-600 text-white rounded-lg
                   font-medium hover:bg-indigo-700"
      >
        Continue Later
      </button>
    </div>
  </div>
</Modal>
```

---

### Task 3.2: ✅ ALREADY EXISTS - 7 Progress Bars

**Status:** Already implemented in current branch. No action needed.

**Location:** `SlidingCopilotPanel.tsx` lines 902-907

```typescript
// Already exists:
<div className="flex gap-1 mb-3">
  {Array.from({ length: totalQuestions }).map((_, i) => (
    <div
      key={i}
      className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${
        i < answeredCount ? 'bg-indigo-600' : 'bg-slate-200'
      }`}
    />
  ))}
</div>
```

---

### Task 3.3: ✅ ALREADY EXISTS - Question Indicator

**Status:** Already implemented as "Q1/7" format in current branch. No action needed.

**Location:** `SlidingCopilotPanel.tsx` line 757

```typescript
// Already exists:
{guidedViewState === 'chat' && `Q${currentQuestionIndex + 1}/${totalQuestions}`}
```

---

### Task 3.4: Change Examples Display from 2 to 3

**Problem:** Current branch displays only 2 examples, but main branch displays 3.

**File:** `components/copilot/SlidingCopilotPanel.tsx`

**Change:**
```typescript
// Line 1022
// FROM:
{message.examples.slice(0, 2).map((example, idx) => (

// TO:
{message.examples.slice(0, 3).map((example, idx) => (
```

**Note:** The data file already has 4 examples per question. This change only affects display.

---

### Task 3.5: Enhanced Generation Button

**Target:** Larger button with "Press Enter" hint and keyboard shortcut

**Implementation:**
```typescript
// Generation button with Enter shortcut
const handleKeyDown = (e: KeyboardEvent) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    if (isReadyToGenerate) {
      e.preventDefault()
      handleGenerate()
    }
  }
}

// Button UI
<button
  onClick={handleGenerate}
  disabled={!isReadyToGenerate || isGenerating}
  className="w-full py-4 bg-gradient-to-r from-indigo-600 to-purple-600
             text-white font-semibold rounded-xl
             shadow-lg shadow-indigo-200
             hover:shadow-xl hover:-translate-y-0.5
             transition-all duration-200
             disabled:opacity-50 disabled:cursor-not-allowed
             flex flex-col items-center gap-1"
>
  <span className="flex items-center gap-2">
    <Sparkles className="w-5 h-5" />
    Generate Content
  </span>
  <span className="text-xs text-indigo-200 font-normal">
    Press Enter to generate
  </span>
</button>
```

---

## Phase 4: Buttons & Versioning

### Task 4.1: Revise/AI Refine as Small Pills

**Current:** Large buttons on cards
**Target:** Small pill buttons below status icon

**Implementation:**
```typescript
// Card footer with status and pills
<div className="flex items-center justify-between mt-4 pt-3 border-t border-slate-100">
  {/* Status */}
  <div className="flex items-center gap-2">
    {status === 'completed' ? (
      <>
        <CheckCircle className="w-4 h-4 text-emerald-500" />
        <span className="text-sm font-medium text-emerald-600">Completed</span>
      </>
    ) : status === 'in_progress' ? (
      <>
        <Clock className="w-4 h-4 text-indigo-500" />
        <span className="text-sm font-medium text-indigo-600">In Progress</span>
      </>
    ) : (
      <>
        <Circle className="w-4 h-4 text-slate-300" />
        <span className="text-sm font-medium text-slate-400">Pending</span>
      </>
    )}
  </div>

  {/* Pills - only show when completed */}
  {status === 'completed' && (
    <div className="flex items-center gap-2">
      <button
        onClick={() => onRevise(component)}
        className="px-2.5 py-1 text-xs font-medium text-slate-600
                   bg-slate-100 hover:bg-slate-200 rounded-full transition-colors"
      >
        Revise
      </button>
      <button
        onClick={() => onAIRefine(component)}
        className="px-2.5 py-1 text-xs font-medium text-purple-600
                   bg-purple-50 hover:bg-purple-100 rounded-full transition-colors"
      >
        AI Refine
      </button>
    </div>
  )}
</div>
```

---

### Task 4.2: Start Fresh in Top Progress Bar

**Location:** Right side of top progress bar
**Behavior:** Save current versions → Clear → Go to mode choice

**Implementation:**
```typescript
const handleStartFreshFromProgressBar = async () => {
  // Show confirmation modal
  setShowStartFreshModal(true)
}

const confirmStartFresh = async () => {
  // 1. Save all components that have content
  const componentsToSave = Object.entries(currentContent)
    .filter(([_, value]) => value?.trim())
    .map(([key]) => key)

  for (const component of componentsToSave) {
    await fetch('/api/foundation/drafts/save-component-version', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        projectId,
        component,
        content: currentContent[component]
      })
    })
  }

  // 2. Clear all content
  setCurrentContent({
    whoWeAre: '',
    purpose: '',
    winningAspiration: '',
    northStar: '',
    coreValues: ''
  })

  // 3. Reset session states
  setSessionStates({})

  // 4. Go back to mode choice
  setFoundationMode('choice')

  setShowStartFreshModal(false)
}
```

---

### Task 4.3: Component-Based Version Save on Mode Switch

**When:** User switches between Guided ↔ Expert mode
**Behavior:** Only save components that have changes

**Implementation:**
```typescript
// Track original content when entering a mode
const [originalContent, setOriginalContent] = useState<FoundationContent | null>(null)

const handleModeSwitch = async (targetMode: 'expert' | 'guided') => {
  // Find components with changes
  const changedComponents = Object.keys(currentContent).filter(key => {
    const current = currentContent[key as keyof FoundationContent]
    const original = originalContent?.[key as keyof FoundationContent] || ''
    return current !== original && current?.trim()
  })

  if (changedComponents.length > 0) {
    // Show save prompt
    setPendingModeSwitch(targetMode)
    setChangedComponentsForSave(changedComponents)
    setShowModeSwitchSaveModal(true)
  } else {
    // No changes, switch directly
    proceedWithModeSwitch(targetMode)
  }
}

const saveChangedComponentsAndSwitch = async () => {
  for (const component of changedComponentsForSave) {
    await fetch('/api/foundation/drafts/save-component-version', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        projectId,
        component,
        content: currentContent[component as keyof FoundationContent]
      })
    })
  }

  proceedWithModeSwitch(pendingModeSwitch!)
}
```

---

### Task 4.4: Expert Mode in Copilot Panel

**Current:** Separate page for Expert mode
**Target:** Everything inside the Copilot panel

**Implementation:**
```typescript
// Expert mode view states
type ExpertViewState = 'upload' | 'preview' | 'generating' | 'complete'

// In SlidingCopilotPanel.tsx, add Expert mode views
{panelMode === 'expert' && (
  <>
    {expertViewState === 'upload' && (
      <ExpertUploadView
        onDownloadTemplate={handleDownloadTemplate}
        onFileUpload={handleFileUpload}
      />
    )}

    {expertViewState === 'preview' && parsedData && (
      <div className="p-4 space-y-4">
        {/* Template Summary */}
        <div className="bg-slate-50 rounded-xl p-4">
          <h4 className="font-semibold text-slate-800 mb-3">Template Summary</h4>
          <div className="grid grid-cols-2 gap-3">
            <div className="text-center p-3 bg-white rounded-lg">
              <p className="text-2xl font-bold text-slate-800">
                {parsedData.stats.totalComponents}
              </p>
              <p className="text-xs text-slate-500">Components</p>
            </div>
            <div className="text-center p-3 bg-white rounded-lg">
              <p className="text-2xl font-bold text-slate-800">
                {parsedData.stats.totalInterviewees}
              </p>
              <p className="text-xs text-slate-500">Interviewees</p>
            </div>
            <div className="text-center p-3 bg-emerald-50 rounded-lg">
              <p className="text-2xl font-bold text-emerald-600">
                {parsedData.stats.totalAnswers}
              </p>
              <p className="text-xs text-slate-500">Answers</p>
            </div>
            <div className="text-center p-3 bg-blue-50 rounded-lg">
              <p className="text-2xl font-bold text-blue-600">
                {parsedData.stats.fillRate}%
              </p>
              <p className="text-xs text-slate-500">Fill Rate</p>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <button
          onClick={() => setShowViewAnswersModal(true)}
          className="w-full px-4 py-3 border border-slate-200 rounded-xl
                     font-medium text-slate-700 hover:bg-slate-50"
        >
          View Answers
        </button>

        <button
          onClick={handleExpertGenerate}
          className="w-full px-4 py-4 bg-gradient-to-r from-indigo-600 to-purple-600
                     text-white font-semibold rounded-xl shadow-lg"
        >
          <Sparkles className="w-5 h-5 inline mr-2" />
          Generate Foundation
        </button>
      </div>
    )}

    {expertViewState === 'generating' && (
      <ExpertGeneratingView progress={expertGenerateProgress} />
    )}
  </>
)}
```

---

### Task 4.5: View Answers Popup Modal

**When:** User clicks "View Answers" in Expert mode preview
**Shows:** Modal with tabs for each component

**New File:** `components/foundation/ViewAnswersModal.tsx`

**Implementation:**
```typescript
interface ViewAnswersModalProps {
  isOpen: boolean
  onClose: () => void
  parsedData: ParsedExpertData
}

export function ViewAnswersModal({ isOpen, onClose, parsedData }: ViewAnswersModalProps) {
  const [activeTab, setActiveTab] = useState('who-we-are')

  const components = [
    { id: 'who-we-are', label: 'Who We Are' },
    { id: 'purpose', label: 'Purpose' },
    { id: 'winning-aspiration', label: 'Winning Aspiration' },
    { id: 'north-star', label: 'North Star' },
    { id: 'core-values', label: 'Core Values' }
  ]

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="lg">
      <div className="p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-slate-800">View Interview Answers</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mb-4 overflow-x-auto pb-2">
          {components.map(comp => (
            <button
              key={comp.id}
              onClick={() => setActiveTab(comp.id)}
              className={`px-3 py-1.5 text-sm font-medium rounded-lg whitespace-nowrap ${
                activeTab === comp.id
                  ? 'bg-indigo-100 text-indigo-700'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {comp.label}
            </button>
          ))}
        </div>

        {/* Answers List */}
        <div className="max-h-96 overflow-y-auto space-y-3">
          {parsedData.groupedAnswers[activeTab]?.map((answer, index) => (
            <div key={index} className="border-l-2 border-indigo-200 pl-4 py-2">
              <p className="text-xs font-medium text-indigo-600 mb-1">
                {answer.interviewTitle}
              </p>
              <p className="text-sm text-slate-700">{answer.answer}</p>
            </div>
          ))}
        </div>
      </div>
    </Modal>
  )
}
```

---

## Phase 5: Onboarding

### Task 5.1: Platform Explainer Screen

**When:** First time opening a new project
**Shows:** Full-page welcome/onboarding with Cmd+Enter shortcut

**New File:** `app/projects/[id]/onboarding/page.tsx`

**Implementation:**
```typescript
'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { use } from 'react'

export default function OnboardingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: projectId } = use(params)
  const router = useRouter()

  // Handle Cmd+Enter shortcut
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        handleStart()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  const handleStart = async () => {
    // Mark onboarding as completed
    await fetch(`/api/projects/${projectId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ onboardingCompleted: true })
    })

    // Navigate to Foundation
    router.push(`/projects/${projectId}/foundation`)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-indigo-50
                    flex items-center justify-center p-8">
      <div className="max-w-3xl text-center">
        {/* Logo/Icon */}
        <div className="w-20 h-20 bg-gradient-to-br from-indigo-500 to-purple-600
                        rounded-2xl flex items-center justify-center mx-auto mb-8
                        shadow-xl shadow-indigo-200">
          <Sparkles className="w-10 h-10 text-white" />
        </div>

        <h1 className="text-4xl font-black text-slate-900 mb-4">
          Welcome to Strategy Copilot
        </h1>

        <p className="text-lg text-slate-600 mb-12 max-w-xl mx-auto">
          Your strategic planning journey has 4 phases. Strategy Copilot will
          guide you through each one to ensure your outcomes match your needs.
        </p>

        {/* 4 Phases Visual */}
        <div className="flex items-center justify-center gap-4 mb-12">
          {[
            { num: 1, label: 'Foundation', icon: '🏛️' },
            { num: 2, label: 'Analysis', icon: '📊' },
            { num: 3, label: 'Strategy', icon: '🎯' },
            { num: 4, label: 'Plans', icon: '📋' }
          ].map((phase, index) => (
            <div key={phase.num} className="flex items-center">
              <div className="w-20 h-20 bg-white rounded-xl shadow-lg
                              flex flex-col items-center justify-center">
                <span className="text-2xl mb-1">{phase.icon}</span>
                <span className="text-xs font-semibold text-slate-600">{phase.label}</span>
              </div>
              {index < 3 && (
                <ChevronRight className="w-6 h-6 text-slate-300 mx-2" />
              )}
            </div>
          ))}
        </div>

        {/* Mode Explanation */}
        <div className="bg-white rounded-2xl p-6 mb-8 shadow-lg">
          <h3 className="font-bold text-slate-800 mb-4">Two Modes Available</h3>
          <div className="grid grid-cols-2 gap-4 text-left">
            <div className="p-4 bg-slate-50 rounded-xl">
              <div className="flex items-center gap-2 mb-2">
                <MessageCircle className="w-5 h-5 text-indigo-600" />
                <span className="font-semibold text-slate-800">Guided Mode</span>
              </div>
              <p className="text-sm text-slate-600">
                Answer questions step by step. Best for starting from scratch.
              </p>
            </div>
            <div className="p-4 bg-slate-50 rounded-xl">
              <div className="flex items-center gap-2 mb-2">
                <FileText className="w-5 h-5 text-purple-600" />
                <span className="font-semibold text-slate-800">Expert Mode</span>
              </div>
              <p className="text-sm text-slate-600">
                Upload interview data in bulk. Best when you have existing research.
              </p>
            </div>
          </div>
          <p className="text-sm text-slate-500 mt-4">
            You'll choose your preferred mode at each phase.
          </p>
        </div>

        {/* Start Button */}
        <button
          onClick={handleStart}
          className="px-12 py-5 bg-gradient-to-r from-indigo-600 to-purple-600
                     text-white text-lg font-bold rounded-2xl
                     shadow-xl shadow-indigo-200
                     hover:shadow-2xl hover:-translate-y-1
                     transition-all duration-200"
        >
          Start Your Strategic Journey
          <span className="block text-sm font-normal text-indigo-200 mt-1">
            ⌘ + Enter
          </span>
        </button>
      </div>
    </div>
  )
}
```

**Database Change:**
```prisma
// Add to Project model in schema.prisma
model Project {
  // ... existing fields
  onboardingCompleted Boolean @default(false)
}
```

**Redirect Logic:**
```typescript
// In Foundation page, check if onboarding needed
useEffect(() => {
  if (project && !project.onboardingCompleted) {
    router.push(`/projects/${projectId}/onboarding`)
  }
}, [project])
```

---

### Task 5.2: Foundation Phase Intro + Mode Choice

**Modify:** Existing `ModeChoiceScreen.tsx`
**Add:** Intro section explaining 5 components

**Implementation:**
```typescript
// In ModeChoiceScreen.tsx
return (
  <div className="max-w-3xl mx-auto py-12 px-8">
    {/* Intro Section */}
    <div className="text-center mb-12">
      <h1 className="text-3xl font-black text-slate-900 mb-4">
        Strategic Foundation
      </h1>
      <p className="text-lg text-slate-600 mb-8">
        Define your organization's identity through 5 key components
      </p>

      {/* 5 Components Visual */}
      <div className="flex flex-wrap justify-center gap-3 mb-8">
        {[
          { num: 1, label: 'Who We Are' },
          { num: 2, label: 'Purpose' },
          { num: 3, label: 'Winning Aspiration' },
          { num: 4, label: 'North Star' },
          { num: 5, label: 'Core Values' }
        ].map(comp => (
          <div key={comp.num} className="flex items-center gap-2 px-4 py-2
                                          bg-slate-100 rounded-full">
            <span className="w-6 h-6 bg-indigo-600 text-white text-xs
                            font-bold rounded-full flex items-center justify-center">
              {comp.num}
            </span>
            <span className="text-sm font-medium text-slate-700">{comp.label}</span>
          </div>
        ))}
      </div>
    </div>

    {/* Divider */}
    <div className="border-t border-slate-200 mb-8" />

    {/* Mode Choice Section */}
    <h2 className="text-xl font-bold text-slate-800 text-center mb-6">
      How would you like to build your Foundation?
    </h2>

    {/* Existing mode choice cards */}
    <div className="grid grid-cols-2 gap-6">
      {/* Guided Mode Card */}
      <button
        onClick={() => onSelectMode('guided')}
        className="p-6 bg-white rounded-2xl border-2 border-slate-200
                   hover:border-indigo-400 hover:shadow-lg transition-all text-left"
      >
        <MessageCircle className="w-10 h-10 text-indigo-600 mb-4" />
        <h3 className="text-lg font-bold text-slate-800 mb-2">Guided Mode</h3>
        <p className="text-sm text-slate-600 mb-4">
          Answer questions step by step with Strategy Copilot
        </p>
        <p className="text-xs text-slate-400">
          Best for: Starting from scratch
        </p>
      </button>

      {/* Expert Mode Card */}
      <button
        onClick={() => onSelectMode('expert')}
        className="p-6 bg-white rounded-2xl border-2 border-slate-200
                   hover:border-purple-400 hover:shadow-lg transition-all text-left"
      >
        <FileText className="w-10 h-10 text-purple-600 mb-4" />
        <h3 className="text-lg font-bold text-slate-800 mb-2">Expert Mode</h3>
        <p className="text-sm text-slate-600 mb-4">
          Upload interview data and generate in bulk
        </p>
        <p className="text-xs text-slate-400">
          Best for: Existing research data
        </p>
      </button>
    </div>
  </div>
)
```

---

## Technical Specifications

### New API Endpoint Needed

**POST `/api/foundation/drafts/save-component-version`**

```typescript
// app/api/foundation/drafts/save-component-version/route.ts
import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function POST(request: NextRequest) {
  try {
    const { projectId, component, content } = await request.json()

    // Get current version for this component
    const existingVersions = await prisma.foundationDraftVersion.findMany({
      where: {
        projectId,
        // Filter by component if tracking separately
      },
      orderBy: { version: 'desc' },
      take: 1
    })

    const newVersion = (existingVersions[0]?.version || 0) + 1

    // Create new version for this component
    const draftVersion = await prisma.foundationDraftVersion.create({
      data: {
        projectId,
        version: newVersion,
        [component]: content,
        // Other components stay null (partial save)
      }
    })

    return Response.json({ success: true, data: { draftVersion } })
  } catch (error) {
    return Response.json({ success: false, error: 'Failed to save version' }, { status: 500 })
  }
}
```

### Database Schema Addition

```prisma
// Add to schema.prisma

model Project {
  // ... existing fields
  onboardingCompleted Boolean @default(false)
  targetYear          String?  @default("202X")  // For "By end of 202X" field
}
```

---

## File Change Summary

| File | Action | Description |
|------|--------|-------------|
| `app/api/foundation/coherence-review/route.ts` | Modify | Fix model name, add timeout |
| `components/copilot/SlidingCopilotPanel.tsx` | Modify | Reduce width, add Expert mode views, progress bars, etc. |
| `components/phases/foundation/FoundationPage.tsx` | Modify | Add dashboard view toggle, inline editing, top progress bar |
| `components/foundation/FoundationDashboardView.tsx` | **Create** | New dashboard layout for panel-closed state |
| `components/foundation/ViewAnswersModal.tsx` | **Create** | Modal for Expert mode answer review |
| `app/projects/[id]/onboarding/page.tsx` | **Create** | Platform explainer screen |
| `components/foundation/ModeChoiceScreen.tsx` | Modify | Add intro section with 5 components |
| `lib/copilot/questions/foundation.ts` | Modify | Restore 3 examples per question |
| `app/api/foundation/drafts/save-component-version/route.ts` | **Create** | New API for component-level versioning |
| `prisma/schema.prisma` | Modify | Add `onboardingCompleted`, `targetYear` fields |

---

## Implementation Checklist

### Phase 1: Bug Fixes (Critical)
- [ ] Task 1.1: Fix Coherence Review freeze (model name)
- [ ] Task 1.2: Fix "Start Fresh" in Revise popup
- [ ] Task 1.3: Fix Expert Mode card status update

### Phase 2: Panel & Layout
- [ ] Task 2.1: Reduce panel width to ~35%
- [ ] Task 2.2: Create Dashboard view component
- [ ] Task 2.3: Implement inline card editing
- [ ] Task 2.4: Add Core Values expansion
- [ ] Task 2.5: Move progress bar to top
- [ ] Task 2.6: Create Strategy Copilot button

### Phase 3: Copilot Chat UX
- [ ] Task 3.1: Implement Save Progress modal
- [x] Task 3.2: ✅ Already exists - 7 progress bars
- [x] Task 3.3: ✅ Already exists - "Q1/7" indicator
- [ ] Task 3.4: Change examples display from 2 to 3
- [ ] Task 3.5: Enhance Generation button with Enter shortcut

### Phase 4: Buttons & Versioning
- [ ] Task 4.1: Restyle Revise/AI Refine as small pills
- [ ] Task 4.2: Add Start Fresh to top progress bar
- [ ] Task 4.3: Implement component-based version save
- [ ] Task 4.4: Move Expert Mode into Copilot panel
- [ ] Task 4.5: Create View Answers popup modal

### Phase 5: Onboarding
- [ ] Task 5.1: Create Platform Explainer screen
- [ ] Task 5.2: Enhance Mode Choice with intro section

---

## Notes

- **Status icons**: Keep existing design (Completed ✓, In Progress, Pending)
- **Clicking cards**: Does NOT open editing - must use edit icon in corner (only on completed cards)
- **"By end of 202X"**: Must be an editable field
- **Versioning**: Component-based (each component can have different version)
- **Mode switch**: Only save components that have changes
- **Coherence review**: Optional but recommended (score threshold not enforced)

---

*Document created for Foundation Refinement implementation. Use this as reference for a separate implementation session.*
