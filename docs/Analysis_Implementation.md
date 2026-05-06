# Analysis Phase Implementation Plan

> Documentation of the Analysis (Situational Analysis / SWOT) page — original redesign, the enhanced guided flow integrating Micro, Macro, and Functional analysis into the Copilot Panel, UX refinements, and Expert Mode design.

---

## Table of Contents

1. [Overview](#overview)
2. [Phase 1: Foundation Alignment (Completed)](#phase-1-foundation-alignment-completed)
3. [Phase 2: Enhanced Guided Flow (Completed)](#phase-2-enhanced-guided-flow-completed)
4. [Phase 3: UX Fixes & Design Alignment (Completed)](#phase-3-ux-fixes--design-alignment-completed)
5. [Phase 4: Expert Mode — Document Validation Flow (In Progress)](#phase-4-expert-mode--document-validation-flow-in-progress)
6. [Phase 5: Infrastructure & Reliability Fixes (Completed)](#phase-5-infrastructure--reliability-fixes-completed)
7. [Phase 6: UI Polish, Navigation & Session Persistence (Completed)](#phase-6-ui-polish-navigation--session-persistence-completed)
8. [Complete User Flow](#complete-user-flow)
9. [Contextual Progress Stepper](#contextual-progress-stepper)
10. [Prompt/Skip Screens](#promptskip-screens)
11. [Micro Analysis Integration](#micro-analysis-integration)
12. [Macro Analysis Integration](#macro-analysis-integration)
13. [Functional/Department Analysis Integration](#functionaldepartment-analysis-integration)
14. [Updated General SWOT Generation](#updated-general-swot-generation)
15. [Later from Tabs — Merge Flow](#later-from-tabs--merge-flow)
16. [Landing Page Updates](#landing-page-updates)
17. [Component Architecture](#component-architecture)
18. [Files to Modify](#files-to-modify)
19. [Technical Implementation Details](#technical-implementation-details)
20. [Implementation Order](#implementation-order)

---

## Overview

### Original Objective (Phase 1 — Completed)
Redesign the Situational Analysis page to match the Foundation page's UX (push-panel, progress stepper, "Let's Begin", examples, summary/review, "Save & Continue").

### Enhanced Objective (Phase 2 — Completed)
Extend the guided Copilot Panel flow to include **Micro (Porter's 5 Forces)**, **Macro (DESTEP)**, and **Functional (Department SWOT)** analysis steps — all inside the same panel — before generating the General SWOT. The General SWOT generation will consume all available context (SWOT answers + Micro results + Macro results + Department results + Documents).

### UX Refinement Objective (Phase 3 — Completed)
Fix bugs and align the copilot panel with Design_Elements spec. Includes SWOT status card completion tracking, settings page stability, SWOT item card layout, edit mode UX, revise button behavior, and copilot panel visual alignment.

### Expert Mode Objective (Phase 4 — In Progress)
Build a proper Expert Mode flow for the Analysis phase: template download → upload → AI validation → gap resolution → generation. Follows the same template-based pattern established in Foundation's Expert Mode (COPILOT_FLOW.md Section 21). **Core implementation complete** — all 13 steps built, pending full E2E testing.

### Branches
- **Phase 2 Branch**: `claude/review-project-files-ndTy1`
- **Phase 3-4 Branch**: `claude/review-situational-analysis-WLbbA`

---

## Phase 1: Foundation Alignment (Completed)

> This phase has been implemented and merged. Documented here for reference.

### What Was Done
- Panel width changed from fixed `450px` to percentage-based (`w-[35%]`, `mr-[37%]`)
- Progress stepper added (S→W→O→T, 4 circles)
- "Let's Begin" experience added per SWOT category
- "Examples to inspire you" added (3 per question)
- Summary view with editable answers
- "Save & Continue to Next" flow between S→W→O→T
- Landing page with visual flow indicator and mode cards (Guided / Expert)

### Files Modified (Phase 1)
| File | Changes |
|------|---------|
| `components/analysis/AnalysisCopilotPanel.tsx` | Complete rewrite with panel features |
| `components/analysis/AnalysisLandingView.tsx` | Simplified with flow indicator |
| `components/phases/analysis/AnalysisPage.tsx` | Updated margin to percentage-based |

---

## Phase 2: Enhanced Guided Flow (Completed)

### Implementation Progress

| Step | Description | Status | Notes |
|------|-------------|--------|-------|
| 1 | Phase System, Prompt Screens, Contextual Stepper in CopilotPanel | ✅ Done | Full rewrite of AnalysisCopilotPanel.tsx (~2000+ lines) |
| 2 | Micro Q&A in Panel | ✅ Done | 5 questions with examples, summary, generation via `/api/analysis/micro/generate` |
| 3 | Macro Q&A in Panel | ✅ Done | 6 questions with examples, summary, generation via `/api/analysis/macro/generate` |
| 4 | Functional Q&A in Panel | ✅ Done | Per-department 2-question flow, dynamic stepper, generation call |
| 5 | Contextual Progress Stepper | ✅ Done | Phase-aware stepper (SWOT / Micro-Macro / Functional / Final) |
| 6 | Update Landing Page | ✅ Done | 9 numbered steps with required/recommended/optional styling |
| 7 | Update General SWOT Generation | ✅ Done | Enriched prompt builders + API fetches Micro/Macro/Dept context |
| 8 | Later from Tabs — Merge Flow | ✅ Done | MergePromptModal component + wired into MicroAnalysisTab & MacroAnalysisTab |
| 9 | Testing & Verification | ✅ Done | TypeScript check passed. User testing in progress. |

**Commit**: `feat: Enhanced guided flow with Micro/Macro/Functional analysis integration`
**Branch**: `claude/review-project-files-ndTy1`

### Known Issues / Remaining Work from Phase 2

1. ~~**`/api/swot/department/generate-stream/route.ts`**~~ — **RESOLVED (Phase 6).** The endpoint already accepted `guidedAnswers`; the docs were outdated.
2. ~~**Department SWOT merge prompt**~~ — **RESOLVED (Phase 6).** Added `useEffect` in `DepartmentSwotTab` to detect generation completion and trigger `MergePromptModal`.
3. ~~**Feature log entry**~~ — **RESOLVED (Phase 6).** Added 7 feature log entries to `TestingLogTab.tsx`.
4. ~~**Expert Mode bug**~~ — **RESOLVED (Phase 4).** Expert Mode now has its own distinct flow with `ExpertStep` type and separate routing.

---

## Phase 3: UX Fixes & Design Alignment (Completed)

> This phase addressed bugs found during user testing and aligned the copilot panel with the Design_Elements spec.

### Fixes Implemented

| # | Fix | Root Cause | Solution | Files Modified |
|---|-----|-----------|----------|----------------|
| 1 | SWOT status cards not updating when copilot finishes a category | `fetchGuidedSessions()` only called on page load and panel close, not during phase transitions | Added `fetchGuidedSessions()` call inside `handleCopilotPhaseChange` | `AnalysisPage.tsx` |
| 2 | Settings page crash when clicking Departments tab | API returns `null` for unset JSON array fields, spread operator overrides default `[]` causing `.length`/`.map()` on null | Added `Array.isArray()` guards for all array fields (departments, committeeMembers, customTerminology, topicsToEmphasize, topicsToExclude) | `SettingsPage.tsx` |
| 3 | "Configure departments" link goes to general settings instead of Departments tab | Link used `/settings` without tab param | Added `?tab=departments` query param to link + added `useSearchParams()` support to SettingsPage for tab routing | `SettingsPage.tsx`, `AnalysisCopilotPanel.tsx` |
| 4 | SWOT item descriptions not filling width (whitespace) | Hover action icons (opacity-0) taking layout space even when invisible | Made icons absolutely positioned floating overlay with `bg-white/90 backdrop-blur-sm` that only appears on hover | `AnalysisPage.tsx` (SwotItemCard) |
| 5 | Edit mode shows "Remove" and "Done" instead of proper labels | Misleading button text | Changed to "Cancel" and "Save" for both General SWOT `SwotItemCard` and `DepartmentSwotItemCard` | `AnalysisPage.tsx` |
| 6 | Revise button opens copilot generically instead of at specific category | `handleReviseCategory` just opened copilot without targeting the category | Added `reviseCategory` prop to CopilotPanel + effect to navigate to that category's summary view when panel opens in revise mode | `AnalysisPage.tsx`, `AnalysisCopilotPanel.tsx` |
| 7 | Shallow answer validation | No validation for brief answers | Added word count check (<6 words triggers prompt). User can "Add More Detail" or "Continue Anyway" | `AnalysisCopilotPanel.tsx` |

### Design_Elements Alignment Changes

| Element | Before | After | Spec Reference |
|---------|--------|-------|----------------|
| Close button | ✕ icon | Chevron (‹) icon | Design_Elements: panel close |
| Tip icon | Asterisk (*) | 💡 Lamp emoji | Design_Elements: tip styling |
| Summary button | Flat | Gradient background + lift shadow on hover | Design_Elements: CTA buttons |
| Shortcut badge | Default | `bg-white/20` transparent style | Design_Elements: badges |
| Stepper circles | `w-7 h-7` | `w-6 h-6` (more compact) | Design_Elements: stepper |
| Stepper connectors | Default | `w-3` narrower connectors | Design_Elements: stepper |
| Header icons | `rounded-xl` | `rounded-full` (circle) | Design_Elements: icon containers |
| Textarea | `rounded-xl` | `rounded-lg` | Design_Elements: input fields |

### Commits (Phase 3)

```
3c33c7a fix: SWOT status cards, settings crash, and departments navigation
af432ff fix: SWOT card layout, edit buttons, revise behavior, and copilot panel alignment
f988761 fix: type error - wrap handleSubmitAnswer in arrow function for onClick
```

**Branch**: `claude/review-situational-analysis-WLbbA`

### Files Modified (Phase 2)

| File | Changes |
|------|---------|
| `components/analysis/AnalysisCopilotPanel.tsx` | Complete rewrite — phases, contextual stepper, Micro/Macro/Functional Q&A, prompt screens, generation calls, success states. Type annotations added for all callbacks. |
| `components/analysis/AnalysisLandingView.tsx` | Updated flow indicator from 6 to 9 numbered steps with required (indigo solid) / recommended (violet solid) / optional (dashed) styling |
| `components/analysis/MergePromptModal.tsx` | **NEW** — Reusable modal with radio options for "Create New Version" / "Update Current Version" |
| `components/phases/analysis/AnalysisPage.tsx` | Added `departments` prop to CopilotPanel, `fetchAnalysisData()` on panel close, `handleSwotMerge` function, `hasExistingSwot` and `onSwotMerge` props to tabs |
| `components/phases/analysis/MicroAnalysisTab.tsx` | Added MergePromptModal integration — shows after successful Micro generation if SWOT exists |
| `components/phases/analysis/MacroAnalysisTab.tsx` | Added MergePromptModal integration — shows after successful Macro generation if SWOT exists |
| `lib/ai/prompts/analysis/swot-guided.ts` | Added `MicroAnalysisContext`, `MacroAnalysisContext`, `DepartmentContext` interfaces + context builders + `buildEnrichedGuidedPrompt()` and `buildEnrichedHybridPrompt()` |
| `app/api/swot/generate-stream/route.ts` | Fetches latest Micro/Macro/Dept iterations from DB, conditionally uses enriched prompts when context is available |

### Files Modified (Phase 3)

| File | Changes |
|------|---------|
| `components/phases/analysis/AnalysisPage.tsx` | Added `fetchGuidedSessions()` in `handleCopilotPhaseChange` for real-time status updates; `copilotReviseCategory` state + revise logic; `SwotItemCard` — floating hover overlay icons, Save/Cancel edit buttons; `DepartmentSwotItemCard` — Save/Cancel buttons |
| `components/analysis/AnalysisCopilotPanel.tsx` | Added `reviseCategory` prop + effect to navigate to category summary; shallow answer validation (`shallowAnswerWarning` state, word count check); Design_Elements alignment (chevron close, 💡 tip, gradient buttons, compact stepper, rounded-full icons, rounded-lg textarea); Settings `?tab=departments` link |
| `components/phases/settings/SettingsPage.tsx` | Added `useSearchParams` for tab routing via `?tab=` query param; `Array.isArray()` guards for all JSON array fields (departments, committeeMembers, customTerminology, topicsToEmphasize, topicsToExclude) |

### What Changes

The guided flow currently goes: **S → W → O → T → Documents → Generate**

The new flow adds three analysis phases between Threats and Documents:

**S → W → O → T → Micro → Macro → Functional → Documents → Generate**
*(9 steps total)*

| Step | Name | Required | Notes |
|------|------|----------|-------|
| 1 | Strengths | Yes | 4 questions |
| 2 | Weaknesses | Yes | 4 questions |
| 3 | Opportunities | Yes | 4 questions |
| 4 | Threats | Yes | 4 questions |
| 5 | Micro Analysis (Porter's 5 Forces) | Recommended | 5 questions, generates into `MicroAnalysisIteration` |
| 6 | Macro Analysis (DESTEP) | Recommended | 6 questions, generates into `MacroAnalysisIteration` |
| 7 | Functional Analysis (Department SWOT) | Optional | 2 questions per department, generates into `DepartmentSwotIteration` |
| 8 | Documents | Optional | File upload |
| 9 | Generate General SWOT | Yes | Consumes all available context |

### Key Design Decisions

1. **All Q&A happens inside the Copilot Panel** — user never leaves the panel during guided flow
2. **Same questions** as existing Micro/Macro tabs — no simplification
3. **Micro & Macro generate separately** into their own DB tables, then their results are **fed as context** into the General SWOT generation (Option A)
4. **Functional Analysis requires departments** configured in Settings — user is prompted to go configure if missing
5. **Progress stepper is contextual** — changes per phase, not all 9 steps at once
6. **Skipped analyses can be done later** from their respective tabs, with a merge-back prompt

---

## Phase 4: Expert Mode — Document Validation Flow (In Progress)

> **Status:** Core implementation complete (Steps 1-13). Tab visibility fix applied. Awaiting Vercel deployment testing.
> **Reference:** Follows the template-based pattern from Foundation Expert Mode (COPILOT_FLOW.md Section 21)

### 4.1 Overview

The Analysis phase has **two distinct modes** that must not be confused:

| | **Copilot Mode** | **Expert Mode** |
|---|---|---|
| **Who** | Individual users / those without docs | Consultants with client interview data |
| **Input** | Answers guided questions, optionally uploads docs | Uploads documents only, no Q&A |
| **SWOT** | Guided Q&A (S→W→O→T, 16 Qs) + optional docs | Upload interview template + supporting docs |
| **Department** | Guided Q&A (2 Qs per dept) in panel | Template dept data (Q11-Q12) |
| **Micro** | 5-question chat flow (panel step 5) | Upload docs / Deep Search / Porter's template |
| **Macro** | 6-question chat flow (panel step 6) | Upload docs / Deep Search / DESTEP template |

Expert Mode provides:
1. A **structured Excel interview template** (cross-phase: Foundation Q1-Q6 + Analysis Q7-Q12)
2. Support for **multiple respondents** (up to 20 columns per question)
3. **3 separate upload zones** for Internal, Micro, and Macro data
4. **AI validation** of all uploaded data checking for coverage completeness
5. **Gap resolution** via additional uploads or forced generation
6. **Multi-output generation** (General SWOT + Department SWOT + Micro + Macro)

### 4.2 Analysis Interview Template Structure

The template is a **cross-phase** consultant interview template covering both Foundation and Analysis. It is dynamically generated per project (department rows from Project Settings).

**3 Sheets:**

| Sheet | Name | Content |
|-------|------|---------|
| 1 | Instructions | How to use, tips, what each section covers |
| 2 | Analysis Interview | 12 questions × 20 respondent columns |
| 3 | Interviewees | 20 rows: Name, Department, Title/Role |

**Sheet 2: Analysis Interview**

| Section | # | Question | Maps To |
|---------|---|----------|---------|
| **Intro** | 1 | Introduction for the role | Context (no direct output) |
| **Strategy & Values** | 2 | What is the company aspiration and ambition? | Foundation — Winning Aspiration |
| | 3 | What is our unique selling proposition & competitive edge? | Foundation — Who We Are |
| | 4 | Do you have a north-star? | Foundation — North Star |
| | 5 | Purpose | Foundation — Purpose |
| | 6 | What are the company values? (Honesty, Commitment, Collaboration, etc.) | Foundation — Core Values |
| **Corporate Level** | 7 | Strengths | General SWOT — Strengths |
| | 8 | Weaknesses | General SWOT — Weaknesses |
| | 9 | Opportunities | General SWOT — Opportunities |
| | 10 | Threats | General SWOT — Threats |
| **Own Department** | 11-S | Strengths (of respondent's own department) | Department SWOT |
| | 11-W | Weaknesses (of respondent's own department) | Department SWOT |
| **Other Departments** | 12 | Per department from Settings: Strengths row + Weaknesses row | Department SWOT |

**Column headers** are auto-linked from the Interviewees sheet via formula:
`=Interviewees!B2 & " - " & Interviewees!C2` → produces e.g. "Ahmed - Executive"

**Sample with 3 respondents:**

```
Sheet 3: Interviewees
┌────┬──────────────────┬────────────────┬─────────────────────┐
│ #  │ Name             │ Department     │ Title               │
├────┼──────────────────┼────────────────┼─────────────────────┤
│ 1  │ Ahmed Al-Hassan  │ Executive      │ CEO                 │
│ 2  │ Sarah Williams   │ Finance        │ CFO                 │
│ 3  │ Omar Khalil      │ Marketing      │ Marketing Director  │
└────┴──────────────────┴────────────────┴─────────────────────┘

Sheet 2: Analysis Interview
┌─────────┬────┬──────────────────────────────┬──────────────────┬─────────────────┬──────────────────┐
│ Section │ #  │ Question                     │ Ahmed-Executive  │ Sarah-Finance   │ Omar-Marketing   │
├─────────┼────┼──────────────────────────────┼──────────────────┼─────────────────┼──────────────────┤
│ Intro   │ 1  │ Introduction for the role    │ "CEO for 5 yrs"  │ "CFO managing.."│ "Mktg Director.."│
│ S&V     │ 2  │ Company aspiration/ambition? │ "Regional leader" │ "20% margins"   │ "Loved brand"    │
│ S&V     │ 3  │ USP & competitive edge?      │ "White-glove..."  │ "Cost + quality" │ "Digital first"  │
│ S&V     │ 4  │ North-star?                  │ "50M by 2028"    │ "Profitability"  │ "CAC below 50"   │
│ S&V     │ 5  │ Purpose                      │ "Transform biz.." │ "Enable growth.."│ "Connect brands.."│
│ S&V     │ 6  │ Company values?              │ "Honesty, Innov.."│ "Integrity, Col" │ "Creativity..."   │
│ Corp    │ 7  │ Strengths                    │ "Strong brand.."  │ "Cash reserves"  │ "Digital ROI..."  │
│ Corp    │ 8  │ Weaknesses                   │ "Aging infra..."  │ "Manual reports" │ "Limited budget"  │
│ Corp    │ 9  │ Opportunities                │ "Saudi expansion" │ "Tax regulations"│ "MENA social..."  │
│ Corp    │ 10 │ Threats                      │ "3 new entrants"  │ "FX risk..."     │ "Rising ad costs" │
│ Own     │11-S│ Own dept strengths           │ "Board aligned.." │ "Cash mgmt..."   │ "Creative team.." │
│ Own     │11-W│ Own dept weaknesses          │ "Succession gap"  │ "Outdated ERP"   │ "Small team..."   │
│ Other   │12  │ Marketing - S                │ "Good digital..."  │ "Creative..."    │ (blank—own dept)  │
│         │    │ Marketing - W                │ "Understaffed..."  │ "Budget mgmt..." │ (blank—own dept)  │
│         │    │ Finance - S                  │ "Reliable..."      │ (blank—own dept) │ "On-time budgets" │
│         │    │ Finance - W                  │ "Slow approvals"   │ (blank—own dept) │ "Too conservative"│
│         │    │ Operations - S               │ "Efficient..."     │ "Process disc.." │ "Good supply.."   │
│         │    │ Operations - W               │ "Resists change"   │ "Manual flows.." │ "Slow adoption.." │
│         │    │ HR - S                       │ "Good recruitment" │ "Fair comp..."   │ "Culture init.."  │
│         │    │ HR - W                       │ "No training..."   │ "High turnover"  │ "Slow hiring..."  │
│         │    │ IT - S                       │ "Systems running"  │ "Security..."    │ "Support team.."  │
│         │    │ IT - W                       │ "Legacy systems"   │ "No innov budget"│ "Slow tickets.."  │
└─────────┴────┴──────────────────────────────┴──────────────────┴─────────────────┴──────────────────┘
```

**Key rules:**
- Respondents leave their **own department blank** in Q12 (already covered in Q11)
- Department rows in Q12 are **dynamically generated** from Project Settings
- Template supports up to **20 respondent columns** (consultant uses as many as they have)
- Q1-Q6 feed into **Foundation** generation; Q7-Q12 feed into **Analysis** generation
- AI cross-references multiple respondents' views of the same department for richer analysis

### 4.3 Expert Mode Flow in Copilot Panel

Everything happens inside the copilot panel. The panel presents **3 upload categories**:

```
User selects "Expert Mode" from landing page → Copilot panel opens

═══ STEP 1: UPLOAD — 3 Categories ═══

┌─────────────────────────────────────────────────────────────┐
│ 📋 INTERNAL DATA (General SWOT + Department SWOT)           │
│                                                              │
│ Download the Analysis Interview Template, fill it with      │
│ your interview responses, and upload it back.               │
│                                                              │
│ [📥 Download Template]                                       │
│                                                              │
│ ┌────────────────────────────────────────────────────────┐  │
│ │  📤 Drag and drop your completed template              │  │
│ │     or click to browse (.xlsx, .pdf, .docx)            │  │
│ └────────────────────────────────────────────────────────┘  │
│ ✅ Analysis_Interview_v2.xlsx (uploaded)                     │
│ ✅ Client_Strategy_Report.pdf (supporting doc)              │
├─────────────────────────────────────────────────────────────┤
│ 🔍 MICRO ANALYSIS DATA (Porter's 5 Forces)                  │
│                                                              │
│ Provide competitive analysis data:                          │
│ • Option A: Upload competitive analysis documents           │
│ • Option B: Use Deep Search prompt to gather data           │
│ • Option C: Download Porter's 5 Questions template          │
│                                                              │
│ [📤 Upload] [🔍 Deep Search] [📥 Download Template]         │
├─────────────────────────────────────────────────────────────┤
│ 🌍 MACRO ANALYSIS DATA (DESTEP)                             │
│                                                              │
│ Provide market/industry environment data:                   │
│ • Option A: Upload market research / industry reports       │
│ • Option B: Use Deep Search prompt to gather data           │
│ • Option C: Download DESTEP 6 Questions template            │
│                                                              │
│ [📤 Upload] [🔍 Deep Search] [📥 Download Template]         │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│ [Validate & Continue →]                                      │
│                                                              │
└─────────────────────────────────────────────────────────────┘

═══ STEP 2: AI VALIDATION ═══

AI validates ALL uploaded data across all 3 categories.

Checks 5 coverage areas:
├── Internal Data (Strengths & Weaknesses)
├── External Data (Opportunities & Threats)
├── Micro Analysis Data (Porter's 5 Forces)
├── Macro Analysis Data (DESTEP factors)
└── Department-Specific Insights

For each area determines:
├── Coverage Level: Full / Partial / Missing
├── Data Quality: Rich / Adequate / Thin
└── Specific gaps identified

Validation Report shown in panel:
├── ✅ Internal Analysis — Strong coverage (8 respondents, S & W)
├── ✅ External Analysis — Good coverage (6 respondents, O & T)
├── ⚠️ Micro Analysis — Partial (rivalry covered, no supplier/buyer data)
├── ❌ Macro Analysis — Missing (no DESTEP data found)
└── ⚠️ Department Insights — Partial (3 of 5 departments mentioned)

═══ STEP 3: GAP RESOLUTION ═══

For areas with ⚠️ or ❌:
├── User uploads additional documents
├── OR user uses Deep Search for Micro/Macro
├── OR user forces generation with current data
│   └── AI fills in what it can from available context
└── "Re-validate" or "Continue with available data →"

Note: User cannot skip categories entirely in Expert Mode,
but can force generation with warnings for insufficient areas.

═══ STEP 4: GENERATE ═══

Pre-Generation Summary:
├── ✅ General SWOT (from internal + external data)
├── ✅ Department SWOT (3 departments with data)
├── ⚠️ Micro Analysis (partial — will use available data)
└── ❌ Macro Analysis (skipped — insufficient data)

[Generate Analysis →]

Streaming generation:
├── Progress: General SWOT → Department SWOT → Micro → Macro
└── Each section streams as it completes

═══ STEP 5: REVIEW ═══

Results appear in the main content area tabs.
User can refine, edit, regenerate from any tab.
```

### 4.4 Micro & Macro Templates (Separate from Interview Template)

In addition to the main Analysis Interview Template (SWOT + Departments), Expert Mode offers downloadable templates for Micro and Macro:

**Porter's 5 Forces Template** (5 questions × 20 respondent columns):

| # | Force | Question |
|---|-------|----------|
| 1 | Competitive Rivalry | Tell me about your main competitors. How intense is the competition? |
| 2 | Threat of New Entrants | Are new companies entering your market? What barriers exist? |
| 3 | Threat of Substitutes | What alternatives do customers have to your product/service? |
| 4 | Supplier Power | How dependent are you on your suppliers? Do they have pricing power? |
| 5 | Buyer Power | How much negotiating power do your customers have? |

**DESTEP Template** (6 questions × 20 respondent columns):

| # | Dimension | Question |
|---|-----------|----------|
| 1 | Demographic | What demographic trends are affecting your industry? |
| 2 | Economic | What economic conditions are impacting your business? |
| 3 | Social | What social and cultural trends are you observing? |
| 4 | Technological | How is technology changing your industry? |
| 5 | Environmental | What environmental factors should you consider? |
| 6 | Political | What political and regulatory factors are relevant? |

These are the same questions from the existing Micro/Macro tab Q&A flows, packaged as downloadable Excel templates for Expert Mode consultants.

### 4.5 AI Validation Areas

| Area | What to Check | Expected Data | Maps To |
|------|--------------|---------------|---------|
| **Internal Data** | Strengths & Weaknesses | Q7-Q8 answers, supporting docs with internal assessment | General SWOT (S & W) |
| **External Data** | Opportunities & Threats | Q9-Q10 answers, market/competitor data | General SWOT (O & T) |
| **Micro Analysis** | Porter's 5 Forces | Uploaded competitive docs, Porter's template, or Deep Search results | MicroAnalysisIteration |
| **Macro Analysis** | DESTEP Factors | Uploaded industry reports, DESTEP template, or Deep Search results | MacroAnalysisIteration |
| **Department Insights** | Per-department S/W | Q11 (own dept) + Q12 (other depts), cross-ref with Settings | DepartmentSwotIteration |

**Additional Validation Checks:**
- **Respondent diversity** (from Interviewees sheet): Answers from different departments and org levels?
- **Data recency**: References recent events/trends or is it outdated?
- **Specificity**: Answers detailed enough or too vague for actionable items?
- **Consistency**: Do respondents contradict each other? (Flag for user resolution)
- **Quantitative data**: Any metrics, numbers, or KPIs that can strengthen analysis?

### 4.6 Post-Validation Flow

**Path A: Full Coverage (All Green)**
```
→ Skip to Pre-Generation Summary
→ "Your data is comprehensive. Ready to generate?"
→ [Generate Analysis →]
→ All 4 outputs generated
```

**Path B: Partial Coverage (Some Yellow/Red)**
```
→ Validation report highlights gaps
→ User uploads more docs, uses Deep Search, or downloads sub-templates
→ Re-validate
→ Or continue — AI generates with available data, warns about thin areas
```

**Path C: Minimal Coverage (Mostly Red)**
```
→ Warning: "Your data primarily covers [X]. Consider adding more."
→ AI shows exactly what's needed per area
→ User can upload more, or force generation
→ AI tries to fill missing parts from available context
```

### 4.7 Cross-Department Data Handling

1. **Department Detection**: AI identifies department names from Q11/Q12 responses
2. **Cross-Reference**: Matches against departments configured in Project Settings
3. **Dual Feed**: Department data feeds into BOTH Department SWOT and General SWOT (strengthens S/W)
4. **Own vs. Others**: Q11 = insider perspective (deep), Q12 = outsider perspective (breadth) — AI weights accordingly
5. **Unmatched Departments**: If data mentions departments not in Settings, suggest adding them

### 4.8 Main Content Area — Tab Navigation

The main content area (left of copilot panel) uses **clean text tabs** for the 4 analysis outputs:

```
┌────────────────────────────────────────────────────────┬──────────────────────────┐
│                                                         │                          │
│  General SWOT    Department    Micro    Macro           │  ‹  Strategy Copilot     │
│  ─────────────                                          │                          │
│                                                         │  ┌──────────────────┐   │
│  ┌──────────────────────────────────────────────────┐  │  │ 📋 Internal Data │   │
│  │                                                   │  │  │ [Download] [Upload]│   │
│  │             [chart icon]                          │  │  └──────────────────┘   │
│  │                                                   │  │                          │
│  │    Your SWOT analysis will appear here            │  │  ┌──────────────────┐   │
│  │                                                   │  │  │ 🔍 Micro Data   │   │
│  │  ┌──────────┐  ┌──────────┐                      │  │  │ Upload / Search  │   │
│  │  │ S  In Pr │  │ W Pending│                      │  │  └──────────────────┘   │
│  │  └──────────┘  └──────────┘                      │  │                          │
│  │  ┌──────────┐  ┌──────────┐                      │  │  ┌──────────────────┐   │
│  │  │ O Pending│  │ T Pending│                      │  │  │ 🌍 Macro Data   │   │
│  │  └──────────┘  └──────────┘                      │  │  │ Upload / Search  │   │
│  │                                                   │  │  └──────────────────┘   │
│  └──────────────────────────────────────────────────┘  │                          │
│                                                         │  [Validate & Continue →] │
└────────────────────────────────────────────────────────┴──────────────────────────┘
```

**Tab styling (matches Design_Elements):**
- White/light background
- Tab labels as plain text — no boxes, no pills
- **Active tab**: darker text + solid underline beneath
- **Inactive tabs**: muted/lighter text, no underline
- Clean, minimal — consistent with Settings page tab bar (screenshot 2 reference)

**Tab states:**

| State | Visual |
|-------|--------|
| No data yet | Muted text, empty state placeholder in content area |
| Generating | Tab label + subtle spinner |
| Has results | Normal weight text, outcomes visible |
| Active | Dark text + underline |

**How tabs and copilot panel work together:**
- **Left**: Tabs switch between **outcomes** (view/edit results per analysis type)
- **Right**: Copilot panel handles **input** (uploads, validation, generation, Q&A)
- As copilot generates each output, the corresponding left tab updates with results
- User can click any tab to view/edit while copilot panel remains open
- This applies to **both** Copilot Mode and Expert Mode — consistent panel layout

### 4.9 Technical Requirements

**New Files (as implemented):**

| File | Purpose |
|------|---------|
| `app/api/analysis/template/route.ts` | `GET ?projectId=xxx&type=interview\|porters\|destep` — All 3 templates consolidated into one route. Interview template has 3 sheets with dynamic dept rows. Porter's and DESTEP use simple layouts. |
| `app/api/analysis/template/parse/route.ts` | `POST ?type=interview\|porters\|destep` — Parses all 3 template types. Returns structured data with stats. |
| `app/api/analysis/expert/validate/route.ts` | `POST` — AI validation of all uploaded data. Uses Gemini 2.5 Flash with jsonMode. |
| `app/api/analysis/expert/generate/route.ts` | `POST` — SSE streaming multi-output generation. Generates SWOT → Dept → Micro → Macro sequentially. |

> **Note:** The original plan had separate files for templates (`lib/templates/...`) and separate routes per template type. The actual implementation consolidated all 3 template types into a single route with a `?type=` query param, and all parsing into a single parse route. This is simpler and more maintainable.

**Files Modified:**

| File | Changes |
|------|---------|
| `AnalysisCopilotPanel.tsx` | Expert mode flow: `ExpertStep` type, 7 render functions, validation/generation handlers, upload handlers with proper types |
| `AnalysisLandingView.tsx` | Updated Expert Mode card description |
| `AnalysisPage.tsx` | Tab navigation redesign (clean text tabs + underline). Tabs always visible. General SWOT tab has 3-state rendering. |

### 4.10 Implementation Status

| Step | Description | Status | Notes |
|------|-------------|--------|-------|
| 1 | Design alignment (this document) | ✅ Aligned | |
| 2 | Tab navigation redesign (clean text tabs with underline) | ✅ Done | Clean text + underline style. Tabs now always visible (not gated behind data). |
| 3 | Fix Expert Mode routing (hardcoded `currentPhase = 'swot'`) | ✅ Done | Added `ExpertStep` type, expert mode state, routing in `renderContent()` |
| 4 | Analysis Interview Template (.xlsx generation with dynamic depts) | ✅ Done | Single route `/api/analysis/template?type=interview` with 3 sheets, dynamic dept rows |
| 5 | Porter's 5 Forces template (.xlsx) | ✅ Done | `/api/analysis/template?type=porters` — 5 rows × 20 source columns |
| 6 | DESTEP template (.xlsx) | ✅ Done | `/api/analysis/template?type=destep` — 6 rows × 20 source columns |
| 7 | Template download endpoints (3 templates) | ✅ Done | Consolidated into single `GET /api/analysis/template?type=` route |
| 8 | Template upload & parsing | ✅ Done | `POST /api/analysis/template/parse?type=interview\|porters\|destep` |
| 9 | Expert Mode UI — 3 upload zones in copilot panel | ✅ Done | `renderExpertUpload()` with Internal, Micro, Macro zones + Deep Search toggles |
| 10 | AI Validation endpoint + UI | ✅ Done | `POST /api/analysis/expert/validate` + `renderExpertValidationReport()` |
| 11 | Gap resolution flow (upload more / Deep Search / force) | ✅ Done | `renderExpertGapResolution()` — per-area upload + re-validate |
| 12 | Multi-output generation (SWOT + Dept + Micro + Macro) | ✅ Done | `POST /api/analysis/expert/generate` — SSE streaming, saves to DB |
| 13 | Testing & verification | ⚠️ Partial | TypeScript passes. Vercel build fix for DB fields applied. Full E2E testing pending. |

### 4.11 Implementation Details — What Was Built

**Commits:**
```
9d2fc6b feat: Expert Mode — full implementation (Steps 1-13)
cfdb9e7 fix: remove non-existent fields from expert generate DB writes
```

**New Files Created:**

| File | Purpose |
|------|---------|
| `app/api/analysis/template/route.ts` | `GET /api/analysis/template?projectId=xxx&type=interview\|porters\|destep` — Downloads Excel template. Interview template has 3 sheets with dynamic dept rows from Project Settings. |
| `app/api/analysis/template/parse/route.ts` | `POST /api/analysis/template/parse?type=interview\|porters\|destep` — Parses uploaded Excel files. Returns structured data with stats (fill rate, coverage, etc). |
| `app/api/analysis/expert/validate/route.ts` | `POST /api/analysis/expert/validate` — AI validation using Gemini 2.5 Flash (jsonMode, temp 0.3). Checks 5 coverage areas, respondent diversity, data quality. Returns `ValidationReport`. |
| `app/api/analysis/expert/generate/route.ts` | `POST /api/analysis/expert/generate` — SSE streaming endpoint. Generates SWOT → Department SWOT → Micro → Macro sequentially. Saves each to Prisma DB. |

**Files Modified:**

| File | Changes |
|------|---------|
| `components/analysis/AnalysisCopilotPanel.tsx` | Added `ExpertStep` type, expert mode state variables, expert mode routing in `getPhaseLabel/Title/Subtitle/Icon`, expert stepper (Upload → Validate → Generate), 7 expert render functions (`renderExpertUpload`, `renderExpertValidating`, `renderExpertValidationReport`, `renderExpertGapResolution`, `renderExpertGenerating`, `renderExpertComplete`, `renderExpertContent`), `handleExpertValidate()`, `handleExpertGenerate()` with SSE reading, all upload handler types fixed. |
| `components/phases/analysis/AnalysisPage.tsx` | Tab bar redesigned to clean text + underline style. **Tabs now always visible** — removed `(selectedGeneralSwot \|\| files.length > 0)` conditional wrapper. General SWOT tab has 3-state rendering: data (version selector + quadrants), copilot open (SWOT status cards), no copilot ("Start Copilot" prompt). Removed separate empty state and "No Analysis Yet" blocks. |
| `components/analysis/AnalysisLandingView.tsx` | Updated Expert Mode description text. |

**Vercel Build Fixes Applied:**
1. Removed `generationMode: 'expert'` from `swotIteration.create()` and `departmentSwotIteration.create()` — field doesn't exist in Prisma schema
2. Changed `conversationData` to `conversationHistory` for Micro/Macro iteration DB writes — matching actual Prisma schema field names
3. Fixed `logActivity` call — used `action`/`targetType` instead of `type`/`category` to match `ActivityLogInput` interface
4. Fixed all TypeScript implicit `any` errors in upload handlers — added `React.ChangeEvent<HTMLInputElement>`, `UploadedFile[]`, `UploadedFile` types

### 4.12 Known Issues & Remaining Work

1. **Deep Search integration** — Deep Search toggles are UI-only. The actual Deep Search functionality for Micro/Macro data gathering is not yet wired up to any search API.
2. **File upload to server** — Expert mode upload zones accept files client-side but the actual upload-to-server flow for non-template files (PDFs, DOCXs) may need verification.
3. **Expert mode template download** — The download buttons in the copilot panel call `/api/analysis/template?type=...` but the `projectId` needs to be passed for the interview template (dynamic dept rows).
4. **Full E2E testing** — No end-to-end testing has been done. All validation and generation flows need manual testing.
5. **Feature log entry** — Not yet added to `INITIAL_FEATURES` array per CLAUDE.md requirements.
6. **Tab visibility in all states** — Tabs are now always visible. The "Situational Analysis" title + export buttons also always render (export buttons are already conditional on `selectedGeneralSwot`).

---

## Phase 6: UI Polish, Navigation & Session Persistence (Completed)

> **Status:** Completed. Fixes committed via branch `claude/review-project-docs-aohYY`.
> **Session Date:** February 9, 2026

### 6.1 Overview

This phase addressed three categories of issues found during user testing:
- **Visual/UI fixes** — landing page alignment, keyboard shortcuts, Foundation dashboard layout
- **Navigation state bugs** — "Start Fresh" not persisting, Analysis losing session on navigation
- **Session persistence** — Micro/Macro/Functional Q&A answers lost on panel close/reopen

Also resolved leftover items from Phase 2 (department generate-stream, merge prompt wiring, feature log entries).

### 6.2 UI Alignment — Landing Pages & Copilot Panels

| # | Change | Files Modified |
|---|--------|----------------|
| 1 | Renamed "Copilot Mode" → "Guided Mode" on intro/landing pages only (inside panel keeps "Copilot") | `AnalysisLandingView.tsx`, `ModeChoiceScreen.tsx` |
| 2 | Redesigned Foundation `ModeChoiceScreen` to match Analysis landing page pattern (gradient icon, horizontal stepper, compact cards) | `ModeChoiceScreen.tsx` |
| 3 | Aligned both copilot panels to same design: compact header, phase label, intro block, progress bar with faded in-progress segment | `AnalysisCopilotPanel.tsx`, `GuidedSessionPanel.tsx` |
| 4 | Foundation: Guided Mode card placed first (left), Expert Mode second (right), "Recommended" badge on Guided | `ModeChoiceScreen.tsx` |

### 6.3 Visual Fixes

| # | Fix | Root Cause | Solution | Files Modified |
|---|-----|-----------|----------|----------------|
| A1 | Remove duplicate Foundation banner on choice screen | Page-level header rendered alongside ModeChoiceScreen's own header | Removed page-level `<div>` when `foundationMode === 'choice'` | `FoundationPage.tsx` |
| A2 | Fix Foundation stepper circle spacing | Labels of different widths caused uneven spacing | Added `minWidth: '70px'` to nodes, removed `whitespace-nowrap` | `ModeChoiceScreen.tsx` |
| A3 | Fix broken shortcut badge on Save & Continue | Unicode escape `\u23CE` not rendering properly | Replaced with literal text `Enter` | `AnalysisCopilotPanel.tsx` |
| A4 | Add Cmd+Enter shortcut to "Let's Begin" button | No keyboard shortcut existed for starting a session | Added `useEffect` keydown listener for `waitingToStart` state + shortcut badge on button | `AnalysisCopilotPanel.tsx` |

### 6.4 Foundation Dashboard Layout

| # | Change | Files Modified |
|---|--------|----------------|
| 1 | Moved "By the end of 202X" header from inside right column to above the 2-column grid | `FoundationDashboardView.tsx` |
| 2 | Equalized card heights with `min-h-[200px]` on all 4 FoundationCards | `FoundationDashboardView.tsx` |
| 3 | Removed per-value expand/collapse arrows in Core Values grid — kept only "Expand All / Collapse All" button | `FoundationDashboardView.tsx` |

### 6.5 Navigation & State Fixes

| # | Fix | Root Cause | Solution | Files Modified |
|---|-----|-----------|----------|----------------|
| C1 | Foundation "Start Fresh" → navigate away → resume banner shows | "Start Fresh" only cleared React state, not DB. On re-mount, `checkExistingSessions()` loaded DB sessions and overrode the reset. | Added `sessionStorage` flag (`foundation-fresh-${projectId}`) set on Start Fresh, checked on mount to honour the fresh intent, consumed after use | `FoundationPage.tsx` |
| C2 | No "Start Fresh" button in Analysis page | Missing feature | Added "Start Fresh" button to Analysis header (resets `copilotMode`, `currentView` back to landing) | `AnalysisPage.tsx` |
| C3 | Analysis loses session state when navigating to another phase and back | `currentView` defaults to `'landing'` on mount; auto-switch only checked `generalIterations` (SWOT data), not guided session progress | Added second `useEffect` that also switches to analysis view when `guidedSessionSummary` has any answered questions | `AnalysisPage.tsx` |

### 6.6 Session Persistence — Micro/Macro/Functional Answers

**Problem:** `microAnswers`, `macroAnswers`, and `departmentAnswers` were volatile React state. Unlike SWOT answers (saved to `SwotGuidedSession` DB table after each answer), these were lost whenever the copilot panel closed, minimized, or the user navigated away.

**Solution:** `sessionStorage` persistence layer:
- **On change:** Answers with any non-empty content are saved to `sessionStorage` with project-scoped keys (`analysis-micro-${projectId}`, `analysis-macro-${projectId}`, `analysis-func-${projectId}`)
- **On mount:** State initializers check `sessionStorage` first, falling back to empty templates
- **On generation complete:** `sessionStorage` cleared (data now lives in DB iteration tables)

**Scope & limitations:**
- Survives panel close/reopen, navigation between phases, page refresh ✅
- Does NOT survive browser tab close or cross-device access ✗
- Full DB persistence (e.g., extending `SwotGuidedSession` with `micro`/`macro`/`dept-*` categories or new models) would be needed for cross-session durability — considered low priority since these Q&A sessions are typically completed in one sitting and the real data lives in `MicroAnalysisIteration`/`MacroAnalysisIteration`/`DepartmentSwotIteration` after generation

**Files Modified:** `AnalysisCopilotPanel.tsx`

### 6.7 Phase 2 Leftovers Resolved

| # | Item | Resolution |
|---|------|-----------|
| 1 | `/api/swot/department/generate-stream` — "not yet updated to accept `guidedAnswers`" | Confirmed the endpoint already accepts `guidedAnswers`. Docs were outdated. |
| 2 | DepartmentSwotTab merge prompt never triggered | Added `useEffect` with `wasGenerating` state to detect generation completion and trigger `MergePromptModal` |
| 3 | Missing feature log entries | Added 7 entries to `INITIAL_FEATURES` in `TestingLogTab.tsx` |

### 6.8 Commits (Phase 6)

```
f88e00d fix: resolve Micro/Macro state loss, Prisma mismatch, and Phase 2 gaps
f11b7d7 ui: align landing pages and copilot panels across Foundation and Analysis
77aa28a fix: UI polish, navigation state, and session persistence
```

**Branch**: `claude/review-project-docs-aohYY`

### 6.9 Files Modified (Phase 6 — All Commits)

| File | Changes |
|------|---------|
| `components/analysis/AnalysisCopilotPanel.tsx` | Session persistence (sessionStorage for micro/macro/func answers), Cmd+Enter shortcut for "Let's Begin", shortcut badge fix (`\u23CE` → `Enter`), `isMac` moved to component level, compact header/intro block/progress bar design alignment, `hasFunctionalData` prop sync |
| `components/analysis/AnalysisLandingView.tsx` | "Copilot Mode" → "Guided Mode", bullet lists, "Best for" badge, subtitle |
| `components/foundation/ModeChoiceScreen.tsx` | Full redesign to match Analysis pattern, stepper spacing fix, Guided first / Expert second |
| `components/foundation/FoundationDashboardView.tsx` | "By end of 202X" moved above grid, equalized card min-height, removed per-value expand arrows |
| `components/copilot/GuidedSessionPanel.tsx` | Phase label, compact header, progress bar with faded in-progress segment |
| `components/phases/analysis/AnalysisPage.tsx` | "Start Fresh" button, auto-switch on guided sessions, `hasFunctionalData` prop, DepartmentSwotTab merge trigger |
| `components/phases/foundation/FoundationPage.tsx` | Start Fresh sessionStorage flag, duplicate banner removal, mode override guard for `'choice'` |
| `app/admin/features-log/tabs/TestingLogTab.tsx` | 7 new feature log entries |
| `package.json` | Removed unused `@prisma/adapter-neon` and `@prisma/config` |
| `prisma.config.cjs` | Deleted (Prisma 7 syntax unused by v5 CLI) |
| `docs/Analysis_Implementation.md` | Updated Phase 5.5 to mark Prisma issues resolved |

---

## Complete User Flow

### Guided Mode Flow (Enhanced)

```
1. Landing Page
   └── Select "Guided Mode" → Panel opens

═══ SWOT PHASE (Steps 1-4) ═══
   Stepper shows: S → W → O → T (4 circles)

2. Strengths
   ├── "Let's Begin" screen
   ├── Q1 with examples → Answer
   ├── Q2 with examples → Answer
   ├── Q3 with examples → Answer
   └── Q4 with examples → Answer
   └── Summary → "Save & Continue to Weaknesses →"

3. Weaknesses (same flow)
   └── Summary → "Save & Continue to Opportunities →"

4. Opportunities (same flow)
   └── Summary → "Save & Continue to Threats →"

5. Threats (same flow)
   └── Summary → "Save & Continue →"

═══ PROMPT SCREEN: Micro & Macro ═══

6. Recommendation Screen
   ├── "We recommend completing Micro & Macro analysis for a richer SWOT"
   ├── Explains what Micro (Porter's 5 Forces) and Macro (DESTEP) add
   ├── [Continue (Recommended)] → Go to Step 7
   └── [Skip] → Jump to Step 12 (Functional prompt)

═══ MICRO/MACRO PHASE (Steps 5-6) ═══
   Stepper shows: Micro → Macro (2 circles)

7. Micro Analysis — Porter's 5 Forces
   ├── "Let's Begin" screen (Porter's 5 Forces description)
   ├── Q1: Competitive Rivalry → Answer
   ├── Q2: Threat of New Entrants → Answer
   ├── Q3: Threat of Substitutes → Answer
   ├── Q4: Supplier Power → Answer
   └── Q5: Buyer Power → Answer
   └── Summary → Generate Micro Analysis
   └── Success: "Porter's 5 Forces analysis complete — X insights generated"
   └── "Continue to Macro Analysis →"

8. Macro Analysis — DESTEP
   ├── "Let's Begin" screen (DESTEP description)
   ├── Q1: Demographic → Answer
   ├── Q2: Economic → Answer
   ├── Q3: Social → Answer
   ├── Q4: Technological → Answer
   ├── Q5: Environmental → Answer
   └── Q6: Political → Answer
   └── Summary → Generate Macro Analysis
   └── Success: "DESTEP analysis complete — X insights generated"
   └── "Continue →"

═══ PROMPT SCREEN: Functional ═══

9. Optional Screen
   ├── "Would you like to do Functional (Department) Analysis?"
   ├── Explains it's optional and what it adds
   ├── [Yes] → Check if departments configured
   │   ├── Not configured → "Go to Settings to configure departments"
   │   │   └── Link/button to Settings → user configures → comes back
   │   └── Configured → Go to Step 10
   └── [Skip] → Jump to Step 11 (Documents)

═══ FUNCTIONAL PHASE (Step 7) ═══
   Stepper shows: Dept1 → Dept2 → ... → DeptN (dynamic, N circles)

10. Functional Analysis — Per Department
    ├── For each department:
    │   ├── "Let's Begin" screen (Department name + description)
    │   ├── Q1: "What are the key strengths of [Department]?" → Answer
    │   └── Q2: "What challenges or weaknesses does [Department] face?" → Answer
    │   └── Summary → "Save & Continue to [Next Department] →"
    ├── After last department → Generate Department SWOT
    └── Success: "Functional analysis complete — X departments analyzed"
    └── "Continue →"

═══ FINAL PHASE (Steps 8-9) ═══
   Stepper shows: Docs → Generate (2 circles)

11. Documents (Optional)
    ├── File upload zone
    ├── Uploaded files list
    └── "Continue to Generate →" (or "Skip & Generate")

12. Generate General SWOT
    ├── Shows what context will be used:
    │   ├── ✓ SWOT Q&A answers (16 answers)
    │   ├── ✓/✗ Micro Analysis results (if completed)
    │   ├── ✓/✗ Macro Analysis results (if completed)
    │   ├── ✓/✗ Functional Analysis results (if completed)
    │   └── ✓/✗ Uploaded documents (if any)
    ├── "Generate SWOT Analysis" button
    ├── Streaming progress (5% → 100%)
    └── Complete → Panel closes → Analysis View with results
```

### Expert Mode Flow (Redesign — Phase 4)

> **Status:** Design aligned. See [Phase 4: Expert Mode](#phase-4-expert-mode--document-validation-flow-next) for full design.

```
1. Landing Page → Select "Expert Mode" → Copilot panel opens

2. Panel shows 3 upload categories:
   ├── 📋 Internal Data: Download interview template → fill → upload + supporting docs
   ├── 🔍 Micro Data: Upload docs / Deep Search / Download Porter's template
   └── 🌍 Macro Data: Upload docs / Deep Search / Download DESTEP template

3. User uploads data across all 3 categories
   └── [Validate & Continue →]

4. AI Validates ALL uploaded data:
   ├── Internal (S/W coverage, dept insights)
   ├── External (O/T coverage)
   ├── Micro (Porter's 5 Forces coverage)
   ├── Macro (DESTEP coverage)
   ├── Respondent diversity, specificity, consistency
   └── Shows validation report with ✅ ⚠️ ❌ per area

5. For gaps:
   ├── Upload additional documents
   ├── Use Deep Search for Micro/Macro
   └── Or force generation with available data (AI fills what it can)

6. Generate → up to 4 outputs:
   ├── General SWOT (from internal + external data)
   ├── Department SWOT (from Q11/Q12 + cross-referenced with Settings)
   ├── Micro Analysis (from Porter's data)
   └── Macro Analysis (from DESTEP data)

7. Results appear in main content area tabs (General SWOT | Department | Micro | Macro)
   └── User can view, edit, refine from any tab
```

---

## Contextual Progress Stepper

The stepper in the panel header changes based on the current phase:

### Phase 1: SWOT Q&A
```
  [S]───[W]───[O]───[T]
   ●─────●─────○─────○
```
- 4 circles with short labels (S, W, O, T)
- States: Completed (green ✓), In Progress (amber), Not Started (gray)
- Clickable to navigate between completed/current categories

### Phase 2: Micro/Macro
```
  [Micro]───[Macro]
     ●─────────○
```
- 2 circles
- Micro shows as in-progress/completed, Macro shows status

### Phase 3: Functional (Department)
```
  [Sales]───[Ops]───[Finance]───[HR]
     ●────────●────────○──────────○
```
- N circles (dynamic based on configured departments)
- Department short names as labels

### Phase 4: Final
```
  [Docs]───[Generate]
     ○─────────○
```
- 2 circles for the final steps

### Phase Label
Above the stepper, show a phase label:
- "SWOT Analysis" (steps 1-4)
- "External Analysis" (steps 5-6)
- "Functional Analysis" (step 7)
- "Finalize" (steps 8-9)

---

## Prompt/Skip Screens

### Micro & Macro Recommendation (after Threats)

```
┌─────────────────────────────────────────┐
│                                         │
│    ┌──────┐  ┌──────┐                   │
│    │ 5F   │  │DESTEP│                   │
│    └──────┘  └──────┘                   │
│                                         │
│    Enhance Your SWOT Analysis           │
│                                         │
│    We recommend completing Micro and    │
│    Macro environment analysis. These    │
│    feed directly into your General      │
│    SWOT for richer, more comprehensive  │
│    strategic insights.                  │
│                                         │
│    • Micro: Porter's 5 Forces           │
│      (5 questions about your            │
│       competitive landscape)            │
│                                         │
│    • Macro: DESTEP Analysis             │
│      (6 questions about external        │
│       environment trends)               │
│                                         │
│    [Continue (Recommended)]             │
│    [Skip — I'll do this later]          │
│                                         │
└─────────────────────────────────────────┘
```

- **Continue** → Transitions to Micro/Macro phase, stepper changes
- **Skip** → Jumps to Functional prompt screen

### Functional Analysis Optional (after Micro/Macro or after Skip)

```
┌─────────────────────────────────────────┐
│                                         │
│    ┌──────┐                             │
│    │ Dept │                             │
│    └──────┘                             │
│                                         │
│    Functional (Department) Analysis     │
│                                         │
│    Optionally analyze strengths and     │
│    weaknesses per department. This is   │
│    helpful for organizations with       │
│    distinct functional areas.           │
│                                         │
│    [Yes, let's do it]                   │
│    [Skip]                               │
│                                         │
└─────────────────────────────────────────┘
```

- **Yes** → Check departments configured → proceed or redirect to Settings
- **Skip** → Jump to Documents step

### Department Not Configured Screen

```
┌─────────────────────────────────────────┐
│                                         │
│    ⚠ Departments Not Configured         │
│                                         │
│    To run Functional Analysis, you      │
│    need to set up your organization's   │
│    departments in Settings first.       │
│                                         │
│    [Go to Settings]                     │
│    [Skip for now]                       │
│                                         │
└─────────────────────────────────────────┘
```

- **Go to Settings** → Opens Settings page (user configures departments, comes back)
- **Skip** → Continues to Documents step

---

## Micro Analysis Integration

### Questions (same as existing MicroAnalysisTab)

| # | Force | Question |
|---|-------|----------|
| 1 | Competitive Rivalry | "Let's analyze your competitive landscape using Porter's 5 Forces. First, tell me about your main competitors. How many direct competitors do you have, and how intense is the competition for market share?" |
| 2 | Threat of New Entrants | "Are there any new companies trying to enter your market? What barriers exist that would prevent new competitors from entering (e.g., high startup costs, regulations, strong brand loyalty)?" |
| 3 | Threat of Substitutes | "What alternatives do customers have to your product or service? Are there any substitutes that could satisfy the same need?" |
| 4 | Supplier Power | "How dependent are you on your suppliers? Do you have many suppliers to choose from, or are there just a few who have significant power over pricing and terms?" |
| 5 | Buyer Power | "Finally, let's discuss your customers. How much power do they have in negotiations? Can they easily switch to competitors, or do they have limited options?" |

### Panel Flow
1. **"Let's Begin"** screen with Porter's 5 Forces description
2. **5 questions** asked one-by-one (same UX as SWOT — with examples to inspire)
3. **Summary view** — review all 5 answers, editable
4. **Generate** — calls `POST /api/analysis/micro/generate` with conversation history
5. **Success state** — brief summary ("Porter's 5 Forces analysis complete — X insights generated across 5 forces")
6. **"Continue to Macro Analysis →"** button

### Data Flow
- Answers saved as conversation history
- Generation saves to `MicroAnalysisIteration` table (own version)
- Generated results later fed into General SWOT prompt

### Examples to Add (new — currently not in existing tab)
Each question gets 3 examples, following the same "Examples to inspire you" pattern as SWOT questions.

---

## Macro Analysis Integration

### Questions (same as existing MacroAnalysisTab)

| # | Dimension | Question |
|---|-----------|----------|
| 1 | Demographic | "Let's analyze the macro environment using the DESTEP framework. First, what demographic trends are affecting your industry? Consider population changes, age distribution, migration patterns, or education levels in your target markets." |
| 2 | Economic | "Now let's look at economic factors. What economic conditions are impacting your business? Think about economic growth, inflation rates, employment levels, or consumer spending patterns in your markets." |
| 3 | Social | "What social and cultural trends are you observing? Consider changes in lifestyle, consumer values, health consciousness, or social attitudes that might affect demand for your products or services." |
| 4 | Technological | "How is technology changing your industry? Are there new technologies, digital transformation trends, or automation developments that could disrupt or enable your business?" |
| 5 | Environmental | "What environmental factors should you consider? Think about climate change impacts, sustainability regulations, or environmental awareness affecting your industry." |
| 6 | Political | "Finally, what political and regulatory factors are relevant? Consider government policies, trade regulations, tax changes, or political stability in your operating regions." |

### Panel Flow
1. **"Let's Begin"** screen with DESTEP description
2. **6 questions** asked one-by-one (same UX as SWOT)
3. **Summary view** — review all 6 answers, editable
4. **Generate** — calls `POST /api/analysis/macro/generate` with conversation history
5. **Success state** — "DESTEP analysis complete — X insights generated across 6 dimensions"
6. **"Continue →"** button

### Data Flow
- Same as Micro — conversation history saved, generates into `MacroAnalysisIteration`
- Results fed into General SWOT prompt

---

## Functional/Department Analysis Integration

### Prerequisites
- Departments must be configured in Project Settings (`ProjectSettings.departments`)
- If not configured, user is prompted to go to Settings first

### Questions (new — generic per department)

For each configured department, ask 2 questions:

| # | Question |
|---|----------|
| 1 | "What are the key strengths of **[Department Name]**?" |
| 2 | "What challenges or weaknesses does **[Department Name]** face?" |

### Panel Flow
1. Check departments configured → if not, show "Go to Settings" prompt
2. **Contextual stepper** shows department names as circles
3. **For each department:**
   - "Let's Begin" screen with department name + description
   - Q1: Strengths of this department → Answer
   - Q2: Weaknesses of this department → Answer
   - Summary → "Save & Continue to [Next Department] →"
4. **After last department** → Generate Department SWOT
   - Calls `POST /api/swot/department/generate-stream` (or a new endpoint that accepts Q&A input)
5. **Success state** — "Functional analysis complete — X departments analyzed"
6. **"Continue →"** button

### Data Flow
- Answers saved (need to determine: extend `swotGuidedSession` or new table for department Q&A)
- Generation saves to `DepartmentSwotIteration` table
- Results fed into General SWOT prompt

### API Considerations
- Current `POST /api/swot/department/generate-stream` expects uploaded documents as input
- Need to either:
  - Extend it to accept Q&A answers as an alternative/additional input (like the hybrid approach for General SWOT)
  - Or create a new endpoint for Q&A-based department generation

---

## Updated General SWOT Generation

### Enhanced Input Collection

The `POST /api/swot/generate-stream` endpoint needs to be updated to gather **all available context**:

```
Inputs for General SWOT Generation:
├── SWOT Q&A Answers (always available in guided mode)
│   └── 16 answers from swotGuidedSession (S: 4, W: 4, O: 4, T: 4)
├── Micro Analysis Results (if completed)
│   └── Latest MicroAnalysisIteration for this project
│   └── competitiveRivalry, threatOfNewEntrants, threatOfSubstitutes, supplierPower, buyerPower
├── Macro Analysis Results (if completed)
│   └── Latest MacroAnalysisIteration for this project
│   └── demographic, economic, social, technological, environmental, political
├── Department SWOT Results (if completed)
│   └── Latest DepartmentSwotIteration for this project
│   └── Per-department strengths and weaknesses
├── Uploaded Documents (if any)
│   └── Extracted text from all uploaded files
└── Foundation Data (always fetched for personalization)
    └── whoWeAre, purpose, winningAspiration, northStar, coreValues
```

### Prompt Builder Updates

New prompt builder functions needed:

| Generation Mode | Inputs Available | Prompt Builder |
|----------------|------------------|----------------|
| `guided` | SWOT Q&A only | `buildGuidedOnlyPrompt()` (existing) |
| `documents` | Documents only | `buildGeneralSwotPrompt()` (existing) |
| `hybrid` | SWOT Q&A + Documents | `buildHybridPrompt()` (existing) |
| `guided-enriched` | SWOT Q&A + Micro + Macro + Dept | **NEW** `buildEnrichedGuidedPrompt()` |
| `hybrid-enriched` | SWOT Q&A + Micro + Macro + Dept + Documents | **NEW** `buildEnrichedHybridPrompt()` |

The enriched prompts will include sections like:

```
## MICRO ENVIRONMENT ANALYSIS (Porter's 5 Forces)
[Structured summary of Micro results with impact levels]

## MACRO ENVIRONMENT ANALYSIS (DESTEP)
[Structured summary of Macro results with trends]

## FUNCTIONAL ANALYSIS (Department-Level)
[Per-department strengths and weaknesses]

Use these analyses to inform and enrich the General SWOT. Micro/Macro
insights should strengthen the Opportunities and Threats sections.
Department insights should strengthen the Strengths and Weaknesses sections.
```

### Pre-Generation Summary

Before the user clicks "Generate", show a summary of what context is available:

```
Ready to Generate General SWOT

Context available:
  ✓ SWOT Q&A — 16 answers across 4 categories
  ✓ Micro Analysis — 15 insights across 5 forces
  ✓ Macro Analysis — 18 insights across 6 dimensions
  ✗ Functional Analysis — skipped
  ✓ Documents — 3 files uploaded

[Generate SWOT Analysis]
```

---

## Later from Tabs — Merge Flow

When user **skipped** Micro/Macro/Functional during the guided flow, they can complete them later from the respective tabs.

### Trigger
After the user generates Micro, Macro, or Department analysis **from the tab** (not from the guided flow), a prompt appears:

### Prompt UI

```
┌──────────────────────────────────────────────┐
│                                              │
│  ✓ Porter's 5 Forces Analysis Complete       │
│                                              │
│  Would you like to incorporate these          │
│  insights into your General SWOT Analysis?   │
│                                              │
│  This will enrich your SWOT with external    │
│  competitive intelligence from the 5 Forces  │
│  analysis.                                   │
│                                              │
│  [Yes — Update SWOT]    [No — Keep Separate] │
│                                              │
└──────────────────────────────────────────────┘
```

### If "Yes — Update SWOT"

A second prompt appears:

```
┌──────────────────────────────────────────────┐
│                                              │
│  How would you like to update?               │
│                                              │
│  [Create New Version]                        │
│  Creates SWOT v(N+1) with Micro/Macro        │
│  context included. Previous version           │
│  preserved.                                  │
│                                              │
│  [Update Current Version]                    │
│  Regenerates current SWOT version with       │
│  the new context. Overwrites existing.       │
│                                              │
└──────────────────────────────────────────────┘
```

### Behavior

| Choice | Action |
|--------|--------|
| **Create New Version** | Call `POST /api/swot/generate-stream` with all current context (including new Micro/Macro/Dept). Save as `version = latest + 1`. Previous version preserved in history. |
| **Update Current Version** | Call `POST /api/swot/generate-stream` with all current context. Overwrite the current `GeneralSwotIteration` record (same version number). |
| **No — Keep Separate** | Micro/Macro/Dept results stay in their own tables. General SWOT unchanged. User can still view them in their respective tabs. |

### Where This Prompt Appears

The prompt needs to appear in:
- `MicroAnalysisTab.tsx` — after successful Micro generation
- `MacroAnalysisTab.tsx` — after successful Macro generation
- Department SWOT section — after successful Department generation

### Detection Logic

To know whether to show the merge prompt:
1. Check if a General SWOT exists for this project (`generalIterations.length > 0`)
2. Check if the newly generated analysis was NOT already included in the latest SWOT generation
3. If both true → show the merge prompt

---

## Landing Page Updates

### Flow Indicator (Updated)

Change from 6 steps to **9 numbered steps**:

```typescript
const FLOW_STEPS = [
  { step: 1, label: 'Strengths', mandatory: true },
  { step: 2, label: 'Weaknesses', mandatory: true },
  { step: 3, label: 'Opportunities', mandatory: true },
  { step: 4, label: 'Threats', mandatory: true },
  { step: 5, label: 'Micro Analysis', mandatory: false, recommended: true },
  { step: 6, label: 'Macro Analysis', mandatory: false, recommended: true },
  { step: 7, label: 'Functional', mandatory: false },
  { step: 8, label: 'Documents', mandatory: false },
  { step: 9, label: 'Generate', mandatory: true },
]

// Visual:
//  1───2───3───4───5───6───7───8───9
//  ●───●───●───●───◐───◐───○───○───●
//
// ● = mandatory (solid)
// ◐ = recommended (half-filled or distinct style)
// ○ = optional (dashed/hollow)
```

Labels appear below the circles. Steps 5-6 marked as "Recommended", Steps 7-8 marked as "Optional".

---

## Component Architecture (Updated)

```
AnalysisPage.tsx
├── AnalysisLandingView.tsx (Mode selection)
│   └── 9-step numbered flow indicator
│   └── Mode cards (Guided / Expert)
│
├── AnalysisCopilotPanel.tsx (Right panel — ENHANCED)
│   │
│   ├── Contextual Progress Stepper
│   │   ├── Phase 1: S → W → O → T (4 circles)
│   │   ├── Phase 2: Micro → Macro (2 circles)
│   │   ├── Phase 3: Dept1 → Dept2 → ... → DeptN (dynamic)
│   │   └── Phase 4: Docs → Generate (2 circles)
│   │
│   ├── SWOT Q&A Flow (existing, steps 1-4)
│   │   ├── "Let's Begin" per category
│   │   ├── Questions with examples
│   │   ├── Summary view
│   │   └── "Save & Continue"
│   │
│   ├── Prompt Screen: Micro/Macro Recommendation
│   │   ├── [Continue (Recommended)]
│   │   └── [Skip]
│   │
│   ├── Micro Analysis Flow (NEW, step 5)
│   │   ├── "Let's Begin" (Porter's 5 Forces)
│   │   ├── 5 questions with examples
│   │   ├── Summary view
│   │   ├── Generate → POST /api/analysis/micro/generate
│   │   └── Success summary → Continue
│   │
│   ├── Macro Analysis Flow (NEW, step 6)
│   │   ├── "Let's Begin" (DESTEP)
│   │   ├── 6 questions with examples
│   │   ├── Summary view
│   │   ├── Generate → POST /api/analysis/macro/generate
│   │   └── Success summary → Continue
│   │
│   ├── Prompt Screen: Functional Analysis
│   │   ├── [Yes] → Check departments
│   │   └── [Skip]
│   │
│   ├── Functional Analysis Flow (NEW, step 7)
│   │   ├── Check departments configured
│   │   ├── Per-department: "Let's Begin" → 2 Q&A → Summary
│   │   ├── Generate → POST /api/swot/department/generate-stream
│   │   └── Success summary → Continue
│   │
│   ├── Upload Step (step 8)
│   │   ├── File upload zone
│   │   └── Continue / Skip
│   │
│   └── Generate Step (step 9)
│       ├── Context summary (what's available)
│       ├── "Generate SWOT Analysis" button
│       └── Streaming progress → Complete → Close panel
│
├── Merge Prompt Modal (NEW)
│   └── Appears in tabs after generating Micro/Macro/Dept independently
│       ├── "Yes — Update SWOT" → Version choice
│       └── "No — Keep Separate"
│
└── Main Content Area (Tabs — unchanged)
    ├── General SWOT Tab
    ├── Department SWOT Tab
    ├── Micro Analysis Tab
    └── Macro Analysis Tab
```

---

## Files to Modify

### Copilot Panel (Major Changes)
| File | Changes |
|------|---------|
| `components/analysis/AnalysisCopilotPanel.tsx` | Add phases, contextual stepper, Micro/Macro/Functional Q&A flows, prompt screens, generation calls, success states |

### Landing Page
| File | Changes |
|------|---------|
| `components/analysis/AnalysisLandingView.tsx` | Update flow indicator from 6 to 9 numbered steps |

### Main Page
| File | Changes |
|------|---------|
| `components/phases/analysis/AnalysisPage.tsx` | Pass additional props (departments, micro/macro state), handle merge prompts |

### Tab Components (Merge Prompt)
| File | Changes |
|------|---------|
| `components/phases/analysis/MicroAnalysisTab.tsx` | Add merge prompt after generation completes |
| `components/phases/analysis/MacroAnalysisTab.tsx` | Add merge prompt after generation completes |
| Department SWOT section in `AnalysisPage.tsx` | Add merge prompt after generation completes |

### API Routes
| File | Changes |
|------|---------|
| `app/api/swot/generate-stream/route.ts` | Fetch Micro/Macro/Dept results, use enriched prompt builders |
| `app/api/swot/department/generate-stream/route.ts` | Extend to accept Q&A input (not just documents) |

### Prompt Builders
| File | Changes |
|------|---------|
| `lib/ai/prompts/swot.ts` or new file | Add `buildEnrichedGuidedPrompt()`, `buildEnrichedHybridPrompt()` |
| `lib/ai/prompts/analysis/swot-guided.ts` | Extend with Micro/Macro/Dept context sections |

### Shared Components (New)
| File | Purpose |
|------|---------|
| `components/analysis/MergePromptModal.tsx` | Reusable modal for "merge into SWOT" flow |
| `components/analysis/ContextualStepper.tsx` | (Optional) Extract stepper logic if too complex inline |

---

## Technical Implementation Details

### State Management Updates (AnalysisCopilotPanel)

```typescript
// New phase system
type GuidedPhase = 'swot' | 'micro-macro-prompt' | 'micro' | 'macro' | 'functional-prompt' | 'functional' | 'documents' | 'generate'

// New state variables
const [currentPhase, setCurrentPhase] = useState<GuidedPhase>('swot')
const [microCompleted, setMicroCompleted] = useState(false)
const [macroCompleted, setMacroCompleted] = useState(false)
const [functionalCompleted, setFunctionalCompleted] = useState(false)
const [skippedMicroMacro, setSkippedMicroMacro] = useState(false)
const [skippedFunctional, setSkippedFunctional] = useState(false)
const [departments, setDepartments] = useState<Department[]>([])
const [currentDepartmentIndex, setCurrentDepartmentIndex] = useState(0)

// Micro/Macro conversation tracking
const [microConversationHistory, setMicroConversationHistory] = useState<ConversationMessage[]>([])
const [macroConversationHistory, setMacroConversationHistory] = useState<ConversationMessage[]>([])
const [departmentAnswers, setDepartmentAnswers] = useState<Record<string, { strengths: string; weaknesses: string }>>({})
```

### Phase Transitions

```
handleSaveAndContinue (after Threats)
  → setCurrentPhase('micro-macro-prompt')

handleContinueMicroMacro()
  → setCurrentPhase('micro')

handleSkipMicroMacro()
  → setSkippedMicroMacro(true)
  → setCurrentPhase('functional-prompt')

handleMicroComplete()
  → setMicroCompleted(true)
  → setCurrentPhase('macro')

handleMacroComplete()
  → setMacroCompleted(true)
  → setCurrentPhase('functional-prompt')

handleContinueFunctional()
  → checkDepartments()
  → setCurrentPhase('functional') or show "Go to Settings"

handleSkipFunctional()
  → setSkippedFunctional(true)
  → setCurrentPhase('documents')

handleFunctionalComplete()
  → setFunctionalCompleted(true)
  → setCurrentPhase('documents')

handleDocumentsComplete()
  → setCurrentPhase('generate')
```

### Micro/Macro Generation in Panel

```typescript
// After Micro Q&A summary, generate:
const handleGenerateMicro = async () => {
  const response = await fetch('/api/analysis/micro/generate', {
    method: 'POST',
    body: JSON.stringify({
      projectId,
      conversationHistory: microConversationHistory
    })
  })
  // Show success summary with insight count
  setMicroCompleted(true)
}

// Same pattern for Macro
const handleGenerateMacro = async () => {
  const response = await fetch('/api/analysis/macro/generate', {
    method: 'POST',
    body: JSON.stringify({
      projectId,
      conversationHistory: macroConversationHistory
    })
  })
  setMacroCompleted(true)
}
```

### Department Generation in Panel

```typescript
// After all department Q&A complete, generate:
const handleGenerateFunctional = async () => {
  // Build conversation history from department answers
  const conversationHistory = Object.entries(departmentAnswers).flatMap(([deptId, answers]) => [
    { role: 'assistant', content: `Analyzing ${deptId}...` },
    { role: 'user', content: `Strengths: ${answers.strengths}\nWeaknesses: ${answers.weaknesses}` }
  ])

  const response = await fetch('/api/swot/department/generate-stream', {
    method: 'POST',
    body: JSON.stringify({
      projectId,
      guidedAnswers: departmentAnswers  // New field
    })
  })
  setFunctionalCompleted(true)
}
```

---

## Implementation Order

### Step 1: AnalysisCopilotPanel — Phase System & Prompt Screens ✅
- ✅ Add `currentPhase` state and phase transitions
- ✅ Add Micro/Macro recommendation prompt screen
- ✅ Add Functional optional prompt screen
- ✅ Add "departments not configured" screen

### Step 2: Micro Q&A in Panel ✅
- ✅ Add Micro questions with examples
- ✅ Add Micro chat flow (same UX as SWOT categories)
- ✅ Add Micro summary view
- ✅ Wire up generation to existing `/api/analysis/micro/generate`
- ✅ Add success state with insight count

### Step 3: Macro Q&A in Panel ✅
- ✅ Same as Step 2 but for DESTEP (6 questions)
- ✅ Wire up to existing `/api/analysis/macro/generate`

### Step 4: Functional Q&A in Panel ✅
- ✅ Fetch departments from project settings
- ✅ Dynamic stepper with department names
- ✅ Per-department 2-question flow
- ✅ Wire up generation — API already accepts `guidedAnswers` field (confirmed Phase 6)

### Step 5: Contextual Progress Stepper ✅
- ✅ Refactor stepper to be phase-aware
- ✅ Different circle sets per phase
- ✅ Phase label above stepper

### Step 6: Update Landing Page ✅
- ✅ 9 numbered steps with mandatory/recommended/optional styling (indigo / violet / dashed)

### Step 7: Update General SWOT Generation ✅
- ✅ Fetch Micro/Macro/Dept results in generate-stream
- ✅ New enriched prompt builders (`buildEnrichedGuidedPrompt`, `buildEnrichedHybridPrompt`)
- ✅ Pre-generation context summary UI

### Step 8: Later from Tabs — Merge Flow ✅
- ✅ Add MergePromptModal component
- ✅ Wire into MicroAnalysisTab and MacroAnalysisTab
- ✅ Wire into DepartmentSwotTab (Phase 6 — added `useEffect` to detect generation completion)
- ✅ Handle version choice (new version vs update current)
- ✅ Regenerate General SWOT with enriched context

### Step 9: Testing & Verification ⏳
- ✅ TypeScript check (`npx tsc --noEmit`) — no new real errors introduced (6 remaining errors are sandbox-only due to missing React types)
- ⬜ Full build (`npm run build`) — not yet run
- ⬜ End-to-end flow testing — not yet done
- ✅ Feature log entry — 7 entries added (Phase 6)

---

## Phase 5: Infrastructure & Reliability Fixes (Completed)

> **Status:** Completed. Fixes deployed via branch `claude/review-analysis-files-8BBgh`.
> **Session Date:** February 8, 2026

### 5.1 Problem: `SwotGuidedSession` Table Missing from Database

**Symptom:** Every request to `/api/analysis/guided-session` returned 500 with `The table public.SwotGuidedSession does not exist in the current database`. This had been happening for a very long time across many deployments.

**Root Cause:** The `SwotGuidedSession` model exists in `prisma/schema.prisma` (line 582) but the table was never created in the Neon production database. The Vercel build command (`npm run build:vercel`) includes `prisma db push --accept-data-loss`, but this was not executing properly — likely due to a **Prisma version mismatch**:
- `prisma` CLI: v5.x
- `@prisma/client`: v5.x
- `@prisma/adapter-neon`: v6.x (designed for Prisma 6)
- `@prisma/config`: v7.x (designed for Prisma 7)
- A `prisma.config.cjs` file exists using Prisma 7 syntax that Prisma 5 ignores

**Fix Applied:** Table created manually via SQL in Neon SQL Editor:
```sql
CREATE TABLE IF NOT EXISTS "SwotGuidedSession" (
    "id" TEXT NOT NULL DEFAULT gen_random_uuid(),
    "projectId" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "questions" JSONB NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'not_started',
    "currentQuestion" INTEGER NOT NULL DEFAULT 0,
    "foundationContext" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "completedAt" TIMESTAMP(3),
    CONSTRAINT "SwotGuidedSession_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "SwotGuidedSession_projectId_category_key"
ON "SwotGuidedSession"("projectId", "category");
ALTER TABLE "SwotGuidedSession"
ADD CONSTRAINT "SwotGuidedSession_projectId_fkey"
FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
```

**Still Outstanding:** The Prisma version mismatch (`prisma` v5 vs `@prisma/adapter-neon` v6 vs `@prisma/config` v7) needs to be resolved to ensure `prisma db push` works reliably during Vercel builds. Without this fix, any new Prisma model added to the schema will NOT be created in the database automatically. Options:
- Upgrade `prisma` + `@prisma/client` to v6+ to match the adapter
- Or downgrade `@prisma/adapter-neon` and remove `@prisma/config` + `prisma.config.cjs`

### 5.2 Problem: DESTEP (Macro) Generation Failing — JSON Parse Error

**Symptom:** `POST /api/analysis/macro/generate` returned 500 with `Failed to parse AI response as JSON after all recovery attempts`. Micro generation worked intermittently.

**Root Cause:** Gemini AI sometimes returns JSON wrapped in markdown code blocks (`` ```json ... ``` ``) or with extra text. The `parseAIJsonResponse()` function in `lib/ai/gemini.ts` has 8 fallback strategies, but:
1. Standard JSON cleanup strategies (1-5) failed on malformed responses
2. Domain-specific regex fallbacks (6-8) only handle SWOT, Scoring, and Directional Strategy — **no fallback for DESTEP/Macro format**
3. None of the 14 generate routes were using `jsonMode: true`, which forces Gemini to use `responseMimeType: 'application/json'` for clean output

**Fix Applied (Commit 1 — `20ed8e2`):** Added `jsonMode: true` to all 14 non-streaming `generateWithGemini` calls:

| Area | Routes Fixed |
|------|-------------|
| Analysis | `macro/generate`, `micro/generate`, `department-swot/prefill`, `expert/generate` (4 calls) |
| Foundation | `refine` |
| Objectives | `generate` |
| Plans | `generate` |
| Strategies | `capabilities/generate`, `capabilities/generate-measures`, `competitive/generate`, `competitive/outcome/generate`, `corporate/generate` |
| SWOT | `generate`, `department/generate` |

**Routes already using jsonMode (no change needed):** `directional/generate` (4 calls), `expert/validate`

### 5.3 Problem: Invalid JSON Examples in AI Prompts

**Symptom:** Discovered during impact analysis of the jsonMode fix. With `jsonMode: true` enforcing strict JSON output, prompt templates containing invalid JSON syntax (pipe separators like `"trend": "increasing" | "stable" | "decreasing"`) could confuse Gemini.

**Root Cause:** 4 prompt templates used TypeScript union syntax (`|`) inside JSON examples, which is not valid JSON.

**Fix Applied (Commit 2 — `12f4c80`):** Replaced pipe separators with valid example values + separate "Valid values for" comments:

| File | Field Fixed |
|------|------------|
| `lib/ai/prompts/instructions/macro.ts` | `trend`, `timeframe` |
| `lib/ai/prompts/instructions/micro.ts` | `impactLevel` |
| `app/api/analysis/department-swot/prefill/route.ts` | `confidence` |
| `app/api/analysis/expert/generate/route.ts` | `impact`, `trend` (in micro + macro inline prompts) |

### 5.4 Commits (Phase 5)

```
20ed8e2 fix: add jsonMode to all AI generate routes to prevent JSON parse failures
12f4c80 fix: replace invalid pipe separators in AI prompt JSON examples
```

**Branch**: `claude/review-analysis-files-8BBgh`

### 5.5 Remaining Infrastructure Issues (Updated)

1. ~~**Prisma version mismatch**~~ — **RESOLVED.** `@prisma/adapter-neon` (v6) and `@prisma/config` (v7) were never actually imported or used by the application code. The app connects to Neon via standard PostgreSQL connection strings, not through the adapter. Both packages and `prisma.config.cjs` have been removed. `prisma db push` now works cleanly during Vercel builds.
2. ~~**`prisma.config.cjs`**~~ — **RESOLVED.** Deleted. Was using Prisma 7 syntax that Prisma 5 CLI ignored.
3. **No migrations directory** — The project relies entirely on `prisma db push`. Consider adding migrations for safer production schema changes.

---

## Database Considerations

No schema changes required. All existing tables are sufficient:
- `SwotGuidedSession` — SWOT Q&A answers (created manually in Neon on Feb 8, 2026 — was missing)
- `MicroAnalysisIteration` — Micro results (existing)
- `MacroAnalysisIteration` — Macro results (existing)
- `DepartmentSwotIteration` — Department results (existing)
- `GeneralSwotIteration` — General SWOT results (existing)
- `ProjectSettings` — Department configuration (existing)

**Micro/Macro/Functional Q&A persistence:** These answers are now persisted to `sessionStorage` (see Phase 6.6) — survives panel close/reopen and navigation, cleared after generation. Full DB persistence (extending `SwotGuidedSession` or creating new models) is a future enhancement if cross-session durability is needed.

**NOTE:** The Prisma version mismatch has been resolved (see Phase 5.5). `@prisma/adapter-neon` and `@prisma/config` were removed as unused dependencies. `prisma db push` now works correctly during Vercel builds, so new schema models will be created automatically.

---

*Last Updated: February 9, 2026*
*Branches:*
- *Phase 2: `claude/review-project-files-ndTy1`*
- *Phase 3-4: `claude/review-situational-analysis-WLbbA`*
- *Phase 5: `claude/review-analysis-files-8BBgh`*
- *Phase 6: `claude/review-project-docs-aohYY`*

*Latest Commits:*
- *Phase 2: feat: Enhanced guided flow with Micro/Macro/Functional analysis integration*
- *Phase 3: fix: SWOT status cards, settings crash, departments navigation*
- *Phase 3: fix: SWOT card layout, edit buttons, revise behavior, copilot panel alignment*
- *Phase 4: feat: Expert Mode — full implementation (Steps 1-13)*
- *Phase 4: fix: remove non-existent fields from expert generate DB writes*
- *Phase 4: fix: tabs always visible — restructured AnalysisPage rendering*
- *Phase 5: fix: add jsonMode to all AI generate routes to prevent JSON parse failures*
- *Phase 5: fix: replace invalid pipe separators in AI prompt JSON examples*
- *Phase 6: fix: resolve Micro/Macro state loss, Prisma mismatch, and Phase 2 gaps*
- *Phase 6: ui: align landing pages and copilot panels across Foundation and Analysis*
- *Phase 6: fix: UI polish, navigation state, and session persistence*
