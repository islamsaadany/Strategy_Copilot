# Copilot Flow - Comprehensive Design Document

> **Document Purpose:** This document captures the complete design for implementing a Copilot (guided conversation) approach alongside the existing Expert (document upload) approach for Phases 1 & 2 of the Strategy Formulation platform.

> **Last Updated:** February 2026

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [User Types & Approaches](#2-user-types--approaches)
3. [Copilot Intensity Map](#3-copilot-intensity-map)
4. [Phase 1: Foundation - Design](#4-phase-1-foundation---design)
5. [Phase 2: Analysis - Design](#5-phase-2-analysis---design)
6. [Guided Session UX Patterns](#6-guided-session-ux-patterns)
7. [Data Architecture](#7-data-architecture)
8. [UI/UX Specifications](#8-uiux-specifications)
9. [Integration with Existing Flow](#9-integration-with-existing-flow)
10. [Phase Completion Rules](#10-phase-completion-rules)
11. [Future Considerations](#11-future-considerations)
12. [Additional Design Decisions](#12-additional-design-decisions)
13. [Platform-Wide Tooltip Onboarding System](#13-platform-wide-tooltip-onboarding-system)
14. [Flow & Behavior Decisions](#14-flow--behavior-decisions)
15. [Department SWOT - Detailed Flow](#15-department-swot---detailed-flow)
16. [Expert Path & Cross-Phase Behaviors](#16-expert-path--cross-phase-behaviors)
17. [Edge Cases & Data Integrity](#17-edge-cases--data-integrity)
18. [Export & Documentation](#18-export--documentation)
19. [Implementation Roadmap](#19-implementation-roadmap)
20. [Foundation Implementation Decisions (Phase 1)](#20-foundation-implementation-decisions-phase-1)
21. [Foundation Rollout & Expert Mode Redesign (February 2026)](#21-foundation-rollout--expert-mode-redesign-february-2026)

---

## 1. Executive Summary

### The Problem

The platform was originally built for **consultants** who:
- Have documents and findings from clients
- Upload documents → AI generates outcomes → Consultant reviews/edits
- Are experts who know what good looks like

However, **individual users** (non-consultants) need a different approach:
- They don't have documents ready
- They may not know what information is needed
- They need guidance through questions to surface their own knowledge
- They need a conversational, guided experience

### The Solution

Implement a **dual-approach system** that offers:

| Approach | User Type | Flow |
|----------|-----------|------|
| **Expert** | Consultants with documents | Upload → Generate → Review |
| **Copilot** | Individuals without documents | Questions → Answers → Generate → Review |

Both approaches **converge at AI Generation** - the difference is only in how we gather the input material.

### Key Design Principles

1. **Contextual Integration** - User chooses approach per component (not globally)
2. **Mixing Allowed** - Users can upload documents AND do guided sessions (richer context)
3. **Seamless Experience** - Both approaches feel native, not bolted-on
4. **Progress Persistence** - Auto-save everything, resume anytime
5. **Gap Detection** - AI identifies missing information and suggests how to fill it

---

## 2. User Types & Approaches

### Expert Approach (Consultants)

```
Documents (from client)
    ↓
Upload to Platform
    ↓
AI Extracts & Analyzes
    ↓
Generates Outcomes
    ↓
Consultant Reviews/Edits
    ↓
Confirms & Moves Forward
```

**Characteristics:**
- Already have raw material (client data)
- Know what good looks like
- Need AI to accelerate synthesis
- Focus on refinement, not discovery

### Copilot Approach (Individuals)

```
Structured Questions
    ↓
User Answers (from their knowledge)
    ↓
AI Synthesizes Answers
    ↓
Generates Same Outcomes
    ↓
User Reviews/Edits
    ↓
Confirms & Moves Forward
```

**Characteristics:**
- Don't have documents ready
- May not know what's needed
- Need guidance to surface knowledge
- Focus on discovery, then refinement

### Hybrid Approach (Both)

```
Documents + Guided Answers
    ↓
Combined Context
    ↓
AI Uses All Inputs
    ↓
Richer Outcomes
    ↓
Review/Edit
```

**When to use:**
- Partial documents that don't cover everything
- Want to supplement docs with personal insights
- AI detects gaps in documents, offers to fill via questions

---

## 3. Copilot Intensity Map

| Phase | Component | Copilot Intensity | What Copilot Does |
|-------|-----------|-------------------|-------------------|
| **1. Foundation** | Who We Are | 🔴 High | 7 structured questions |
| | Purpose | 🔴 High | 4 discovery questions |
| | Winning Aspiration | 🔴 High | 4 vision questions |
| | North Star | 🔴 High | 5 metrics questions |
| | Core Values | 🔴 High | 5 culture questions |
| **2. Analysis** | General SWOT | 🔴 High | 4 mini-sessions (S/W/O/T) |
| | Department SWOT | 🟡 Medium | AI pre-fill + verification conversation |
| | Micro (Porter's) | ✅ Already Copilot | 5 guided questions (existing) |
| | Macro (DESTEP) | ✅ Already Copilot | 6 guided questions (existing) |
| **3. Strategy** | Corporate | 🟡 Medium | Guided IFE/EFE scoring |
| | Competitive | 🟡 Medium | Value discipline choice questions |
| | Directional | 🟢 Low | AI recommends → User edits |
| | Capabilities | 🟢 Low | AI recommends → User edits |
| **4. Plans** | Tactical | 🟢 Low | AI generates from directions |
| | Objectives | 🟢 Low | AI generates → User adjusts |

---

## 4. Phase 1: Foundation - Design

### 4.1 Overview

Foundation has 5 components, each with a guided session option:

1. **Who We Are** - 7 questions (identity)
2. **Purpose** - 4 questions (why we exist)
3. **Winning Aspiration** - 4 questions (vision of victory)
4. **North Star** - 5 questions (success metrics)
5. **Core Values** - 5 questions (culture & behaviors)

### 4.2 Component Entry Point

When user enters a Foundation component, they see:

```
┌─────────────────────────────────────────────────────────────┐
│  Foundation > Who We Are                                    │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  How would you like to create your "Who We Are" statement?  │
│                                                              │
│  ┌────────────────────┐  ┌────────────────────┐             │
│  │  📄 Upload Docs     │  │  💬 Guide Me        │             │
│  │  I have documents  │  │  Walk me through   │             │
│  │  with this info    │  │  with questions    │             │
│  └────────────────────┘  └────────────────────┘             │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

Both options remain as **tabs** - fulfilled ones get a checkmark.

### 4.3 Guided Questions by Component

#### Who We Are (7 Questions)

| # | Question | What It Captures |
|---|----------|------------------|
| 1 | What type of organization are you? (e.g., technology company, consulting firm, manufacturer) | Company Type |
| 2 | What products, services, or solutions do you offer? | What We Provide |
| 3 | Who are your customers? What industries or segments do you serve? | Target Segment |
| 4 | Where do you operate? (Local, regional, national, international - which markets?) | Geographic Location |
| 5 | How do customers find and buy from you? (Direct sales, partnerships, digital, referrals?) | How We Get Clients |
| 6 | How do you deliver your value internally? What's your operational approach? | How We Operate |
| 7 | What makes you different from competitors? What's your unique edge? | Competitive Proposition |

**Source:** Knowledge Hub - Foundation > Who We Are > Seven Questions Framework

#### Purpose (4 Questions)

| # | Question | What It Captures |
|---|----------|------------------|
| 1 | Why did this organization start? What problem or need was it created to solve? | Origin & Why |
| 2 | Who benefits most from your work, and how do their lives or work improve? | Impact Focus |
| 3 | If your organization disappeared tomorrow, what would the world lose? | Unique Contribution |
| 4 | What do you want employees to feel about why they come to work every day? | Emotional Resonance |

#### Winning Aspiration (4 Questions)

| # | Question | What It Captures |
|---|----------|------------------|
| 1 | Imagine it's 3 years from now and you've "won" - paint me that picture. What does success look like? | Vision of Victory |
| 2 | What specific, measurable achievements would prove you've succeeded? | Success Criteria |
| 3 | What's the stretch goal that excites you but also feels ambitious? | Stretch Element |
| 4 | Where do you want to stand relative to your competitors in 3 years? | Market Position |

#### North Star (5 Questions)

| # | Question | What It Captures |
|---|----------|------------------|
| 1 | What financial metric would best indicate you're on track? (e.g., revenue target, profit margin, growth rate) | Financial |
| 2 | What customer metric matters most to you? (e.g., retention rate, NPS score, customer count) | Customer |
| 3 | What operational metric shows you're working effectively? (e.g., efficiency, quality, speed) | Operational |
| 4 | What people metric reflects a healthy team and culture? (e.g., engagement, retention, capability) | People |
| 5 | Looking at these metrics together, what's the ONE number that would tell you everything is working? | Primary North Star |

#### Core Values (5 Questions)

| # | Question | What It Captures |
|---|----------|------------------|
| 1 | Think of someone who perfectly embodies your culture - what 3 behaviors do they consistently show? | Positive Behaviors |
| 2 | What behavior would be unacceptable here, even if the person delivers great results? | Non-negotiables |
| 3 | When your team is at its best, what does that look like? How do people interact? | Team Dynamics |
| 4 | How do you want people to treat customers, even when it's difficult? | Customer Treatment |
| 5 | What do you want people to say about working here when talking to friends? | Culture Identity |

### 4.4 Foundation Generation Flow

**Per-Component Generation:**
- Each component can be generated independently
- User completes guided session → Reviews summary → Confirms → AI generates draft
- Draft appears in the main form for further editing

**Output after Guided Session:**
1. Session closes
2. Summary screen appears: "Here's what I understood from your answers..."
3. User can [Edit Answers] or [Confirm & Generate]
4. AI generates the component content
5. Content fills the main form
6. User can further refine with AI or edit manually

---

## 5. Phase 2: Analysis - Design

### 5.1 Overview

Analysis has 4 sub-components:

1. **General SWOT** - 4 mini-sessions (Strengths, Weaknesses, Opportunities, Threats)
2. **Department SWOT** - AI pre-fills from General SWOT, user verifies/expands
3. **Micro Analysis** - Already conversational (Porter's 5 Forces)
4. **Macro Analysis** - Already conversational (DESTEP)

### 5.2 General SWOT - Four Mini-Sessions

Instead of one long session, SWOT is broken into 4 focused mini-sessions that user can complete in any order.

#### Strengths Discovery (4 Questions)

| # | Question | What It Probes |
|---|----------|----------------|
| 1 | What do customers consistently praise about your organization? What keeps them coming back? | Customer-perceived strengths |
| 2 | What unique resources, skills, or capabilities do you have that competitors lack? | Unique capabilities |
| 3 | What do you do better than anyone else in your market? What's your "unfair advantage"? | Competitive advantage |
| 4 | What advantages come from your history, relationships, location, or reputation? | Structural advantages |

#### Weaknesses Discovery (4 Questions)

| # | Question | What It Probes |
|---|----------|----------------|
| 1 | What do customers complain about or wish you did better? | Customer-perceived gaps |
| 2 | What resources or capabilities are you lacking compared to competitors? | Capability gaps |
| 3 | What internal processes cause the most friction, delays, or frustration? | Operational weaknesses |
| 4 | Where do you typically lose deals or customers, and why? | Competitive vulnerabilities |

#### Opportunities Discovery (4 Questions)

| # | Question | What It Probes |
|---|----------|----------------|
| 1 | What market trends or changes could benefit your organization in the next 2-3 years? | Market trends |
| 2 | What unmet customer needs have you noticed that you could potentially address? | Unmet needs |
| 3 | What weaknesses do your competitors have that you could exploit? | Competitor gaps |
| 4 | What new technologies, partnerships, or regulatory changes could create opportunities for you? | External enablers |

#### Threats Discovery (4 Questions)

| # | Question | What It Probes |
|---|----------|----------------|
| 1 | What are competitors doing that concerns you most? | Competitive threats |
| 2 | What market or industry changes could negatively impact your business? | Market risks |
| 3 | Which of your weaknesses could become critical if left unaddressed? | Internal risks |
| 4 | What economic, regulatory, or technological shifts could disrupt your business model? | External disruptions |

### 5.3 SWOT Input Display

```
┌─────────────────────────────────────────────────────────────┐
│  Analysis > General SWOT                                    │
│                                                              │
│  📥 YOUR INPUTS                                              │
│  ┌─────────────────────────────────────────────────────────┐│
│  │ 💬 Guided Sessions                                      ││
│  │ ├── Strengths Discovery (4 answers)    [View] [+ Add]   ││
│  │ ├── Weaknesses Discovery (4 answers)   [View] [+ Add]   ││
│  │ └── Opportunities Discovery (3 answers)[View] [+ Add]   ││
│  │                                                         ││
│  │ 📄 Uploaded Documents                                   ││
│  │ ├── Market Research Q4.pdf             [View] [Delete]  ││
│  │ └── Competitor Analysis.xlsx           [View] [Delete]  ││
│  └─────────────────────────────────────────────────────────┘│
│                                                              │
│  ⚠️ Missing: No inputs for Threats yet                      │
│     [💬 Answer Questions] or [📄 Upload Document]           │
│                                                              │
│  [Generate SWOT from all inputs →]                          │
└─────────────────────────────────────────────────────────────┘
```

### 5.4 SWOT Generation Trigger

**Generate button becomes active when:**
- At least 2 SWOT categories have input (guided answers OR documents)
- Warning shown if inputs are thin

**Gap Detection:**
- AI reads uploaded documents
- Identifies which S/W/O/T categories are covered
- Suggests guided questions for uncovered areas

### 5.5 Department SWOT - AI Pre-fill with Conversation

**Flow:**
1. User navigates to Department SWOT tab
2. Selects a department (e.g., "Marketing")
3. AI shows what it found from General SWOT:

```
┌─────────────────────────────────────────────────────────────┐
│  Department SWOT > Marketing                                │
│                                                              │
│  🤖 Based on your General SWOT, I found these relevant to   │
│     Marketing:                                               │
│                                                              │
│  Strengths:                                                  │
│  • Strong brand recognition                                  │
│    (from General SWOT: "Well-known brand in the region...")  │
│  • Digital marketing capabilities                            │
│    (from General SWOT: "Advanced digital presence...")       │
│                                                              │
│  Weaknesses:                                                 │
│  • Limited budget                                            │
│    (from General SWOT: "Resource constraints in...")         │
│                                                              │
│  Does this look right? Would you like to adjust or add more? │
│                                                              │
│  [Looks Good ✓] [Adjust These] [Add More Strengths] [Add More Weaknesses]
└─────────────────────────────────────────────────────────────┘
```

4. User can verify, edit, or expand
5. Conversation continues if user wants to add more
6. Final department SWOT saved

### 5.6 Micro & Macro - Already Copilot

**Existing Features (no changes needed):**
- 5-question flow for Porter's 5 Forces (Micro)
- 6-question flow for DESTEP (Macro)
- "Help me understand" → explanation
- "Answer for me" → AI generates suggested answer
- "Explain differently" → personalized explanation
- "Deep Research" → research prompt generation

### 5.7 Micro/Macro Feedback to SWOT

**After completing Micro or Macro analysis:**

```
┌─────────────────────────────────────────────────────────────┐
│  ✓ Micro Analysis Complete                                  │
│                                                              │
│  Your competitive analysis revealed new insights that could │
│  enhance your SWOT analysis:                                 │
│                                                              │
│  • High supplier concentration → potential Threat            │
│  • Competitor weakness in service → potential Opportunity    │
│                                                              │
│  [Update SWOT with insights] [Keep SWOT as is]              │
└─────────────────────────────────────────────────────────────┘
```

---

## 6. Guided Session UX Patterns

### 6.1 Session Panel Layout

Guided sessions appear in a **slideout panel** (not modal):

```
┌────────────────────────────────┬─────────────────────────┐
│                                │  Guided Session         │
│  Main Page Content             │  ───────────────────    │
│  (visible for context)         │                         │
│                                │  Question 3 of 7        │
│                                │  ━━━━━━━━━━○○○○        │
│                                │                         │
│                                │  🤖 What makes your     │
│                                │  organization unique    │
│                                │  compared to others?    │
│                                │                         │
│                                │  ┌───────────────────┐  │
│                                │  │ User types here   │  │
│                                │  └───────────────────┘  │
│                                │                         │
│                                │  [← Back] [Continue →]  │
└────────────────────────────────┴─────────────────────────┘
```

### 6.2 Question Flow (One-by-One)

Each question appears individually with:
- Progress indicator (Question X of Y)
- The question text
- Input field for answer
- Back/Continue navigation

### 6.3 Shallow Answer Handling

If user gives a shallow answer (e.g., "Quality" for competitive advantage):

**Always probe with 1-2 follow-ups:**

```
🤖 "Quality is important! Can you tell me more specifically -
    what aspect of quality? Is it product durability, service
    responsiveness, attention to detail, or something else?"
```

AI accepts the elaboration and moves on. Maximum 2 follow-up probes per question.

### 6.4 Session Persistence

**Auto-save always:**
- Progress saved after each answer
- No warning on close (seamless)
- "Resume Session" appears when user returns
- Progress bar shows where they left off

### 6.5 Session Completion Flow

**For Foundation components:**
1. Last question answered
2. Summary screen appears: "Here's what I understood..."
3. Shows all Q&A pairs
4. Options: [Edit Answers] [Confirm & Generate]
5. On confirm: AI generates component content
6. Content fills main form

**For SWOT mini-sessions:**
1. Last question answered
2. AI generates SWOT items from answers
3. Shows draft items: "Based on your answers, here are your Strengths..."
4. Options: [Edit Items] [Add More] [Confirm]
5. On confirm: Items saved to SWOT

### 6.6 Re-running/Editing Sessions

If user wants to modify a completed session:

**Edit Mode:**
- Shows all previous answers
- User can modify any answer
- Can add new Q&A pairs
- Preserves existing work while allowing refinement

---

## 7. Data Architecture

### 7.1 New Database Model

```prisma
model GuidedSession {
  id              String    @id @default(cuid())
  projectId       String
  phase           String    // 'foundation' | 'analysis'
  component       String    // 'who-we-are' | 'purpose' | 'strengths' | etc.

  // Question & Answer data
  questions       Json      // [{id, question, answer, answeredAt, followUps}]

  // Status tracking
  status          String    // 'in_progress' | 'completed'
  currentQuestion Int       @default(0)

  // Timestamps
  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt
  completedAt     DateTime?

  // Relations
  project         Project   @relation(fields: [projectId], references: [id])

  @@unique([projectId, phase, component])
  @@index([projectId])
}
```

### 7.2 Questions JSON Structure

```typescript
interface GuidedQuestion {
  id: string                    // Unique question ID
  questionNumber: number        // 1, 2, 3...
  questionText: string          // The question asked
  answer: string | null         // User's answer
  answeredAt: Date | null       // When answered
  followUps: {                  // If shallow answer triggered follow-up
    question: string
    answer: string
    answeredAt: Date
  }[]
}
```

### 7.3 Integration with Existing Models

**Foundation:**
- GuidedSession linked to FoundationIteration via projectId + component
- When generating, system checks for GuidedSession data
- Combines with any uploaded documents

**Analysis:**
- GuidedSession linked to GeneralSwotIteration
- Multiple sessions per project (one per S/W/O/T category)
- Department SWOT references General SWOT + own GuidedSession

### 7.4 Virtual Document Display

Guided sessions appear in "Your Inputs" section:

```typescript
interface InputSource {
  type: 'guided-session' | 'uploaded-file'
  id: string
  name: string           // "Who We Are (7 answers)" or "Market Research.pdf"
  answersCount?: number  // For guided sessions
  fileSize?: number      // For uploaded files
  createdAt: Date
  status: 'complete' | 'in_progress'
}
```

---

## 8. UI/UX Specifications

### 8.1 Tab Design (Upload vs Guide Me)

```
┌─────────────────────────────────────────────────────────────┐
│  [📄 Upload Documents ✓]  [💬 Guide Me ◐]                   │
└─────────────────────────────────────────────────────────────┘

States:
- Empty: No indicator
- In Progress: ◐ (half-filled circle)
- Complete: ✓ (checkmark)
- Both Complete: Both get ✓
```

### 8.2 Progress Indicators

**Per-Component (in panel):**
```
Question 3 of 7
━━━━━━━━━━○○○○
```

**Phase Overview:**
```
Foundation Progress
┌─────────────────────────────────────────────────────────────┐
│ ✓ Who We Are        💬 Guided    │ ○ North Star             │
│ ✓ Purpose           📄 Uploaded  │ ○ Core Values            │
│ ◐ Winning Aspiration 💬 In Progress                         │
└─────────────────────────────────────────────────────────────┘
```

### 8.3 Navigation Buttons

**Component Level:**
```
[← Previous: Purpose]            [Save & Continue → Winning Aspiration]
```

**Phase Completion:**
```
┌─────────────────────────────────────────────────────────────┐
│  Foundation Complete!                                        │
│                                                              │
│  ✓ Who We Are          ✓ North Star                         │
│  ✓ Purpose             ✓ Core Values                        │
│  ✓ Winning Aspiration                                       │
│                                                              │
│      [Review Foundation]     [Save & Go to Analysis →]      │
└─────────────────────────────────────────────────────────────┘
```

### 8.4 Input Sources Display

```
┌─────────────────────────────────────────────────────────────┐
│  📥 YOUR INPUTS                                              │
│  ┌─────────────────────────────────────────────────────────┐│
│  │ 💬 Guided Sessions                                      ││
│  │ ├── Who We Are (7 answers)           [View] [Edit]      ││
│  │ ├── Strengths Discovery (4 answers)  [View] [Edit]      ││
│  │ └── Weaknesses Discovery (4 answers) [View] [Edit]      ││
│  │                                                         ││
│  │ 📄 Uploaded Documents                                   ││
│  │ ├── Market Research Q4.pdf           [View] [Delete]    ││
│  │ └── Competitor Analysis.xlsx         [View] [Delete]    ││
│  └─────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────┘
```

### 8.5 Expert User Soft Suggestion

When consultant uploads comprehensive docs:

```
┌─────────────────────────────────────────────────────────────┐
│  ✓ 3 documents uploaded with rich content                   │
│                                                              │
│  💡 Your documents appear comprehensive. You can generate   │
│     directly or use guided questions to fill any gaps.      │
│                                                              │
│  [Generate SWOT →]  [Check for gaps first]                  │
└─────────────────────────────────────────────────────────────┘
```

---

## 9. Integration with Existing Flow

### 9.1 What Stays the Same

- **File Upload:** Same Vercel Blob storage, same text extraction
- **AI Generation:** Same Gemini API calls, same prompts (enhanced with guided data)
- **Version History:** Same iteration-based versioning
- **Micro/Macro Analysis:** Already conversational, no changes needed
- **Review/Edit Flow:** Same component editors

### 9.2 What Changes

| Area | Current | With Copilot |
|------|---------|--------------|
| **Entry Point** | Upload only | Upload OR Guide Me tabs |
| **Input Sources** | Files only | Files + Guided Sessions |
| **Context for AI** | Extracted text | Extracted text + Q&A transcript |
| **Gap Detection** | None | AI suggests missing areas |
| **Department SWOT** | Generate only | AI pre-fill + conversation |

### 9.3 API Changes Needed

**New Endpoints:**
- `POST /api/guided-session` - Create/resume session
- `GET /api/guided-session/[projectId]/[component]` - Get session
- `PATCH /api/guided-session/[id]` - Update answer
- `POST /api/guided-session/[id]/complete` - Mark complete

**Modified Endpoints:**
- `POST /api/foundation/refine` - Include guided session data
- `POST /api/swot/generate` - Include guided session data
- `POST /api/swot/department/generate` - Include General SWOT context

### 9.4 Prompt Modifications

AI prompts need to handle both input types:

```typescript
function buildFoundationPrompt(component: string, inputs: {
  uploadedDocs?: string[],
  guidedSession?: GuidedQuestion[]
}) {
  let context = '';

  if (inputs.uploadedDocs?.length) {
    context += `## From Uploaded Documents:\n${inputs.uploadedDocs.join('\n')}\n\n`;
  }

  if (inputs.guidedSession?.length) {
    context += `## From User's Guided Session:\n`;
    for (const q of inputs.guidedSession) {
      context += `Q: ${q.questionText}\nA: ${q.answer}\n\n`;
    }
  }

  return `${FOUNDATION_INSTRUCTIONS}\n\n${context}\n\nGenerate the ${component}...`;
}
```

---

## 10. Phase Completion Rules

### 10.1 Foundation Phase

**Required to move to Analysis:**
- All 5 components must have content
- Content can come from: guided session, document upload, or manual entry
- Each component must be confirmed (not just draft)

**Completion Indicators:**
- Per-component: ✓ when content exists and confirmed
- Phase: "Complete" when all 5 are ✓

### 10.2 Analysis Phase

**Required to move to Strategy:**
- General SWOT must be complete (minimum requirement)
- If Micro Analysis started → must be completed
- If Macro Analysis started → must be completed
- If Micro/Macro completed → should update SWOT with insights

**Optional but Recommended:**
- Department SWOT (if departments configured)
- Micro Analysis (Porter's 5 Forces)
- Macro Analysis (DESTEP)

**Completion Flow:**
```
General SWOT ✓ (required)
    ↓
[Optional] Micro Analysis → Updates SWOT
    ↓
[Optional] Macro Analysis → Updates SWOT
    ↓
[Optional] Department SWOT
    ↓
Ready for Strategy Phase
```

---

## 11. Future Considerations

### 11.1 Phases 3 & 4 Copilot Extension

**Corporate Strategy (Medium Copilot):**
- Guided IFE scoring through questions
- Guided EFE scoring through questions
- IE Matrix explanation and implications

**Competitive Strategy (Medium Copilot):**
- Value discipline discovery questions
- Gap analysis conversation

**Directional Strategy (Low Copilot):**
- AI recommends directions
- User reviews and adjusts

**Capabilities (Low Copilot):**
- AI recommends capabilities
- User reviews and adjusts

### 11.2 Deep Search Integration

Future enhancement for Analysis:
- "Research for Me" option
- Platform performs deep search via APIs
- Returns document that feeds into analysis
- User doesn't need to leave platform

### 11.3 Smart Gap Detection

Future enhancement:
- AI reads partial documents
- Identifies specific gaps (not just categories)
- Generates targeted questions to fill exact gaps
- "Your market research covers competitors but not suppliers. Want to answer 2 questions about supplier relationships?"

### 11.4 Conversation Memory

Future enhancement:
- AI remembers context across phases
- "In Foundation, you mentioned quality is your edge. Tell me more about how that manifests as a strength..."
- Cross-references earlier answers for deeper insights

---

## Appendix A: Component-Question Mapping

### Foundation Components

| Component | Questions | Source |
|-----------|-----------|--------|
| Who We Are | 7 | Knowledge Hub - Seven Questions Framework |
| Purpose | 4 | New - Purpose Discovery |
| Winning Aspiration | 4 | New - Vision Discovery |
| North Star | 5 | New - Metrics Discovery |
| Core Values | 5 | New - Culture Discovery |

### Analysis Components

| Component | Sessions | Questions per Session |
|-----------|----------|----------------------|
| General SWOT | 4 (S/W/O/T) | 4 each |
| Department SWOT | Per department | AI pre-fill + verification |
| Micro Analysis | 1 | 5 (existing) |
| Macro Analysis | 1 | 6 (existing) |

---

## Appendix B: State Transitions

### Guided Session States

```
[Not Started] → [In Progress] → [Completed]
                     ↑              ↓
                     └──── [Editing] ←┘
```

### Input Source States

```
Upload Tab:
[Empty] → [Has Files] → [✓ Complete]

Guide Me Tab:
[Empty] → [◐ In Progress] → [✓ Complete]

Combined:
[Both ✓] = Richest context for AI
```

---

## 12. Additional Design Decisions

### 12.1 AI Output Styling

**Decision:** Hybrid approach - professional language while preserving user's key terms.

When AI generates content from guided session answers:
- Rephrase for professional tone
- Keep user's authentic brand language (e.g., "white-glove service")
- Don't quote directly with quotation marks

**Example:**
- User said: "We're really good at customer service, people love us"
- AI generates: "Exceptional customer service culture driving high customer loyalty"
- But if user said: "Our white-glove service approach" → Keep "white-glove service"

### 12.2 Contradiction Handling

**Decision:** Flag contradictions for user clarification.

When guided session answers contradict uploaded documents:
- Surface the contradiction before generation
- Ask user to clarify which is accurate
- Don't silently pick one source over another

**Example UI:**
```
⚠️ We noticed a discrepancy:
   • Document says: "Revenue: $5M"
   • You answered: "$10M company"

   Which is correct? [Use $5M] [Use $10M] [Let me clarify...]
```

### 12.3 Incomplete Generation Warning

**Decision:** Soft reminder when session is complete but not generated.

If user completes all questions but doesn't click "Generate":
- Show gentle prompt: "You have completed answers but haven't generated your [component] yet"
- Don't force generation
- User might want to add documents first

### 12.4 Existing Projects Support

**Decision:** Copilot features available to all projects.

- No lockout for projects created before Copilot feature
- If component is incomplete, guided sessions can help
- Seamless upgrade path

### 12.5 Multi-User Permissions

**Decision:** Anyone with project access can use guided sessions.

- All project members can start/complete guided sessions
- Aligns with collaborative nature of the platform
- Activity logged for audit trail

### 12.6 Session Expiry

**Decision:** No expiry - sessions persist indefinitely.

- Projects can be dormant; no reason to expire session data
- Show "Started X days ago" indicator
- User can always resume where they left off

### 12.7 Analytics Tracking

**Decision:** Basic tracking for product improvement.

Track:
- Which approach chosen (Upload vs Guide Me)
- Session completion rates
- Phase/component popularity

Don't track:
- Individual answer content
- Time per question (privacy)
- Detailed behavior patterns

### 12.8 Help & Onboarding

**Decision:** Inline hints as default, plus first-time tooltip tour.

**Inline hints (always visible):**
```
[📄 Upload Documents] [💬 Guide Me]
Upload documents you have, or let us guide you with questions
```

**First-time tooltip tour:**
- Triggered on first visit to any major page
- Sequential tooltips explaining features
- User clicks "Next" to progress
- Can skip/dismiss
- See Section 13 for full Platform-Wide Tooltip System design

### 12.9 Mobile Support

**Decision:** Full priority - guided sessions must work great on mobile.

- Individual users (Copilot target) likely use mobile
- Slideout panel becomes full-screen on mobile
- Touch-friendly input fields
- Responsive progress indicators

### 12.10 Question Skipping

**Decision:** Skip allowed, but must complete before generation.

- User can skip questions they don't know yet
- Shows "X of Y answered, Z skipped"
- Must answer all before generating
- Can return to skipped questions in any order

### 12.11 Answer Length Guidance

**Decision:** Soft guidance via placeholder text.

**Placeholder example:**
```
"A few sentences is usually enough - the more detail, the better the output."
```

- No character limits
- No validation on length
- Shallow answers trigger follow-up probes (see 6.3)

### 12.12 Foundation Session Structure

**Decision:** Individual sessions only (no bulk option for now).

- 25 questions in one sitting is overwhelming
- Individual component sessions allow natural breaks
- Can add bulk/quick-start option later based on feedback

### 12.13 Cross-Phase Context Referencing

**Decision:** Reference Foundation context directly in Analysis questions (not just a context card).

When user enters Analysis guided sessions, AI should:
- Reference specific Foundation answers in questions
- Feel like a knowledgeable assistant who remembers what you said
- Create continuity between phases

**Example flow:**
```
🤖 "I've reviewed your Foundation - you're a healthcare technology
    company serving hospitals and clinics. Let's explore your
    situation. First, let's identify your strengths.

    You mentioned 'white-glove service' as your edge. What do
    customers specifically praise about your service?"
```

**Benefits:**
- More conversational and personalized
- Demonstrates system intelligence
- Questions become more targeted and relevant
- Better mobile experience (no separate context card)

---

---

## 14. Flow & Behavior Decisions

### 14.1 Phase Transition Messages

**Decision:** Choice prompt with expectations before moving to next phase.

When user completes Foundation and is ready for Analysis:
```
┌─────────────────────────────────────────────────────────────┐
│  ✓ Foundation Complete!                                     │
│                                                              │
│  Ready for Situational Analysis?                            │
│  We'll use your Foundation answers to ask targeted          │
│  questions about your strengths, weaknesses, opportunities, │
│  and threats.                                                │
│                                                              │
│  [Review Foundation]     [Continue to Analysis →]           │
└─────────────────────────────────────────────────────────────┘
```

### 14.2 Foundation Prerequisite

**Decision:** Block Analysis until Foundation is complete.

- User cannot access Analysis guided sessions without completing Foundation
- Foundation provides essential context for targeted Analysis questions
- Message: "Please complete Foundation first to unlock Analysis"
- Upload-only path still available for experts who skip guided sessions

### 14.3 AI Reference Intelligence

**Decision:** Dynamic relevance - AI reads all Foundation content and picks most relevant pieces per question.

- Not just static mapping (e.g., "always use Who We Are for industry")
- AI intelligently selects relevant context for each specific question
- Example: If user mentioned "we struggle with technology" in Foundation, reference that when asking about Weaknesses

### 14.4 Content Editing & Session Relationship

**Decision:** Session preserved + regeneration option available.

When user edits generated content after guided session:
- Original session answers remain unchanged
- Edits are tracked as manual modifications
- User can click "Regenerate from Answers" to get fresh output from same session
- Useful if they want to discard manual edits and start over

### 14.5 Re-opening Completed Sessions

**Decision:** Full edit mode available.

Users can reopen any completed session to:
- Modify existing answers
- Add follow-up information
- Review what they originally said
- Then regenerate content if desired

### 14.6 Version Control Integration

**Decision:** Session snapshots per iteration.

How guided sessions interact with the versioning system:

```
Session State (live, editable)
    ↓
User clicks "Generate"
    ↓
v0 created + snapshot of session state attached
    ↓
User edits session (adds more detail)
    ↓
User clicks "Regenerate"
    ↓
v1 created + new snapshot of session state attached
```

**Benefits:**
- Full traceability: "What answers created this output?"
- Edit freedom: Change session without affecting old versions
- Audit trail: Can compare session snapshots across versions
- Can always see what inputs produced which output

**Implementation:**
- Each iteration stores `sessionSnapshot` JSON with the session state at generation time
- Live session remains editable
- Old snapshots are read-only references

### 14.7 Department SWOT AI Relevance

**Decision:** AI inference to determine relevance.

When pre-filling Department SWOT from General SWOT:
- AI reads each General SWOT item
- Infers whether it's relevant to the specific department
- No manual tagging required from user during General SWOT
- Shows confidence in relevance: "This seems relevant because..."

### 14.7 No Relevant Items for Department

**Decision:** Transition to probing questions.

When General SWOT has nothing relevant for a department:
```
🤖 "Your General SWOT doesn't mention [Department] specifically.
    Let me ask about your [Department] team's strengths and challenges.

    What does your [Department] team do particularly well?"
```

Smooth transition, no dead ends.

### 14.8 Poor Quality Output Recovery

**Decision:** Regenerate + Edit session options.

If AI generates poor quality output:
- **[Regenerate]** - Same inputs, try again (might get different result)
- **[Edit Answers]** - "Want to add more detail to your answers?"
- Manual editing always available
- No feedback prompt (keeps UI clean)

### 14.9 Team Session Visibility

**Decision:** All sessions visible to all project members.

- Anyone on the project can view guided session Q&A
- Supports collaboration and knowledge sharing
- Activity logged for audit trail
- Sessions feed into shared project content anyway

### 14.10 Simultaneous Sessions

**Decision:** Fully parallel work allowed.

- Different team members can work on different components simultaneously
- Person A on "Strengths", Person B on "Weaknesses" = no conflict
- Same component = last save wins (standard behavior)
- No locking mechanism needed

### 14.11 Copilot Availability Scope

**Decision:** All Foundation and Analysis components get Copilot support.

**Foundation (5 components):**
- Who We Are (7 questions)
- Purpose (4 questions)
- Winning Aspiration (4 questions)
- North Star (5 questions)
- Core Values (5 questions)

**Analysis:**
- General SWOT - 4 mini-sessions (S/W/O/T, 4 questions each)
- Department SWOT - Per-department guided sessions (requires department setup first)
- Micro Analysis - Already conversational (5 questions)
- Macro Analysis - Already conversational (6 questions)

---

## 15. Department SWOT - Detailed Flow

> **Prerequisite:** User must configure departments in Project Settings before Department SWOT becomes available.

### 15.1 Department Setup Flow

```
User enters Analysis > Department SWOT tab
    ↓
If no departments configured:
    ↓
┌─────────────────────────────────────────────────────────────┐
│  Department SWOT                                             │
│                                                              │
│  ⚠️ No departments configured                                │
│                                                              │
│  To analyze strengths and weaknesses by department,         │
│  first set up your departments in Project Settings.         │
│                                                              │
│  [Go to Project Settings →]                                 │
└─────────────────────────────────────────────────────────────┘
```

### 15.2 After Departments Configured

```
User returns to Department SWOT tab
    ↓
Shows department selector:
    ↓
┌─────────────────────────────────────────────────────────────┐
│  Department SWOT                                             │
│                                                              │
│  Select a department to analyze:                            │
│                                                              │
│  ┌─────────────────┐ ┌─────────────────┐ ┌─────────────────┐│
│  │ Marketing       │ │ Operations      │ │ Finance         ││
│  │ ○ Not started   │ │ ○ Not started   │ │ ○ Not started   ││
│  └─────────────────┘ └─────────────────┘ └─────────────────┘│
│  ┌─────────────────┐ ┌─────────────────┐                    │
│  │ HR              │ │ IT              │                    │
│  │ ○ Not started   │ │ ○ Not started   │                    │
│  └─────────────────┘ └─────────────────┘                    │
└─────────────────────────────────────────────────────────────┘
```

### 15.3 Per-Department Guided Session

When user selects a department (e.g., "Marketing"):

**Step 1: AI Pre-fill from General SWOT**
```
🤖 "I've analyzed your General SWOT for items relevant to Marketing.
    Here's what I found:

    Strengths:
    • Strong brand recognition
      (from General SWOT: "Well-known brand in the region...")
    • Digital marketing capabilities
      (from General SWOT: "Advanced digital presence...")

    Weaknesses:
    • Limited budget
      (from General SWOT: "Resource constraints in...")

    Does this look right for your Marketing team?"

    [Looks Good ✓] [Adjust These] [Add More]
```

**Step 2: If "Add More" or nothing found - Guided Questions**

Questions specific to the department:

| # | Question | What It Probes |
|---|----------|----------------|
| 1 | What does your [Department] team do particularly well? What are they known for? | Department strengths |
| 2 | What unique skills or capabilities does your [Department] team have? | Unique capabilities |
| 3 | What challenges does your [Department] team face? What holds them back? | Department weaknesses |
| 4 | What resources or support does your [Department] team need but doesn't have? | Resource gaps |

### 15.4 Department Questions - AI Personalization

The AI should reference:
1. **Foundation context** - Company industry, size, competitive edge
2. **General SWOT** - Organization-wide findings
3. **Department name** - Tailored to the specific department

**Example for Marketing:**
```
🤖 "You mentioned in your Foundation that you serve healthcare companies.
    What marketing strategies work best for reaching your healthcare
    audience? What does your Marketing team excel at?"
```

**Example for IT:**
```
🤖 "You noted 'technology struggles' as a weakness earlier.
    What specific IT challenges does your team face?
    What capabilities are they lacking?"
```

### 15.5 Department Completion Status

```
┌─────────────────────────────────────────────────────────────┐
│  Department SWOT                                             │
│                                                              │
│  ┌─────────────────┐ ┌─────────────────┐ ┌─────────────────┐│
│  │ Marketing       │ │ Operations      │ │ Finance         ││
│  │ ✓ Complete      │ │ ◐ In progress   │ │ ○ Not started   ││
│  │ 3S, 2W          │ │ 1S, 0W          │ │                 ││
│  └─────────────────┘ └─────────────────┘ └─────────────────┘│
│                                                              │
│  Overall: 2 of 5 departments complete                       │
└─────────────────────────────────────────────────────────────┘
```

### 15.6 Department Completion Requirements

**Decision:** User can complete any subset of departments.

- Not all departments are required to have SWOT analysis
- User decides which departments need detailed analysis
- Progress shows "X of Y departments complete" for visibility
- No blocking - user can proceed to next phase with partial completion

### 15.7 Adding Departments Mid-Analysis

**Decision:** Add via Project Settings, appears immediately.

If user needs to add a new department after starting analysis:
1. Go to Project Settings
2. Add the new department
3. Return to Department SWOT tab
4. New department appears in the selector

Settings remains the source of truth for department list.

### 15.8 Department Questions Consistency

**Decision:** Same 4 questions for all departments.

- Consistent experience across departments
- AI personalization (referencing context) provides customization
- Questions are department-agnostic but AI makes them specific:
  - "What does your **Marketing** team do particularly well?"
  - "What does your **IT** team do particularly well?"
- Keeps implementation simple
- Can add department-specific questions later if needed

---

## 16. Expert Path & Cross-Phase Behaviors

### 16.1 Expert Path Clarification

**Decision:** Content required either way (upload OR guided session).

- Experts can upload documents to Foundation and generate without guided questions
- Individuals can use guided sessions to generate Foundation content
- Both paths produce Foundation content that unlocks Analysis
- The "Guide Me" tab exists for experts but they can ignore it
- Foundation content is the prerequisite, not the method of creation

### 16.2 Mixing Approaches Across Phases

**Decision:** Fully flexible - users can mix approaches.

- User can use upload path for Foundation, then switch to Copilot for Analysis
- AI can still reference generated Foundation content (not just guided session answers)
- No forced consistency between phases
- Each phase/component independently chooses approach

### 16.3 Micro/Macro Context Enhancement

**Decision:** Enhance Micro (Porter's 5) and Macro (DESTEP) with Foundation context.

Current conversational flow remains, but questions become smarter:

**Current:**
```
🤖 "Tell me about competitive rivalry in your industry"
```

**Enhanced:**
```
🤖 "You mentioned you're in healthcare tech serving hospitals.
    Tell me about competitive rivalry - who are your main competitors
    for hospital IT budgets?"
```

- Keep existing "Help me understand", "Answer for me" features
- Add Foundation references to make questions more relevant
- No structural changes, just smarter prompts

### 16.4 SWOT Update from Micro/Macro

**Decision:** Suggestion prompt after completing Micro or Macro.

After completing Porter's 5 Forces or DESTEP:

```
┌─────────────────────────────────────────────────────────────┐
│  ✓ Micro Analysis Complete                                  │
│                                                              │
│  We found 3 insights that could enhance your SWOT:          │
│                                                              │
│  • High supplier concentration → potential Threat            │
│  • Competitor weakness in service → potential Opportunity    │
│  • Low buyer switching costs → potential Threat              │
│                                                              │
│  [Review & Add to SWOT]  [Skip for now]                     │
└─────────────────────────────────────────────────────────────┘
```

- Non-intrusive: user decides what to add
- Shows specific suggestions with rationale
- Can skip and add manually later

---

## 17. Edge Cases & Data Integrity

### 17.1 Department Deletion with SWOT Data

**Decision:** Warning before deletion, then remove data.

When user tries to delete a department that has SWOT data:

```
┌─────────────────────────────────────────────────────────────┐
│  ⚠️ Delete Marketing Department?                            │
│                                                              │
│  This department has SWOT analysis data:                    │
│  • 3 Strengths                                               │
│  • 2 Weaknesses                                              │
│                                                              │
│  This data will be permanently deleted.                     │
│                                                              │
│  [Cancel]  [Delete Anyway]                                  │
└─────────────────────────────────────────────────────────────┘
```

- Prevents accidental data loss
- User makes informed decision
- Data deleted if they proceed

### 17.2 Foundation Reset After Analysis

**Decision:** Allow with warning about downstream impact.

When user tries to clear/reset Foundation after completing Analysis:

```
┌─────────────────────────────────────────────────────────────┐
│  ⚠️ Reset Foundation?                                        │
│                                                              │
│  Your Foundation content is referenced by:                  │
│  • Analysis guided sessions (context used in questions)     │
│  • SWOT items (may reference Foundation findings)           │
│                                                              │
│  Resetting won't delete Analysis, but future generations    │
│  will lack this context.                                    │
│                                                              │
│  [Cancel]  [Reset Anyway]                                   │
└─────────────────────────────────────────────────────────────┘
```

- Users have control over their data
- Clear explanation of consequences
- Existing Analysis preserved but context degraded

---

## 18. Export & Documentation

### 18.1 Guided Session Export

**Decision:** Optional - user chooses to include or exclude.

When exporting project (Excel/PowerPoint):

```
┌─────────────────────────────────────────────────────────────┐
│  Export Options                                              │
│                                                              │
│  ☑️ Foundation content                                       │
│  ☑️ SWOT Analysis                                            │
│  ☑️ Micro & Macro Analysis                                   │
│  ☐ Include Guided Session Q&A (audit trail)                 │
│                                                              │
│  [Export]                                                   │
└─────────────────────────────────────────────────────────────┘
```

- Default: exclude (clean output)
- Optional: include for full audit trail
- Appears as appendix section when included

### 18.2 Knowledge Hub Updates

**Decision:** Add guided questions as new section in each phase's Knowledge Hub page.

**New section in Foundation Knowledge Hub:**
```
## Guided Discovery Questions

These questions help you build your Foundation through guided conversation.
You can also use them to prepare answers before starting a project.

### Who We Are (7 Questions)
1. What type of organization are you?
2. What products, services, or solutions do you offer?
...
```

- Valuable for users who want to prepare offline
- Complements existing theoretical content
- Links to guided sessions in the app

---

## 19. Implementation Roadmap

### 19.1 Recommended Implementation Order

**Phase 1: Foundation Guided Sessions**
- Build guided session infrastructure (panel, persistence, snapshots)
- Implement 5 Foundation component sessions (25 questions total)
- Add Upload vs Guide Me tabs
- Test end-to-end flow

**Phase 2: General SWOT Guided Sessions**
- Implement 4 SWOT mini-sessions (16 questions total)
- Add gap detection for mixed inputs (upload + guided)
- Input sources display (Your Inputs section)

**Phase 3: Department SWOT with AI Pre-fill**
- Department setup prerequisite check
- AI pre-fill from General SWOT
- Per-department guided questions
- Completion status tracking

**Phase 4: Micro/Macro Context Enhancement**
- Add Foundation context to existing Porter's 5 questions
- Add Foundation context to existing DESTEP questions
- No structural changes, just smarter prompts

**Phase 5: Cross-Phase Features**
- SWOT update suggestions from Micro/Macro
- Cross-phase context referencing polish
- Export options for guided sessions

### 19.2 Dependencies

```
Phase 1 (Foundation)
    ↓
Phase 2 (SWOT) ←── depends on Foundation for context
    ↓
Phase 3 (Department) ←── depends on General SWOT for pre-fill
    ↓
Phase 4 (Micro/Macro) ←── depends on Foundation for context
    ↓
Phase 5 (Cross-Phase) ←── depends on all above
```

---

## 20. Foundation Implementation Decisions (Phase 1)

> **Note:** This section captures specific implementation decisions made during Phase 1 development of Foundation Guided Sessions.

### 20.1 Simple Q&A Chat UI (Not Complex)

**Decision:** Foundation guided sessions use a SIMPLE chat-style Q&A, NOT the complex Micro Analysis pattern.

**What we DON'T include (unlike Micro Analysis):**
- ❌ "Help me understand" button
- ❌ "Answer for me" button
- ❌ "Explain differently" button
- ❌ Deep Research prompts

**What we DO include:**
- ✅ Simple question from Copilot
- ✅ Text input for user's answer
- ✅ Examples to inspire (shown below question)
- ✅ Send button to submit answer
- ✅ Progress bar

**Rationale:** Foundation questions are straightforward identity/strategy questions that users should be able to answer from their own knowledge. They don't need AI assistance to understand or answer - they just need guidance on what to share.

### 20.2 Conversational Questions with Examples

**Decision:** Questions are phrased conversationally with raw, factual examples.

**Question style:**
```
"Let's start simple - what type of organization are you? Don't overthink it."
```

**Example style (raw, not marketing):**
```
Examples to inspire you:
• An F&B retail company
• A logistics company
• A management consultancy
• A real estate developer
```

**Anti-pattern (avoid marketing language):**
```
❌ "A fast-growing F&B retail brand revolutionizing casual dining"
❌ "An innovative logistics company transforming supply chains"
```

**Rationale:** The "Who We Are" section needs to be factual and raw, not marketing fluff. Examples should demonstrate the expected tone and detail level.

### 20.3 Session States and Button Behavior

**Decision:** Three distinct button states with different behaviors.

| Session State | Button Text | Button Style | Icon | On Click |
|---------------|-------------|--------------|------|----------|
| No session | "Guide Me" | Indigo | Chat bubbles | Start fresh Q&A |
| In progress | "Continue" | Green | Play | Resume from last question |
| Completed | "Refine" | Amber | Edit pencil | Show choice modal |

**Session status values:**
- `in_progress` - User has started but not completed
- `completed` - User has applied generated content to Foundation
- `archived` - Old session preserved when user chose "Start Fresh"

### 20.4 Exit Confirmation Modal

**Decision:** Show confirmation when user tries to close panel with unsaved progress.

**Trigger:** User clicks outside panel OR presses Escape while session has answered questions.

**Modal content:**
```
┌─────────────────────────────────────────┐
│  Leaving so soon?                       │
│                                         │
│  Your progress is saved. You can        │
│  continue anytime by clicking the       │
│  "Continue" button.                     │
│                                         │
│  [Keep Going]  [Continue Later]         │
└─────────────────────────────────────────┘
```

**Rationale:** Prevents accidental data loss and reassures users their progress is saved.

### 20.5 Refine Flow for Completed Sessions

**Decision:** When session is completed, clicking "Refine" shows a choice modal.

**Choice modal:**
```
┌─────────────────────────────────────────┐
│  You've already completed this guide    │
│  What would you like to do?             │
│                                         │
│  ┌─────────────────────────────────┐   │
│  │  📝 Edit Previous Answers       │   │
│  │  Review and adjust your answers │   │
│  └─────────────────────────────────┘   │
│                                         │
│  ┌─────────────────────────────────┐   │
│  │  🔄 Start Fresh                 │   │
│  │  Begin from question 1          │   │
│  └─────────────────────────────────┘   │
└─────────────────────────────────────────┘
```

**Behaviors:**
- **Edit Previous Answers** → Opens panel directly in Summary view with all answers editable
- **Start Fresh** → Archives old session (renamed with timestamp), creates new session from Q1

**Rationale:** Users may want to refine their answers after seeing generated output, or start over with completely new information.

### 20.6 Thinking Indicator Between Questions

**Decision:** Show animated "thinking" indicator between questions to avoid mechanical feeling.

**Flow:**
1. User submits answer → Answer appears in chat
2. Input is disabled, thinking dots appear (~1 second)
3. Next question fades in

**Visual:**
```
┌─────────────────────────────────────┐
│  Copilot                            │
│  ●  ●  ● (bouncing animation)       │
└─────────────────────────────────────┘
```

**Implementation:**
- 3 dots with staggered `animation-delay` (0ms, 150ms, 300ms)
- Uses Tailwind's `animate-bounce`
- ~1 second delay before showing next question

**Rationale:** Makes the conversation feel more natural and human-like rather than instant and robotic.

### 20.7 Enhanced Generating View

**Decision:** Clean, centered generating message with branding.

**Visual:**
```
┌─────────────────────────────────────────┐
│                                         │
│            [Spinner centered]           │
│                                         │
│           STRATEGY COPILOT              │
│       Generating Who We Are             │
│                                         │
│  ┌───────────────────────────────────┐  │
│  │ (streaming content preview)       │  │
│  └───────────────────────────────────┘  │
│                                         │
└─────────────────────────────────────────┘
```

**Elements:**
- Spinner centered above text (not inline)
- "STRATEGY COPILOT" branding (uppercase, indigo)
- "Generating [Component]" headline
- No subtitle (removed to avoid over-explaining)
- Streaming content preview (if available)

**Rationale:** Clean, minimal generating view. The spinner and headline communicate progress; no need for extra explanation.

### 20.8 AI Generation Using Hard-Coded Instructions

**Decision:** AI generates content using existing hard-coded Foundation instructions (same as Expert path).

**Flow:**
1. User completes all questions → Summary view
2. User clicks "Generate [Component]"
3. API calls Gemini with:
   - Hard-coded Foundation instructions from `lib/ai/prompts/instructions/foundation.ts`
   - User's Q&A pairs as context
   - Component-specific formatting rules
4. Streaming response displayed in panel
5. User reviews and applies to Foundation

**Rationale:** Ensures consistent quality and format between Expert (upload) and Copilot (guided) paths. Both converge at the same AI generation step.

### 20.9 Summary of Chat Flow

```
┌─────────────────────────────────────────────────────────────┐
│                    FOUNDATION GUIDED SESSION                 │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  1. WELCOME                                                  │
│     "Let's define your Who We Are together.                 │
│      I'll ask you 7 questions."                             │
│                                                              │
│  2. TIP                                                      │
│     💡 "The more detail you share, the better I can         │
│        craft your strategic content."                        │
│                                                              │
│  3. QUESTION (with examples)                                 │
│     Copilot: "Let's start simple - what type of             │
│              organization are you?"                          │
│     Examples: • An F&B retail company                        │
│               • A logistics company                          │
│               • A management consultancy                     │
│                                                              │
│  4. USER ANSWERS                                             │
│     User: "We are a healthcare technology company"          │
│                                                              │
│  5. THINKING INDICATOR (1 second)                           │
│     Copilot: ● ● ●                                          │
│                                                              │
│  6. NEXT QUESTION                                            │
│     Copilot: "What products or services do you offer?"      │
│     Examples: • Meals, desserts, and beverages              │
│               • Strategy consulting                          │
│                                                              │
│  ... (repeat for all questions) ...                          │
│                                                              │
│  7. SUMMARY VIEW                                             │
│     Shows all Q&A pairs, user can edit any                  │
│     [Generate Who We Are] button                             │
│                                                              │
│  8. GENERATING VIEW                                          │
│     Strategy Copilot                                         │
│     Generating Who We Are                                    │
│     [streaming content]                                      │
│                                                              │
│  9. REVIEW VIEW                                              │
│     Shows generated content                                  │
│     [Regenerate with feedback] [Apply to Foundation]        │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

### 20.10 Shallow Answer Handling

**Decision:** Use simple character length check to detect shallow answers. AI relevance check reserved for future.

**Current Implementation (Option B):**
- If answer is less than 15 characters, show a prompt encouraging more detail
- User can choose to "Add More Detail" or "Continue Anyway"
- No API call required, instant feedback

**Visual:**
```
┌─────────────────────────────────────────────────────────────┐
│  ⚠️ Your answer seems brief. Adding more detail will help   │
│     generate better content.                                │
│                                                              │
│  [Add More Detail]  [Continue Anyway]                       │
└─────────────────────────────────────────────────────────────┘
```

**Behaviors:**
- **Add More Detail** → Clear input, focus for user to type more
- **Continue Anyway** → Accept the short answer and proceed

**Future Consideration (Option A - AI Relevance Check):**
For a future release, consider using AI to validate answer relevance:
- Send question + answer to lightweight AI call
- Check if answer actually addresses the question
- Would catch irrelevant answers, not just short ones
- Trade-off: API latency and cost per answer

**Rationale:** Option B provides immediate, friction-free guidance without API overhead. Most users giving short answers need encouragement to elaborate rather than content filtering. AI relevance checking can be added later if shallow/irrelevant answers become a significant issue.

### 20.11 Continue Resume Position

**Decision:** When user exits and clicks "Continue", resume at the NEXT unanswered question.

**Implementation:**
- When saving an answer, also save `currentQuestion` as the next question index
- This ensures "Continue" opens at the new question, not the one just answered
- User sees the question they need to answer, not their previous answer

**Example flow:**
1. User answers Q3 → Exits
2. Session saves: answer for Q3, currentQuestion = 4
3. User clicks "Continue" → Opens at Q4

**Why this matters:**
Without this, clicking "Continue" would show the last answered question's answer in chat, making it seem like the session didn't progress.

---

## 21. Foundation Rollout & Expert Mode Redesign (February 2026)

> **Note:** This section documents the complete design for rolling out Copilot Flow across all Foundation components AND redesigning the Expert Mode with template-based workflow.

### 21.1 Overview

**Scope:**
1. **Copilot Enhancements** - Post-completion flow with "Save & Continue" / "Save & Exit" options
2. **Expert Mode Redesign** - Template-based upload replacing left/right panel approach
3. **Hybrid Support** - Allow mixing Expert + Copilot per component
4. **Refinement Chat** - Per-component AI refinement conversations

### 21.2 Entry Point: Choice Screen

**Decision:** Users see a choice screen when entering Foundation (not tabs).

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  Foundation                                                                  │
│  ─────────────────────────────────────────────────────────────────────────  │
│                                                                              │
│  How would you like to build your Strategic Foundation?                     │
│                                                                              │
│  ┌───────────────────────────────────┐  ┌───────────────────────────────────┐
│  │                                   │  │                                   │
│  │  📄 EXPERT MODE                   │  │  💬 COPILOT MODE                  │
│  │                                   │  │                                   │
│  │  I have client interview data     │  │  Guide me with questions          │
│  │                                   │  │                                   │
│  │  • Download template              │  │  • Answer 25 guided questions     │
│  │  • Paste interview answers        │  │  • AI generates from your answers │
│  │  • AI synthesizes & enhances      │  │  • Component by component         │
│  │                                   │  │                                   │
│  │  Best for consultants with        │  │  Best for those who need          │
│  │  existing client data             │  │  guidance on what to share        │
│  │                                   │  │                                   │
│  └───────────────────────────────────┘  └───────────────────────────────────┘
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

**Behavior:**
- Choice screen appears when Foundation has no content yet
- If Foundation has existing content, show the Review & Refine view instead
- User can switch modes per-component (hybrid allowed)

### 21.3 Copilot Mode: Post-Completion Flow

**Decision:** After user reviews generated content, offer two options.

```
┌─────────────────────────────────────────────────────────────────┐
│  ✓ Here's your generated Who We Are                             │
│                                                                  │
│  [Generated content preview...]                                 │
│                                                                  │
│  ───────────────────────────────────────────────────────────────│
│  [Regenerate]                                                    │
│                                                                  │
│  ┌─────────────────────────────────────────────────────────────┐│
│  │ ✅ Save & Continue to Purpose →                             ││
│  │    Apply content and move to next component                 ││
│  └─────────────────────────────────────────────────────────────┘│
│                                                                  │
│  ┌─────────────────────────────────────────────────────────────┐│
│  │ 💾 Save & Exit                                              ││
│  │    Apply content and close                                  ││
│  └─────────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────────┘
```

**Component Order:**
1. Who We Are → 2. Purpose → 3. Winning Aspiration → 4. North Star → 5. Core Values

**Last Component (Core Values):**
- "Save & Continue" changes to "Save & Complete Foundation"
- Triggers celebration modal

### 21.4 Foundation Complete Celebration

**Decision:** Show celebration modal when all 5 components are completed.

```
┌─────────────────────────────────────────────────────────────────┐
│                                                                  │
│                          🎉                                      │
│                                                                  │
│            Foundation Complete!                                  │
│                                                                  │
│  You've successfully defined your Strategic Foundation:         │
│                                                                  │
│  ✅ Who We Are                                                   │
│  ✅ Purpose                                                      │
│  ✅ Winning Aspiration                                           │
│  ✅ North Star                                                   │
│  ✅ Core Values                                                  │
│                                                                  │
│  [Review Foundation]  [Continue to Situational Analysis →]      │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

**Behavior:**
- "Review Foundation" closes modal, shows Foundation content
- "Continue to Situational Analysis" navigates to Analysis phase

### 21.5 Expert Mode: Template-Based Workflow

**Decision:** Replace left/right panel with template upload approach.

#### Step 1: Download & Fill Template

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  Foundation - Expert Mode                                                    │
│  ─────────────────────────────────────────────────────────────────────────  │
│                                                                              │
│  STEP 1: Download & Fill Template                                           │
│  ┌─────────────────────────────────────────────────────────────────────────┐│
│  │                                                                          ││
│  │  📥 Foundation Interview Template                                        ││
│  │                                                                          ││
│  │  Download our Excel template, paste your client interview answers,      ││
│  │  and upload it back for AI synthesis.                                   ││
│  │                                                                          ││
│  │  Template includes:                                                      ││
│  │  • 5 components (Who We Are, Purpose, etc.)                             ││
│  │  • 20 answer columns per component                                       ││
│  │  • Role-based headers (CEO, CFO, etc.)                                  ││
│  │  • Instructions sheet                                                    ││
│  │                                                                          ││
│  │  [📥 Download Template]                                                  ││
│  │                                                                          ││
│  └─────────────────────────────────────────────────────────────────────────┘│
│                                                                              │
│  STEP 2: Upload Completed Template                                          │
│  ┌─────────────────────────────────────────────────────────────────────────┐│
│  │                                                                          ││
│  │    ┌─────────────────────────────────────────────────────────────────┐  ││
│  │    │                                                                  │  ││
│  │    │              📤 Drag and drop your completed template            │  ││
│  │    │                      or click to browse                          │  ││
│  │    │                                                                  │  ││
│  │    │                    Accepts: .xlsx, .xls                          │  ││
│  │    │                                                                  │  ││
│  │    └─────────────────────────────────────────────────────────────────┘  ││
│  │                                                                          ││
│  │    💡 Need more than 20 answers per component? Upload multiple files.   ││
│  │                                                                          ││
│  └─────────────────────────────────────────────────────────────────────────┘│
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

#### Step 2: AI Generation

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                                                                              │
│                              [Spinner]                                       │
│                                                                              │
│                         STRATEGY COPILOT                                     │
│                  Generating your Foundation...                               │
│                                                                              │
│  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ 60%                                │
│  Processing: Core Values                                                     │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

#### Step 3: Review & Refine

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  Foundation - Expert Mode                                    [📤 Export]    │
│  ─────────────────────────────────────────────────────────────────────────  │
│                                                                              │
│  ✅ Foundation generated from 3 templates (47 interview answers)            │
│                                                                              │
│  ┌─────────────────────────────────────────────────────────────────────────┐│
│  │  WHO WE ARE                                              [💬 Refine]   ││
│  │  ─────────────────────────────────────────────────────────────────────  ││
│  │                                                                          ││
│  │  We are a healthcare technology company serving hospitals and clinics   ││
│  │  across the Middle East. We provide electronic medical record systems   ││
│  │  and telemedicine platforms that enable better patient outcomes         ││
│  │  through digital innovation and seamless care coordination.             ││
│  │                                                                          ││
│  │                                                           [Edit ✏️]     ││
│  └─────────────────────────────────────────────────────────────────────────┘│
│                                                                              │
│  ┌─────────────────────────────────────────────────────────────────────────┐│
│  │  PURPOSE                                                 [💬 Refine]   ││
│  │  ... (similar structure for all 5 components)                           ││
│  └─────────────────────────────────────────────────────────────────────────┘│
│                                                                              │
│  ┌─────────────────────────────────────────────────────────────────────────┐│
│  │  📝 Draft (auto-saved 2 min ago)                                        ││
│  │  Versions: v1 (Feb 1) • v2 (Feb 2)                    [Save Version]    ││
│  └─────────────────────────────────────────────────────────────────────────┘│
│                                                                              │
│  [🔄 Upload New Template]                    [✅ Complete Foundation →]     │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 21.6 Excel Template Structure

**Decision:** 5 rows (one per component) × 20 answer columns with role-based headers.

**Sheet 1: Instructions**
```
FOUNDATION INTERVIEW TEMPLATE
─────────────────────────────

How to use this template:
1. Go to the "Foundation" sheet
2. For each component (Who We Are, Purpose, etc.):
   - Paste interview answers from different stakeholders
   - Use one column per interviewee
   - Edit the column headers to match your interviewees
3. Upload the completed template to Strategy Copilot
4. AI will synthesize all answers into cohesive content

Tips:
• You don't need to fill all 20 columns - use as many as you have
• Direct quotes work best - paste what people actually said
• Include diverse perspectives (C-suite, managers, frontline)
• If you have more than 20 sources, upload multiple templates
```

**Sheet 2: Foundation**
```
┌────────────────────┬────────┬────────┬────────┬────────┬────────┬─────┬──────────┐
│ Component          │ CEO    │ CFO    │ COO    │ CHRO   │ CTO    │ ... │ Other 20 │
├────────────────────┼────────┼────────┼────────┼────────┼────────┼─────┼──────────┤
│ Who We Are         │        │        │        │        │        │     │          │
│ Purpose            │        │        │        │        │        │     │          │
│ Winning Aspiration │        │        │        │        │        │     │          │
│ North Star         │        │        │        │        │        │     │          │
│ Core Values        │        │        │        │        │        │     │          │
└────────────────────┴────────┴────────┴────────┴────────┴────────┴─────┴──────────┘
```

**AI Synthesis Prompt Addition:**
> "You are receiving multiple interview answers from different stakeholders for each Foundation component. Synthesize these perspectives into a unified, coherent statement. Identify common themes, reconcile differences, and create content that represents the organization's collective voice."

### 21.7 Refinement Chat Panel

**Decision:** Per-component refinement chat in a slideout panel.

```
┌─────────────────────────────────┬───────────────────────────────────────────┐
│                                 │  💬 Refine: Who We Are                     │
│  Foundation                     │  ─────────────────────────────────────────│
│  (main content visible,         │                                            │
│   slightly dimmed)              │  Current content:                          │
│                                 │  ┌───────────────────────────────────────┐ │
│                                 │  │ "We are a healthcare technology       │ │
│                                 │  │  company serving hospitals..."        │ │
│                                 │  └───────────────────────────────────────┘ │
│                                 │                                            │
│                                 │  Quick refinements:                        │
│                                 │  [Make concise] [More professional]        │
│                                 │  [Add specifics] [Simplify]                │
│                                 │                                            │
│                                 │  ─────────────────────────────────────────│
│                                 │                                            │
│                                 │  You: "Make it more concise, 3 sentences" │
│                                 │                                            │
│                                 │  AI: Here's a condensed version:          │
│                                 │  ┌───────────────────────────────────────┐ │
│                                 │  │ "We are a healthcare technology       │ │
│                                 │  │  company providing EMR and tele-      │ │
│                                 │  │  medicine to Middle East hospitals,   │ │
│                                 │  │  enabling better patient outcomes."   │ │
│                                 │  └───────────────────────────────────────┘ │
│                                 │                                            │
│                                 │  [Apply] [Try Again] [Keep Original]       │
│                                 │                                            │
│                                 │  ┌───────────────────────────────────────┐ │
│                                 │  │ Type refinement request...     [Send] │ │
│                                 │  └───────────────────────────────────────┘ │
│                                 │                                            │
└─────────────────────────────────┴───────────────────────────────────────────┘
```

**Token Consumption:** ~$0.001 per refinement request (minimal cost).

**Chat History:** Limited to last 5 messages per component to control tokens.

### 21.8 Hybrid Mode & Mode Switching

**Decision:** Allow mixing Expert + Copilot per component.

**Progress Indicator:**
```
┌────────────────────────────────────────────────────────────────────┐
│  FOUNDATION PROGRESS                                                │
│                                                                     │
│  ✅ Who We Are         📄 Expert     (from template upload)        │
│  ✅ Purpose            📄 Expert     (from template upload)        │
│  ✅ Winning Aspiration 💬 Copilot   (from guided session)         │
│  ◐  North Star         💬 Copilot   (in progress)                  │
│  ○  Core Values        —            (not started)                  │
│                                                                     │
└────────────────────────────────────────────────────────────────────┘
```

**Mode Switch Warning:**
```
┌─────────────────────────────────────────────────────────────────────────────┐
│  ⚠️ Switch to Expert Mode for "Who We Are"?                                 │
│                                                                              │
│  You have 5 answers saved in Copilot mode.                                  │
│                                                                              │
│  Switching to Expert mode will:                                             │
│  • Archive your Copilot answers (accessible in history)                     │
│  • Start fresh with template upload for this component                      │
│                                                                              │
│  💡 Tip: You can copy your Copilot answers into the template               │
│     if you want to include them.                                            │
│                                                                              │
│  [Cancel]  [View My Copilot Answers]  [Switch to Expert]                    │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 21.9 Versioning System

**Decision:** Hybrid approach - Auto-save + Manual versioning.

**Behavior:**
- **Auto-save:** Continuous, invisible, saves as "Draft"
- **Manual "Save Version":** Creates explicit checkpoints (v1, v2, v3...)
- **Version Pills:** Click to view/load previous versions

**UI:**
```
┌────────────────────────────────────────────────────────────────────┐
│  📝 Draft (auto-saved 2 min ago)                                   │
│  Versions: v1 (Feb 1) • v2 (Feb 2)           [Save Version]        │
└────────────────────────────────────────────────────────────────────┘
```

### 21.10 Left/Right Panel Deprecation

**Decision:** Remove left/right panel approach for Expert Mode.

**Rationale:**
- Template upload generates complete Foundation at once
- Single-column view with [Edit] and [Refine] per component is cleaner
- Comparison toggle (original vs. enhanced) parked for future implementation

### 21.11 Implementation Phases

| Phase | Scope | Effort | Priority |
|-------|-------|--------|----------|
| 1 | Copilot post-completion flow (Save & Continue / Save & Exit) | Small | High |
| 2 | Foundation celebration modal | Small | High |
| 3 | Choice screen (Expert vs Copilot entry) | Medium | High |
| 4 | Excel template creation & download | Medium | High |
| 5 | Template upload & parsing | Medium | High |
| 6 | Expert mode AI generation (synthesize multi-answers) | Medium | High |
| 7 | Expert mode Review & Refine UI | Medium | High |
| 8 | Refinement chat panel | Medium | Medium |
| 9 | Mode switch warning & hybrid support | Small | Medium |
| 10 | Version system integration | Small | Medium |

### 21.12 New Files Required

| File | Purpose |
|------|---------|
| `components/foundation/ModeChoiceScreen.tsx` | Expert vs Copilot choice screen |
| `components/foundation/ExpertMode.tsx` | Template upload & review flow |
| `components/foundation/ExpertReviewView.tsx` | Single-column review UI |
| `components/foundation/RefinementChatPanel.tsx` | Per-component refinement chat |
| `components/foundation/FoundationCelebration.tsx` | Completion celebration modal |
| `components/foundation/ModeSwitchWarning.tsx` | Warning modal for mode switching |
| `components/foundation/FoundationProgress.tsx` | Progress indicator with mode badges |
| `lib/templates/foundation-template.ts` | Excel template generation logic |
| `lib/templates/foundation-parser.ts` | Excel template parsing logic |
| `app/api/foundation/template/download/route.ts` | Template download endpoint |
| `app/api/foundation/expert/generate/route.ts` | AI generation from template |
| `app/api/foundation/refine/route.ts` | Per-component refinement API |

### 21.13 Files to Modify

| File | Changes |
|------|---------|
| `components/phases/foundation/FoundationPage.tsx` | Add choice screen, hybrid mode support, remove left/right panels |
| `components/copilot/GuidedSessionPanel.tsx` | Add post-completion options (Save & Continue / Save & Exit) |
| `lib/ai/prompts/instructions/foundation.ts` | Add synthesis prompt for multi-answer input |
| `prisma/schema.prisma` | Add `sourceMode` field to track Expert vs Copilot per component |

### 21.14 API Endpoints

**New Endpoints:**

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/foundation/template/download` | GET | Download Excel template |
| `/api/foundation/expert/generate` | POST | Generate Foundation from template(s) |
| `/api/foundation/refine` | POST | Refine single component via chat |

**Request/Response for Expert Generate:**
```typescript
// POST /api/foundation/expert/generate
// Request:
{
  projectId: string
  templateData: {
    component: string  // 'who-we-are' | 'purpose' | etc.
    answers: {
      role: string     // 'CEO' | 'CFO' | etc.
      content: string  // The interview answer
    }[]
  }[]
}

// Response (streaming):
{
  type: 'chunk' | 'complete' | 'error'
  component?: string
  content?: string
}
```

**Request/Response for Refine:**
```typescript
// POST /api/foundation/refine-component
// Request:
{
  projectId: string
  component: string
  currentContent: string
  refinementRequest: string
  chatHistory?: { role: 'user' | 'ai', content: string }[]
}

// Response:
{
  refinedContent: string
}
```

### 21.15 Implementation Status (February 2026)

> **Status:** ✅ FULLY IMPLEMENTED

All 10 phases have been implemented and tested:

| Phase | Feature | Status | Implementation Notes |
|-------|---------|--------|---------------------|
| 1 | Copilot post-completion flow | ✅ Complete | Save & Continue / Save & Exit in GuidedSessionPanel |
| 2 | Foundation celebration modal | ✅ Complete | FoundationCelebration.tsx component |
| 3 | Choice screen (Expert vs Copilot) | ✅ Complete | ModeChoiceScreen.tsx component |
| 4 | Excel template creation & download | ✅ Complete | /api/foundation/template/route.ts (GET) |
| 5 | Template upload & parsing | ✅ Complete | /api/foundation/template/parse/route.ts |
| 6 | Expert mode AI generation | ✅ Complete | /api/foundation/expert/generate/route.ts |
| 7 | Expert mode Review & Refine UI | ✅ Complete | Expert source banner + AI Refine buttons |
| 8 | Refinement chat panel | ✅ Complete | RefinementChatPanel.tsx + /api/foundation/refine-component |
| 9 | Mode switch warning & hybrid | ✅ Complete | ModeSwitchWarning.tsx component |
| 10 | Version system integration | ✅ Complete | Auto-save + manual versioning (pre-existing) |

### 21.16 Implemented Files

**New Components Created:**

| File | Purpose | Status |
|------|---------|--------|
| `components/foundation/ModeChoiceScreen.tsx` | Expert vs Copilot choice screen | ✅ |
| `components/foundation/ExpertModeUpload.tsx` | Template upload with drag-drop | ✅ |
| `components/foundation/RefinementChatPanel.tsx` | Per-component AI refinement chat | ✅ |
| `components/foundation/FoundationCelebration.tsx` | Completion celebration modal | ✅ |
| `components/foundation/ModeSwitchWarning.tsx` | Warning modal for mode switching | ✅ |
| `components/foundation/TabbedRightPanel.tsx` | Tabbed panel (unused - kept for reference) | ⏸️ |
| `components/foundation/EmbeddedGuidedSession.tsx` | Non-modal guided session (unused) | ⏸️ |
| `components/comments/EmbeddedChatPanel.tsx` | Embedded discussion panel | ✅ |

**New API Endpoints:**

| Endpoint | Method | Purpose | Status |
|----------|--------|---------|--------|
| `/api/foundation/template` | GET | Download Excel template (5 rows × 22 cols) | ✅ |
| `/api/foundation/template/parse` | POST | Parse uploaded Excel template | ✅ |
| `/api/foundation/expert/generate` | POST | Generate Foundation from interview data (streaming) | ✅ |
| `/api/foundation/refine-component` | POST | Per-component AI refinement | ✅ |

**Modified Files:**

| File | Changes |
|------|---------|
| `components/phases/foundation/FoundationPage.tsx` | Integrated all new features: mode choice, expert flow, refinement panel, hybrid support |
| `lib/ai/prompts/foundation.ts` | Added `buildExpertModeSynthesisPrompt()` for multi-answer synthesis |

### 21.17 Key Implementation Decisions

**Excel Template Structure:**
- **Format:** 5 rows (components) × 22 columns (# + Component + 20 interview titles)
- **Headers:** CEO, CFO, COO, CHRO, CTO, CMO, VP Sales, VP Operations, Directors, Managers, Team Leads, Employees, Customers, Partners, Other
- **Rationale:** Interview-based rather than question-based for better data organization

**Chat Panel Integration:**
- **Decision:** Right column shows EmbeddedChatPanel for team discussions
- **Copilot Sessions:** GuidedSessionPanel opens as a modal for focused interaction
- **Rationale:** Modal provides better UX for guided sessions (more space, full focus)
- **Team Discussion:** Always visible in right column for ongoing collaboration

**Per-Component Refinement:**
- **Endpoint:** `/api/foundation/refine-component` (separate from full refine)
- **Behavior:** Returns refined content WITHOUT saving to database
- **User flow:** User can Apply, Try Again, or Keep Original

**Mode Switching:**
- **Warning shown:** When user has existing content and tries to switch modes
- **Content preserved:** Switching modes does NOT delete existing content
- **Hybrid allowed:** Users can mix Expert + Copilot per component

**Expert Mode Source Tracking:**
- **State:** `expertModeSource` tracks totalAnswers, totalInterviewees, generatedAt
- **UI:** Banner shown in review mode when content came from Expert Mode
- **Dismissible:** User can close the banner

### 21.18 User Flow Summary

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  FOUNDATION USER FLOW                                                        │
│                                                                              │
│  1. User enters Foundation phase                                            │
│     ↓                                                                        │
│  2. If no content → Show Mode Choice Screen                                 │
│     │                                                                        │
│     ├─→ Expert Mode                                                          │
│     │   ↓                                                                    │
│     │   3a. Download template                                                │
│     │   ↓                                                                    │
│     │   4a. Fill with interview data                                        │
│     │   ↓                                                                    │
│     │   5a. Upload template                                                  │
│     │   ↓                                                                    │
│     │   6a. Review parsed data → Generate Foundation                        │
│     │   ↓                                                                    │
│     │   7a. Review generated content (with Expert Mode banner)              │
│     │                                                                        │
│     └─→ Copilot Mode                                                         │
│         ↓                                                                    │
│         3b. Answer guided questions for each component                      │
│         ↓                                                                    │
│         4b. AI generates content per component                              │
│         ↓                                                                    │
│         5b. Save & Continue to next / Save & Exit                           │
│         ↓                                                                    │
│         6b. Celebration modal when all 5 complete                           │
│                                                                              │
│  8. Review Mode (both paths lead here)                                      │
│     ↓                                                                        │
│  9. Edit content directly OR use AI Refine button                          │
│     ↓                                                                        │
│  10. Refinement Chat Panel for per-component improvements                   │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 21.19 UI Improvements (February 2026)

**Two key UI fixes implemented:**

#### Fix 1: Duplicate Download Panel Removal
- **Issue:** Two download template panels appeared in Expert Mode
- **Solution:** Removed duplicate panel from FoundationPage.tsx, kept the detailed one in ExpertModeUpload.tsx

#### Fix 2: Expert Mode Navigation Link
- **Issue:** No way to switch from Review/Copilot mode back to Expert Mode
- **Solution:** Added "Switch to Expert Mode" link at bottom of review mode with mode switch warning

#### Decision: Modal vs Embedded Copilot Session

**Evaluated:** Tabbed right panel with embedded Copilot session
**Decision:** Keep GuidedSessionPanel as a modal

**Rationale:**
- Embedded panel was too cramped for the chat interface
- Modal provides dedicated focus for the guided conversation
- More screen real estate for questions, examples, and answers
- Better separation of concerns: modal for focused work, panel for ongoing discussion

**Final Architecture:**
```
┌────────────────────────────────────────────────────────────────────┐
│  Left Column: Foundation Components                                │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │  WHO WE ARE                            [Guide Me] [Refine]   │  │
│  │  [Content textarea...]                                       │  │
│  └──────────────────────────────────────────────────────────────┘  │
│  ... (other components)                                           │
│                                                                    │
│  Right Column: Team Discussion (EmbeddedChatPanel)                │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │  💬 Foundation Discussion                                    │  │
│  │  [Comments and discussion thread...]                         │  │
│  └──────────────────────────────────────────────────────────────┘  │
│                                                                    │
│  [Switch to Expert Mode link at bottom]                           │
└────────────────────────────────────────────────────────────────────┘

Clicking "Guide Me" opens GuidedSessionPanel as a modal overlay
```

**Components:**
- `GuidedSessionPanel`: Modal for Copilot guided sessions (existing)
- `EmbeddedChatPanel`: Right column for team discussions
- Unused components retained: `TabbedRightPanel.tsx`, `EmbeddedGuidedSession.tsx`

---

## 22. Situational Analysis Implementation Plan (Phase 2)

> **Note:** This section documents the complete implementation plan for rolling out Copilot Flow across all Situational Analysis components. Aligned in session on February 2026.

### 22.1 Overview & Scope

**Objective:** Implement Copilot (guided questions) support for Situational Analysis while keeping Expert (document upload) mode functional.

**Components in Scope:**

| Component | Current State | Target State | Priority |
|-----------|--------------|--------------|----------|
| **General SWOT** | Upload files → AI generates | Upload OR Guided sessions (4 mini-sessions) | 🔴 High |
| **Department SWOT** | Generate from General SWOT | AI pre-fill + verification conversation | 🟡 Medium |
| **Micro Analysis** | ✅ 5 guided questions | Add Foundation context to questions | 🟢 Low |
| **Macro Analysis** | ✅ 6 guided questions | Add Foundation context to questions | 🟢 Low |

**Key Design Decisions (Aligned):**

1. **No choice screen** - Use tabs with both options (Upload + Guide Me) per tab
2. **Expert Mode** - Keep current document upload, add AI validation warnings
3. **Copilot Mode** - 4 mini-sessions (S/W/O/T), 4 questions each
4. **Hybrid allowed** - Users can upload documents AND do guided sessions
5. **Foundation context** - AI references Foundation answers in questions
6. **Optional components** - Only General SWOT required; Department, Micro, Macro optional

---

### 22.2 Implementation Phases

#### Phase 1: General SWOT Guided Sessions (HIGH PRIORITY)

**Scope:** Implement 4 mini-sessions for Strengths, Weaknesses, Opportunities, Threats discovery.

**New Components:**

| File | Purpose |
|------|---------|
| `components/analysis/SwotGuidedSession.tsx` | Modal panel for SWOT guided questions |
| `components/analysis/SwotSessionButton.tsx` | Button to start/continue/refine session per category |
| `components/analysis/SwotSessionSummary.tsx` | Summary view showing all Q&A before generation |

**New API Endpoints:**

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/analysis/guided-session` | POST | Create/update guided session |
| `/api/analysis/guided-session/[projectId]/[category]` | GET | Get session for S/W/O/T category |
| `/api/analysis/guided-session/[id]/complete` | POST | Mark session complete |

**Database Changes:**

```prisma
model SwotGuidedSession {
  id              String    @id @default(cuid())
  projectId       String
  category        String    // 'strengths' | 'weaknesses' | 'opportunities' | 'threats'

  // Question & Answer data
  questions       Json      // [{id, question, answer, answeredAt, followUps}]

  // Status tracking
  status          String    @default("not_started") // 'not_started' | 'in_progress' | 'completed'
  currentQuestion Int       @default(0)

  // Foundation context snapshot (for AI personalization)
  foundationContext Json?

  // Timestamps
  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt
  completedAt     DateTime?

  // Relations
  project         Project   @relation(fields: [projectId], references: [id], onDelete: Cascade)

  @@unique([projectId, category])
  @@index([projectId])
}
```

**Guided Questions (Approved):**

**Strengths Discovery (4 Questions):**
1. "What do customers consistently praise about your organization? What keeps them coming back?"
2. "What unique resources, skills, or capabilities do you have that competitors lack?"
3. "What do you do better than anyone else in your market? What's your 'unfair advantage'?"
4. "What advantages come from your history, relationships, location, or reputation?"

**Weaknesses Discovery (4 Questions):**
1. "What do customers complain about or wish you did better?"
2. "What resources or capabilities are you lacking compared to competitors?"
3. "What internal processes cause the most friction, delays, or frustration?"
4. "Where do you typically lose deals or customers, and why?"

**Opportunities Discovery (4 Questions):**
1. "What market trends or changes could benefit your organization in the next 2-3 years?"
2. "What unmet customer needs have you noticed that you could potentially address?"
3. "What weaknesses do your competitors have that you could exploit?"
4. "What new technologies, partnerships, or regulatory changes could create opportunities?"

**Threats Discovery (4 Questions):**
1. "What are competitors doing that concerns you most?"
2. "What market or industry changes could negatively impact your business?"
3. "Which of your weaknesses could become critical if left unaddressed?"
4. "What economic, regulatory, or technological shifts could disrupt your business model?"

**Foundation Context Integration:**

When user starts a guided session, fetch Foundation content and personalize questions:

```typescript
// Example personalized question
const foundationContext = await fetchFoundationContent(projectId)

// Generic question:
"What do customers consistently praise about your organization?"

// Personalized (if Foundation exists):
"You mentioned you're a ${foundationContext.companyType} serving ${foundationContext.targetSegment}.
What do these customers consistently praise about your organization?"
```

**UI Flow:**

```
┌─────────────────────────────────────────────────────────────┐
│  [General SWOT]  [Department]  [Micro]  [Macro]             │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  General SWOT Analysis                                       │
│                                                              │
│  📥 YOUR INPUTS                                              │
│  ┌─────────────────────────────────────────────────────────┐│
│  │ 💬 Guided Sessions                                      ││
│  │ ├── Strengths     ○ Not started    [Start →]           ││
│  │ ├── Weaknesses    ○ Not started    [Start →]           ││
│  │ ├── Opportunities ○ Not started    [Start →]           ││
│  │ └── Threats       ○ Not started    [Start →]           ││
│  │                                                         ││
│  │ 📄 Uploaded Documents                                   ││
│  │ └── (No documents yet)              [Upload Files]      ││
│  └─────────────────────────────────────────────────────────┘│
│                                                              │
│  [Generate SWOT →] (disabled until inputs exist)            │
└─────────────────────────────────────────────────────────────┘

Session States:
○ Not started  → [Start →]
◐ In progress  → [Continue →] (green)
✓ Completed    → [View/Edit] (with checkmark)
```

---

#### Phase 2: Your Inputs Display + Document Validation

**Scope:** Show all input sources clearly, add AI validation for document uploads.

**Document Validation Rules:**

| Check | Rule | Warning Message |
|-------|------|-----------------|
| **Coverage** | Documents should mention at least 2 of 4 SWOT categories | "Your documents focus mainly on [X]. Consider adding information about [missing categories]." |
| **Internal vs External** | Need both internal (S/W) and external (O/T) content | "Your documents cover internal factors but lack market/external analysis." |
| **Specificity** | Documents should have concrete facts, not just opinions | "Documents seem high-level. More specific data (numbers, examples) will improve SWOT quality." |
| **Recency** | Warn if documents mention old dates (>2 years) | "Some documents reference [year]. Ensure information is still relevant." |

**Validation Behavior:**
- Soft warning only - user can "Generate Anyway"
- 1 document minimum is acceptable if it passes checks
- Show warnings in a dismissible alert above Generate button

**New API Endpoint:**

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/analysis/validate-documents` | POST | AI validates document coverage |

**Validation Response:**

```typescript
interface DocumentValidationResult {
  isValid: boolean
  warnings: {
    type: 'coverage' | 'internal_external' | 'specificity' | 'recency'
    message: string
    severity: 'low' | 'medium' | 'high'
  }[]
  detectedCategories: {
    strengths: boolean
    weaknesses: boolean
    opportunities: boolean
    threats: boolean
  }
  canGenerate: boolean // Always true (soft warnings only)
}
```

**Your Inputs Component:**

```
┌─────────────────────────────────────────────────────────────┐
│  📥 YOUR INPUTS                                              │
│  ─────────────────────────────────────────────────────────  │
│                                                              │
│  💬 GUIDED SESSIONS                     Total: 12 answers   │
│  ┌─────────────────────────────────────────────────────────┐│
│  │ ✓ Strengths (4 answers)              [View] [Edit]      ││
│  │ ✓ Weaknesses (4 answers)             [View] [Edit]      ││
│  │ ◐ Opportunities (2 answers)          [Continue]         ││
│  │ ○ Threats                            [Start]            ││
│  └─────────────────────────────────────────────────────────┘│
│                                                              │
│  📄 UPLOADED DOCUMENTS                  Total: 3 files      │
│  ┌─────────────────────────────────────────────────────────┐│
│  │ • Market Research Q4.pdf (2.3 MB)    [View] [Delete]    ││
│  │ • Competitor Analysis.xlsx (890 KB)  [View] [Delete]    ││
│  │ • Customer Survey.pdf (1.1 MB)       [View] [Delete]    ││
│  │                                                         ││
│  │ [+ Upload More Files]                                   ││
│  └─────────────────────────────────────────────────────────┘│
│                                                              │
│  ⚠️ Your documents focus mainly on external factors.        │
│     Consider adding internal analysis for better SWOT.      │
│                                                    [Dismiss] │
│                                                              │
│  [Generate SWOT from all inputs →]                          │
└─────────────────────────────────────────────────────────────┘
```

---

#### Phase 3: Gap Detection + Hybrid Generation

**Scope:** AI identifies missing categories, combined generation from all inputs.

**Gap Detection Logic:**

After user completes some guided sessions OR uploads documents:
- AI analyzes what S/W/O/T categories are covered
- Shows visual indicator of coverage
- Suggests which guided sessions to complete

**Coverage Indicator:**

```
┌─────────────────────────────────────────────────────────────┐
│  SWOT COVERAGE                                               │
│                                                              │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐       │
│  │ Strengths│ │Weaknesses│ │Opportun. │ │ Threats  │       │
│  │    ✓     │ │    ✓     │ │    ◐     │ │    ○     │       │
│  │  Ready   │ │  Ready   │ │ Partial  │ │ Missing  │       │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘       │
│                                                              │
│  💡 Tip: Complete Threats discovery for comprehensive SWOT  │
│     [Start Threats Session →]                               │
└─────────────────────────────────────────────────────────────┘
```

**Hybrid Generation (Combined Context):**

When generating SWOT with both documents AND guided answers:

```typescript
// Build combined prompt
const prompt = `
You are generating a SWOT analysis using multiple input sources.

## FROM UPLOADED DOCUMENTS:
${extractedDocumentText}

## FROM USER'S GUIDED SESSIONS:

### Strengths Discovery:
Q: What do customers praise?
A: ${strengthsAnswers[0]}
...

### Weaknesses Discovery:
Q: What do customers complain about?
A: ${weaknessesAnswers[0]}
...

## INSTRUCTIONS:
- Synthesize insights from BOTH sources
- Prioritize user's direct answers (more recent, specific knowledge)
- Use documents to supplement and validate
- Generate 5-7 items per SWOT category
- Each item needs: title, description, evidence (cite source)
`
```

**Generation Rules:**
- Minimum to generate: At least 1 guided session completed OR 1 validated document
- Warning shown if only partial coverage
- User can always "Generate Anyway"

---

#### Phase 4: Department SWOT AI Pre-fill

**Scope:** AI reads General SWOT and pre-fills relevant items per department.

**Prerequisites:**
- General SWOT must be completed
- Departments must be configured in Project Settings

**Flow:**

```
┌─────────────────────────────────────────────────────────────┐
│  [General SWOT ✓]  [Department SWOT]  [Micro]  [Macro]      │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  Department SWOT Analysis                                    │
│                                                              │
│  Select a department:                                        │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐            │
│  │ Marketing   │ │ Operations  │ │ Finance     │            │
│  │ ○ Not done  │ │ ○ Not done  │ │ ○ Not done  │            │
│  └─────────────┘ └─────────────┘ └─────────────┘            │
│                                                              │
│  [Skip Department SWOT →] (optional component)              │
└─────────────────────────────────────────────────────────────┘
```

**When department selected:**

```
┌─────────────────────────────────────────────────────────────┐
│  Department SWOT > Marketing                    [← Back]    │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  🤖 Based on your General SWOT, I found these relevant to   │
│     Marketing:                                               │
│                                                              │
│  STRENGTHS:                                                  │
│  ┌─────────────────────────────────────────────────────────┐│
│  │ ☑️ Strong brand recognition                             ││
│  │    (from General SWOT: "Well-known brand in region...")  ││
│  │                                                         ││
│  │ ☑️ Digital marketing capabilities                        ││
│  │    (from General SWOT: "Advanced digital presence...")   ││
│  └─────────────────────────────────────────────────────────┘│
│                                                              │
│  WEAKNESSES:                                                 │
│  ┌─────────────────────────────────────────────────────────┐│
│  │ ☑️ Limited marketing budget                              ││
│  │    (from General SWOT: "Resource constraints...")        ││
│  └─────────────────────────────────────────────────────────┘│
│                                                              │
│  Does this look right for your Marketing team?              │
│                                                              │
│  [✓ Looks Good]  [Adjust These]  [+ Add More]               │
└─────────────────────────────────────────────────────────────┘
```

**"Add More" triggers guided questions:**

| # | Question | What It Probes |
|---|----------|----------------|
| 1 | What does your [Department] team do particularly well? | Department strengths |
| 2 | What unique skills or capabilities does your [Department] team have? | Unique capabilities |
| 3 | What challenges does your [Department] team face? | Department weaknesses |
| 4 | What resources or support does your [Department] team need but doesn't have? | Resource gaps |

**New API Endpoints:**

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/analysis/department-swot/prefill` | POST | AI pre-fills from General SWOT |
| `/api/analysis/department-swot/guided-session` | POST | Department-specific guided session |

---

#### Phase 5: Micro/Macro Foundation Context Enhancement

**Scope:** Enhance existing Porter's 5 Forces and DESTEP questions with Foundation context.

**Changes:**
- No structural changes to existing conversational flow
- Fetch Foundation content when starting Micro/Macro
- Pass to AI for question personalization

**Example Enhancement:**

```
// Current (generic):
"Tell me about competitive rivalry in your industry"

// Enhanced (with Foundation context):
"You mentioned you're a healthcare tech company serving hospitals.
Tell me about competitive rivalry - who are your main competitors
for hospital IT budgets?"
```

**Files to Modify:**

| File | Changes |
|------|---------|
| `components/analysis/MicroAnalysisTab.tsx` | Fetch and pass Foundation context |
| `components/analysis/MacroAnalysisTab.tsx` | Fetch and pass Foundation context |
| `lib/ai/prompts/analysis/micro.ts` | Add Foundation context to prompts |
| `lib/ai/prompts/analysis/macro.ts` | Add Foundation context to prompts |

---

#### Phase 6: SWOT Update from Micro/Macro (DEFERRED)

**Scope:** After completing Porter's or DESTEP, suggest SWOT updates.

**Status:** Deferred to future implementation.

**Design (for future reference):**

```
┌─────────────────────────────────────────────────────────────┐
│  ✓ Micro Analysis Complete                                  │
│                                                              │
│  Your competitive analysis revealed insights that could     │
│  enhance your SWOT:                                         │
│                                                              │
│  Suggested additions:                                        │
│  • High supplier concentration → potential Threat            │
│  • Competitor weakness in service → potential Opportunity    │
│  • Low buyer switching costs → potential Threat              │
│                                                              │
│  [Review & Add to SWOT]  [Skip for now]                     │
└─────────────────────────────────────────────────────────────┘
```

---

### 22.3 Phase 2 Completion Flow

**Required for Phase 3:**
- General SWOT must be completed (generated and saved)

**Optional (can skip):**
- Department SWOT
- Micro Analysis (Porter's 5 Forces)
- Macro Analysis (DESTEP)

**Completion Celebration:**

When General SWOT is complete, show celebration:

```
┌─────────────────────────────────────────────────────────────┐
│                                                              │
│                          🎉                                  │
│                                                              │
│            SWOT Analysis Complete!                           │
│                                                              │
│  You've completed your Situational Analysis:                │
│                                                              │
│  ✅ General SWOT (12 items generated)                        │
│  ○  Department SWOT (optional)                               │
│  ○  Micro Analysis (optional)                                │
│  ○  Macro Analysis (optional)                                │
│                                                              │
│  You can continue to Strategy Selection or enhance your     │
│  analysis with optional components.                         │
│                                                              │
│  [Enhance Analysis]  [Continue to Strategy Selection →]     │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

**Optional Component Skip UI:**

Each optional tab shows:
```
┌─────────────────────────────────────────────────────────────┐
│  [Department SWOT]                                          │
│                                                              │
│  💡 This analysis is optional but recommended               │
│                                                              │
│  Department SWOT helps you understand strengths and         │
│  weaknesses at the team level.                              │
│                                                              │
│  [Start Department Analysis]  [Skip for now →]              │
└─────────────────────────────────────────────────────────────┘
```

---

### 22.4 Files Summary

**New Files to Create:**

| File | Purpose |
|------|---------|
| `components/analysis/SwotGuidedSession.tsx` | Modal for SWOT guided questions |
| `components/analysis/SwotSessionButton.tsx` | Start/Continue/Edit session button |
| `components/analysis/SwotSessionSummary.tsx` | Summary view before generation |
| `components/analysis/YourInputsPanel.tsx` | Display all input sources |
| `components/analysis/DocumentValidationAlert.tsx` | Warning display for documents |
| `components/analysis/SwotCoverageIndicator.tsx` | Visual coverage indicator |
| `components/analysis/AnalysisCelebration.tsx` | Completion celebration modal |
| `components/analysis/DepartmentPrefillView.tsx` | AI pre-fill display for dept SWOT |
| `lib/ai/prompts/analysis/swot-guided.ts` | Prompts for guided SWOT generation |
| `lib/ai/prompts/analysis/document-validation.ts` | Prompts for document validation |
| `lib/ai/prompts/analysis/department-prefill.ts` | Prompts for department pre-fill |
| `app/api/analysis/guided-session/route.ts` | CRUD for guided sessions |
| `app/api/analysis/guided-session/[projectId]/[category]/route.ts` | Get session by category |
| `app/api/analysis/validate-documents/route.ts` | Document validation endpoint |
| `app/api/analysis/department-swot/prefill/route.ts` | Department pre-fill endpoint |

**Files to Modify:**

| File | Changes |
|------|---------|
| `components/phases/analysis/AnalysisPage.tsx` | Integrate new components, add input display |
| `components/analysis/MicroAnalysisTab.tsx` | Add Foundation context |
| `components/analysis/MacroAnalysisTab.tsx` | Add Foundation context |
| `app/api/swot/generate/route.ts` | Support hybrid generation (docs + guided) |
| `app/api/swot/generate-stream/route.ts` | Support hybrid generation (streaming) |
| `prisma/schema.prisma` | Add SwotGuidedSession model |

---

### 22.5 Implementation Order

| Order | Phase | Effort | Dependencies |
|-------|-------|--------|--------------|
| 1 | Database: Add SwotGuidedSession model | Small | None |
| 2 | API: Guided session CRUD endpoints | Medium | Database |
| 3 | Component: SwotGuidedSession modal | Large | API |
| 4 | Component: YourInputsPanel | Medium | API |
| 5 | Integration: AnalysisPage with new components | Medium | Components |
| 6 | API: Document validation endpoint | Medium | None |
| 7 | Component: DocumentValidationAlert | Small | API |
| 8 | API: Hybrid generation (docs + guided) | Medium | Guided sessions |
| 9 | Component: SwotCoverageIndicator | Small | Integration |
| 10 | Component: AnalysisCelebration | Small | Integration |
| 11 | API: Department pre-fill endpoint | Medium | General SWOT |
| 12 | Component: DepartmentPrefillView | Medium | API |
| 13 | Enhancement: Micro/Macro Foundation context | Small | Foundation |
| 14 | (Deferred) SWOT update from Micro/Macro | Medium | All above |

---

### 22.6 Testing Checklist

**General SWOT Copilot:**
- [ ] Can start guided session for each S/W/O/T category
- [ ] Questions show Foundation context when available
- [ ] Can pause and resume session (progress saved)
- [ ] Can complete session and see summary
- [ ] Can edit answers before generation
- [ ] Short answer warning appears (<15 chars)
- [ ] Generation works with only guided sessions
- [ ] Generation works with only documents
- [ ] Generation works with both (hybrid)

**Document Validation:**
- [ ] Validation runs on document upload
- [ ] Warnings display correctly
- [ ] Can dismiss warnings
- [ ] Can "Generate Anyway" with warnings

**Your Inputs Display:**
- [ ] Shows all guided sessions with status
- [ ] Shows all uploaded documents
- [ ] Can view/edit completed sessions
- [ ] Can delete documents

**Department SWOT:**
- [ ] Shows "configure departments" message if none set
- [ ] AI pre-fills from General SWOT correctly
- [ ] Can accept, adjust, or add more
- [ ] Guided questions work for adding more
- [ ] Can skip entire component

**Phase Completion:**
- [ ] Celebration shows when General SWOT complete
- [ ] Can proceed to Strategy Selection
- [ ] Optional components show skip option
- [ ] Progress indicator accurate

---

*Section Added: February 2026*
*Status: ALIGNED - Ready for Implementation*

---

*Document Version: 2.1*
*Created: February 2026*
*Updated: February 2026 - Added Section 22: Situational Analysis Implementation Plan*
*Authors: Strategy Formulation Team*
