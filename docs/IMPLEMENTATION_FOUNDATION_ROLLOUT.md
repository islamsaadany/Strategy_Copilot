# Implementation Instructions: Foundation Rollout & Expert Mode Redesign

> **Purpose:** This document provides step-by-step implementation instructions for rolling out the Copilot Flow across all Foundation components and redesigning the Expert Mode with template-based workflow.
>
> **Reference:** See `docs/COPILOT_FLOW.md` Section 21 for complete design specifications.
>
> **Created:** February 2026

---

## Quick Start for New Session

**Copy this prompt to start a new implementation session:**

```
I need to implement the Foundation Rollout & Expert Mode Redesign as documented in docs/COPILOT_FLOW.md Section 21.

Please read the following files to understand the context:
1. docs/COPILOT_FLOW.md (especially Section 21)
2. docs/IMPLEMENTATION_FOUNDATION_ROLLOUT.md (this file)
3. CLAUDE.md for project guidelines
4. PROJECT_DETAILS.md for architecture overview

Then start implementation with Phase [X] as described in the implementation document.
```

---

## Implementation Overview

### What We're Building

1. **Copilot Enhancements**
   - Post-completion flow with "Save & Continue" / "Save & Exit" options
   - Foundation celebration modal when all 5 components complete

2. **Expert Mode Redesign**
   - Choice screen (Expert vs Copilot) as entry point
   - Excel template download (5 rows × 20 columns)
   - Template upload & parsing
   - AI synthesis of multiple interview answers
   - Single-column Review & Refine UI (replacing left/right panels)

3. **Refinement Chat**
   - Per-component refinement chat panel
   - Quick refinement buttons (concise, professional, etc.)
   - Chat history management

4. **Hybrid Mode Support**
   - Allow mixing Expert + Copilot per component
   - Mode switch warning with archive
   - Progress indicator showing mode per component

5. **Version System**
   - Keep auto-save for drafts
   - Manual "Save Version" for checkpoints

---

## Implementation Phases

### Phase 1: Copilot Post-Completion Flow (Small Effort)

**Goal:** Add "Save & Continue" and "Save & Exit" options after Copilot generates content.

**File to modify:** `components/copilot/GuidedSessionPanel.tsx`

**Changes:**
1. Find the `ReviewView` component/section (where generated content is shown)
2. Replace single "Apply to Foundation" button with two options:
   - "Save & Continue to [Next Component]" - applies content and opens next component's guided session
   - "Save & Exit" - applies content and closes panel
3. Add component order logic:
   ```typescript
   const COMPONENT_ORDER = ['who-we-are', 'purpose', 'winning-aspiration', 'north-star', 'core-values']
   const currentIndex = COMPONENT_ORDER.indexOf(currentComponent)
   const nextComponent = COMPONENT_ORDER[currentIndex + 1]
   const isLastComponent = currentIndex === COMPONENT_ORDER.length - 1
   ```
4. For last component (Core Values), "Save & Continue" becomes "Save & Complete Foundation" → triggers celebration

**Visual Reference:** See COPILOT_FLOW.md Section 21.3

---

### Phase 2: Foundation Celebration Modal (Small Effort)

**Goal:** Show celebration when all 5 Foundation components are completed.

**New file:** `components/foundation/FoundationCelebration.tsx`

**Implementation:**
1. Create modal component with:
   - 🎉 emoji and "Foundation Complete!" heading
   - Checklist of all 5 components (all checked)
   - Two buttons: "Review Foundation" and "Continue to Situational Analysis"
2. Trigger modal when:
   - Last component saved via Copilot "Save & Complete Foundation"
   - OR all 5 components have content (detected on page load)

**File to modify:** `components/phases/foundation/FoundationPage.tsx`
- Add state for showing celebration modal
- Add logic to detect Foundation completion
- Import and render `FoundationCelebration` component

**Visual Reference:** See COPILOT_FLOW.md Section 21.4

---

### Phase 3: Choice Screen (Medium Effort)

**Goal:** Show Expert vs Copilot choice when user enters Foundation.

**New file:** `components/foundation/ModeChoiceScreen.tsx`

**Implementation:**
1. Create two-card layout:
   - Left card: Expert Mode (📄 icon)
   - Right card: Copilot Mode (💬 icon)
2. Each card shows:
   - Title and description
   - Bullet points of what's included
   - "Best for..." tagline
3. On card click: set mode and show appropriate UI

**File to modify:** `components/phases/foundation/FoundationPage.tsx`
1. Add state: `mode: 'choice' | 'expert' | 'copilot' | 'review'`
2. Show choice screen when Foundation is empty
3. Show review screen when Foundation has content
4. Track mode selection per session

**Logic:**
```typescript
// Determine initial view
const hasContent = Object.values(foundationContent).some(c => c.trim())
const initialMode = hasContent ? 'review' : 'choice'
```

**Visual Reference:** See COPILOT_FLOW.md Section 21.2

---

### Phase 4: Excel Template Creation & Download (Medium Effort)

**Goal:** Generate and serve Excel template for Expert Mode.

**New files:**
- `lib/templates/foundation-template.ts` - Template generation logic
- `app/api/foundation/template/download/route.ts` - Download endpoint

**Template Structure:**
- Sheet 1: "Instructions" - How to use the template
- Sheet 2: "Foundation" - 5 rows × 21 columns (Component + 20 answer columns)

**Implementation:**
1. Use `exceljs` library (already in project)
2. Create template with:
   ```typescript
   const headers = ['Component', 'CEO', 'CFO', 'COO', 'CHRO', 'CTO', 'CMO', 'VP Sales',
                    'VP Ops', 'Director 1', 'Director 2', 'Manager 1', 'Manager 2',
                    'Team Lead 1', 'Team Lead 2', 'Employee 1', 'Employee 2',
                    'Stakeholder 1', 'Stakeholder 2', 'Other 1', 'Other 2']
   const components = ['Who We Are', 'Purpose', 'Winning Aspiration', 'North Star', 'Core Values']
   ```
3. Style cells: headers bold, first column frozen, light blue header row
4. Add Instructions sheet with usage guide

**API Response:**
```typescript
// GET /api/foundation/template/download
// Returns Excel file as blob with proper headers
return new Response(buffer, {
  headers: {
    'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'Content-Disposition': 'attachment; filename="Foundation_Interview_Template.xlsx"'
  }
})
```

**Visual Reference:** See COPILOT_FLOW.md Section 21.6

---

### Phase 5: Template Upload & Parsing (Medium Effort)

**Goal:** Parse uploaded Excel template and extract answers.

**New file:** `lib/templates/foundation-parser.ts`

**Implementation:**
1. Use `exceljs` to read uploaded file
2. Find "Foundation" sheet
3. Parse rows:
   ```typescript
   interface ParsedTemplate {
     component: string
     answers: {
       role: string
       content: string
     }[]
   }[]
   ```
4. Filter out empty cells
5. Validate component names match expected values

**Error Handling:**
- Invalid file format → "Please upload a valid Excel file"
- Missing Foundation sheet → "Template format not recognized"
- No answers found → "Template appears to be empty"

**File to modify:** `components/foundation/ExpertMode.tsx` (created in Phase 7)
- Add dropzone for file upload
- Call parser on file drop
- Show preview of parsed data

---

### Phase 6: Expert Mode AI Generation (Medium Effort)

**Goal:** Generate Foundation content from parsed template using AI.

**New file:** `app/api/foundation/expert/generate/route.ts`

**Implementation:**
1. Receive parsed template data
2. For each component, build prompt:
   ```typescript
   const prompt = `
   You are receiving multiple interview answers from different stakeholders.

   Component: ${component}

   Interview Answers:
   ${answers.map(a => `- ${a.role}: "${a.content}"`).join('\n')}

   Synthesize these perspectives into a unified, coherent ${component} statement.
   Identify common themes, reconcile differences, and create content that
   represents the organization's collective voice.

   ${FOUNDATION_INSTRUCTIONS.components[componentKey].requirements}

   Output only the final ${component} content.
   `
   ```
3. Stream response for each component
4. Use existing `generateWithGeminiStream` function

**Response Format:**
```typescript
// Streaming SSE events
{ type: 'start', component: 'who-we-are' }
{ type: 'chunk', component: 'who-we-are', text: '...' }
{ type: 'complete', component: 'who-we-are', content: '...' }
{ type: 'start', component: 'purpose' }
// ... repeat for all 5 components
{ type: 'done' }
```

---

### Phase 7: Expert Mode Review & Refine UI (Medium Effort)

**Goal:** Create single-column review UI for Expert Mode.

**New files:**
- `components/foundation/ExpertMode.tsx` - Main container
- `components/foundation/ExpertReviewView.tsx` - Review UI

**Implementation:**

1. **ExpertMode.tsx** - Three states:
   - `upload`: Show template download + upload dropzone
   - `generating`: Show progress spinner
   - `review`: Show generated content

2. **ExpertReviewView.tsx**:
   ```tsx
   <div className="space-y-6">
     {components.map(component => (
       <ComponentCard
         key={component.id}
         title={component.label}
         content={content[component.id]}
         onEdit={(newContent) => updateContent(component.id, newContent)}
         onRefine={() => openRefinementChat(component.id)}
       />
     ))}

     <VersionBar
       draftStatus="auto-saved 2 min ago"
       versions={versions}
       onSaveVersion={saveVersion}
     />

     <div className="flex justify-between">
       <Button onClick={uploadNewTemplate}>Upload New Template</Button>
       <Button onClick={completeFoundation}>Complete Foundation</Button>
     </div>
   </div>
   ```

3. **ComponentCard** - Each component shows:
   - Title with [💬 Refine] button
   - Editable content area
   - [Edit ✏️] toggle for inline editing

**Visual Reference:** See COPILOT_FLOW.md Section 21.5 (Step 3)

---

### Phase 8: Refinement Chat Panel (Medium Effort)

**Goal:** Per-component refinement chat in slideout panel.

**New files:**
- `components/foundation/RefinementChatPanel.tsx`
- `app/api/foundation/refine/route.ts`

**Implementation:**

1. **RefinementChatPanel.tsx**:
   - Slideout panel (similar to GuidedSessionPanel)
   - Shows current content at top
   - Quick refinement buttons: [Make concise] [More professional] [Add specifics] [Simplify]
   - Chat messages area
   - Input field with Send button
   - Response shows with [Apply] [Try Again] [Keep Original] buttons

2. **API Endpoint:**
   ```typescript
   // POST /api/foundation/refine
   const prompt = `
   Current ${component} content:
   "${currentContent}"

   User's refinement request: "${refinementRequest}"

   ${chatHistory.length > 0 ? `Previous conversation:\n${formatHistory(chatHistory)}` : ''}

   Provide a refined version that addresses the user's request.
   Output only the refined content.
   `
   ```

3. **Chat History Management:**
   - Store last 5 messages per component
   - Clear on "Apply" action

**Visual Reference:** See COPILOT_FLOW.md Section 21.7

---

### Phase 9: Mode Switch Warning & Hybrid Support (Small Effort)

**Goal:** Allow switching modes with warning, track mode per component.

**New file:** `components/foundation/ModeSwitchWarning.tsx`

**Implementation:**

1. **ModeSwitchWarning Modal:**
   - Show when user tries to switch modes for a component with existing data
   - Explain what will happen (archive, start fresh)
   - Buttons: [Cancel] [View My Answers] [Switch]

2. **Hybrid Mode Tracking:**
   - Add to database schema or local state:
     ```typescript
     interface ComponentState {
       component: string
       mode: 'expert' | 'copilot' | null
       status: 'not_started' | 'in_progress' | 'complete'
       content: string
       archivedSessions?: GuidedSession[]
     }
     ```

3. **Progress Indicator:**
   - Show mode badge next to each component
   - 📄 for Expert, 💬 for Copilot

**Visual Reference:** See COPILOT_FLOW.md Section 21.8

---

### Phase 10: Version System Integration (Small Effort)

**Goal:** Ensure auto-save and manual versioning work with new UI.

**Changes:**
1. Auto-save already exists - verify it works with new components
2. Add "Save Version" button to ExpertReviewView
3. Add version pills to view/load previous versions
4. Track which input (template/session) produced which version

---

## File Summary

### New Files to Create

| File | Phase | Purpose |
|------|-------|---------|
| `components/foundation/FoundationCelebration.tsx` | 2 | Completion celebration modal |
| `components/foundation/ModeChoiceScreen.tsx` | 3 | Expert vs Copilot choice |
| `components/foundation/ExpertMode.tsx` | 7 | Template upload & review container |
| `components/foundation/ExpertReviewView.tsx` | 7 | Single-column review UI |
| `components/foundation/RefinementChatPanel.tsx` | 8 | Per-component refinement chat |
| `components/foundation/ModeSwitchWarning.tsx` | 9 | Mode switch warning modal |
| `components/foundation/FoundationProgress.tsx` | 9 | Progress with mode badges |
| `lib/templates/foundation-template.ts` | 4 | Excel template generation |
| `lib/templates/foundation-parser.ts` | 5 | Excel template parsing |
| `app/api/foundation/template/download/route.ts` | 4 | Template download endpoint |
| `app/api/foundation/expert/generate/route.ts` | 6 | AI generation from template |
| `app/api/foundation/refine/route.ts` | 8 | Per-component refinement |

### Files to Modify

| File | Changes |
|------|---------|
| `components/copilot/GuidedSessionPanel.tsx` | Add post-completion options |
| `components/phases/foundation/FoundationPage.tsx` | Add choice screen, hybrid support, celebration trigger |
| `lib/ai/prompts/instructions/foundation.ts` | Add synthesis prompt for multi-answer |
| `prisma/schema.prisma` | Add `sourceMode` field (optional, can use local state) |

---

## Testing Checklist

### Phase 1-2 (Copilot Enhancements)
- [ ] "Save & Continue" advances to next component
- [ ] "Save & Exit" closes panel and saves content
- [ ] Last component shows "Save & Complete Foundation"
- [ ] Celebration modal appears when all 5 complete
- [ ] "Continue to Situational Analysis" navigates correctly

### Phase 3-7 (Expert Mode)
- [ ] Choice screen appears for new Foundation
- [ ] Template downloads correctly
- [ ] Template can be uploaded
- [ ] Multiple templates can be uploaded
- [ ] AI generates all 5 components from template
- [ ] Generated content is editable
- [ ] Content auto-saves

### Phase 8 (Refinement Chat)
- [ ] Refine button opens panel
- [ ] Quick refinement buttons work
- [ ] Custom refinement requests work
- [ ] "Apply" updates content
- [ ] Chat history is maintained

### Phase 9-10 (Hybrid & Versions)
- [ ] Can switch from Copilot to Expert
- [ ] Warning modal appears with existing data
- [ ] Mode badges show correctly
- [ ] Save Version creates checkpoint
- [ ] Can load previous versions

---

## Notes

1. **Build Check:** Run `npx tsc --noEmit` after each phase to catch type errors
2. **Feature Log:** Add new feature to Testing Log when implementation complete
3. **Commit Strategy:** Commit after each phase completion
4. **Branch:** Work on the designated session branch, merge to main when complete

---

*Last Updated: February 2026*
