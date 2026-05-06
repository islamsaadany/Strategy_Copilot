# Platform-Wide Tooltip Onboarding System

> **Document Purpose:** This document captures the design for implementing a tooltip-based onboarding system across the Strategy Formulation platform.

> **Last Updated:** February 2026

> **Related:** See `COPILOT_FLOW.md` Section 13 for initial concept overview.

---

## Table of Contents

1. [Overview](#1-overview)
2. [Core Principles](#2-core-principles)
3. [Pages & Tours](#3-pages--tours)
4. [UX Patterns](#4-ux-patterns)
5. [Technical Architecture](#5-technical-architecture)
6. [Tour Content](#6-tour-content)
7. [Implementation Roadmap](#7-implementation-roadmap)

---

## 1. Overview

### 1.1 The Problem

New users landing on the platform don't know:
- What the different sections do
- How to navigate between phases
- What features are available on each page
- How to use the Upload vs Guide Me options (Copilot)

### 1.2 The Solution

A **tooltip tour system** that:
- Automatically triggers on first visit to each major page
- Guides users through key features with sequential tooltips
- Can be skipped, dismissed, or replayed
- Tracks completion per user

### 1.3 Key Behaviors

1. **First visit only:** Tour auto-starts on first page visit
2. **Skip All option:** User can skip entire tour (not just current tooltip)
3. **Experienced users exempt:** Users who've completed a full project don't see tooltips on new projects
4. **Re-accessible:** "?" icon or "Take Tour" button to replay anytime
5. **Non-blocking:** User can interact with page during tour

---

## 2. Core Principles

### 2.1 Keep It Short

- **Maximum 3-4 tooltips per page**
- Focus on essential features only
- Users can explore details themselves or use Knowledge Hub

### 2.2 Be Helpful, Not Annoying

- Auto-start but easy to skip
- Don't block critical actions
- Remember preferences

### 2.3 Progressive Disclosure

- Show relevant tooltips based on where user is in their journey
- Don't overwhelm with advanced features early

### 2.4 Contextual Timing

- Tours trigger when page loads (after content renders)
- If page has loading state, wait for content

---

## 3. Pages & Tours

### 3.1 Tour Map

| Page | Tour ID | Tooltips | Priority |
|------|---------|----------|----------|
| Workspace Home | `workspace-home` | 3 | P1 |
| Project Dashboard | `project-dashboard` | 4 | P1 |
| Foundation Page | `foundation` | 4 | P1 |
| Analysis Page | `analysis` | 4 | P1 |
| Strategy Page | `strategy` | 3 | P2 |
| Plans Page | `plans` | 3 | P2 |
| Knowledge Hub | `knowledge-hub` | 3 | P3 |
| Project Settings | `project-settings` | 3 | P3 |

### 3.2 Exemption Rules

**Users who skip tours:**
- Tour marked as "skipped" for that page
- Won't auto-trigger again
- Can manually replay via "?" icon

**Users who completed a project:**
- Check if user has any project with all 4 phases complete
- If yes, don't auto-trigger tours on new projects
- Tours still accessible via "?" icon

---

## 4. UX Patterns

### 4.1 Tooltip Anatomy

```
┌─────────────────────────────────────────────────────────────┐
│                                                              │
│  ┌─────────────────────────────────────────────────────┐    │
│  │ [Highlighted Element]                                │    │
│  └─────────────────────────────────────────────────────┘    │
│           │                                                  │
│           ▼                                                  │
│  ┌─────────────────────────────────────────────────────┐    │
│  │ 💡 Step 1 of 4                                      │    │
│  │                                                      │    │
│  │ **Welcome to Foundation**                           │    │
│  │                                                      │    │
│  │ This is where you define your organization's        │    │
│  │ identity - who you are, why you exist, and what     │    │
│  │ winning looks like.                                 │    │
│  │                                                      │    │
│  │ [Skip Tour]                         [Next →]        │    │
│  └─────────────────────────────────────────────────────┘    │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

### 4.2 Tooltip Components

- **Step indicator:** "Step X of Y"
- **Title:** Bold, short (3-5 words)
- **Description:** 1-2 sentences explaining the feature
- **Skip button:** "Skip Tour" - dismisses entire tour
- **Next button:** "Next →" - advances to next tooltip
- **On last step:** "Next →" becomes "Done ✓"

### 4.3 Element Highlighting

- Highlighted element gets subtle border/glow
- Background slightly dimmed (not fully modal)
- User can still click elsewhere (non-blocking)

### 4.4 Tooltip Positioning

```typescript
type TooltipPosition = 'top' | 'bottom' | 'left' | 'right' | 'auto'
```

- **Auto:** System determines best position based on viewport
- **Manual:** Can override for specific tooltips
- **Responsive:** Adjusts on mobile/small screens

### 4.5 Mobile Behavior

- Tooltips appear at bottom of screen (slide-up card)
- Full width on mobile
- Larger touch targets for buttons
- Same content, different positioning

---

## 5. Technical Architecture

### 5.1 Data Models

```prisma
model UserTourProgress {
  id              String    @id @default(cuid())
  userId          String

  // Tour tracking
  completedTours  String[]  // ['workspace-home', 'project-dashboard', ...]
  skippedTours    String[]  // Tours user explicitly skipped

  // Exemption tracking
  hasCompletedProject Boolean @default(false)

  // Timestamps
  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt

  user            User      @relation(fields: [userId], references: [id])

  @@unique([userId])
}
```

### 5.2 Tour Configuration

```typescript
// /lib/tours/config.ts

interface TooltipConfig {
  id: string
  targetSelector: string      // CSS selector for element to highlight
  title: string
  description: string
  position: 'top' | 'bottom' | 'left' | 'right' | 'auto'
}

interface TourConfig {
  tourId: string
  pagePattern: string         // URL pattern to match (e.g., '/projects/*/foundation')
  tooltips: TooltipConfig[]
}

export const TOURS: TourConfig[] = [
  {
    tourId: 'foundation',
    pagePattern: '/projects/*/foundation',
    tooltips: [
      {
        id: 'foundation-intro',
        targetSelector: '[data-tour="foundation-header"]',
        title: 'Welcome to Foundation',
        description: 'Define your organization\'s identity - who you are, why you exist, and what winning looks like.',
        position: 'bottom'
      },
      {
        id: 'foundation-components',
        targetSelector: '[data-tour="foundation-tabs"]',
        title: 'Five Components',
        description: 'Work through each component: Who We Are, Purpose, Winning Aspiration, North Star, and Core Values.',
        position: 'bottom'
      },
      // ... more tooltips
    ]
  },
  // ... more tours
]
```

### 5.3 React Component

```typescript
// /components/tours/TourProvider.tsx

interface TourProviderProps {
  children: React.ReactNode
}

export function TourProvider({ children }: TourProviderProps) {
  const [activeTour, setActiveTour] = useState<TourConfig | null>(null)
  const [currentStep, setCurrentStep] = useState(0)
  const { user } = useAuth()
  const pathname = usePathname()

  useEffect(() => {
    // Check if tour should trigger for this page
    const tour = findTourForPath(pathname)
    if (tour && shouldShowTour(user, tour.tourId)) {
      setActiveTour(tour)
      setCurrentStep(0)
    }
  }, [pathname, user])

  // ... tour logic

  return (
    <TourContext.Provider value={{ activeTour, currentStep, next, skip, replay }}>
      {children}
      {activeTour && <TourOverlay />}
    </TourContext.Provider>
  )
}
```

### 5.4 API Endpoints

```
POST /api/tours/complete
Body: { tourId: string }
Response: { success: true }

POST /api/tours/skip
Body: { tourId: string }
Response: { success: true }

GET /api/tours/progress
Response: { completedTours: string[], skippedTours: string[], hasCompletedProject: boolean }
```

### 5.5 Data Attributes for Targeting

Add `data-tour` attributes to elements that need highlighting:

```tsx
// In Foundation page
<div data-tour="foundation-header">
  <h1>Strategic Foundation</h1>
</div>

<div data-tour="foundation-tabs">
  <Tabs>...</Tabs>
</div>

<div data-tour="foundation-upload-guide">
  <Button>Upload Documents</Button>
  <Button>Guide Me</Button>
</div>
```

---

## 6. Tour Content

### 6.1 Workspace Home Tour (3 tooltips)

| Step | Target | Title | Description |
|------|--------|-------|-------------|
| 1 | Projects list | Your Projects | All your strategy projects appear here. Click any project to continue working on it. |
| 2 | Create button | Create New Project | Start a new strategy project for your organization or client. |
| 3 | Workspace settings | Workspace Settings | Manage your workspace, invite team members, and configure settings. |

### 6.2 Project Dashboard Tour (4 tooltips)

| Step | Target | Title | Description |
|------|--------|-------|-------------|
| 1 | Phase cards | Four Strategic Phases | Your strategy journey has 4 phases: Foundation, Analysis, Strategy, and Plans. Complete them in order. |
| 2 | Progress indicator | Track Your Progress | See how far along you are in each phase. Green means complete, yellow means in progress. |
| 3 | Settings icon | Project Settings | Configure your project details, departments, and team members here. |
| 4 | Activity log | Activity Log | See all changes made to this project and who made them. |

### 6.3 Foundation Tour (4 tooltips)

| Step | Target | Title | Description |
|------|--------|-------|-------------|
| 1 | Page header | Welcome to Foundation | Define your organization's identity - who you are, why you exist, and what winning looks like. |
| 2 | Component tabs | Five Components | Work through each: Who We Are, Purpose, Winning Aspiration, North Star, and Core Values. |
| 3 | Upload/Guide tabs | Two Ways to Build | Upload documents you have, or let us guide you with questions. You can use both! |
| 4 | Version history | Version History | Every AI generation creates a new version. You can always go back to previous versions. |

### 6.4 Analysis Tour (4 tooltips)

| Step | Target | Title | Description |
|------|--------|-------|-------------|
| 1 | Page header | Situational Analysis | Analyze your organization's strengths, weaknesses, opportunities, and threats. |
| 2 | SWOT tabs | Four Analysis Types | General SWOT for the whole organization, plus Department SWOT, Porter's 5 Forces, and DESTEP. |
| 3 | File upload | Upload Documents | Upload research, reports, and data files. We'll extract insights to build your SWOT. |
| 4 | Input sources | Your Inputs | See all your inputs here - uploaded files and guided session answers. |

### 6.5 Strategy Tour (3 tooltips)

| Step | Target | Title | Description |
|------|--------|-------|-------------|
| 1 | Page header | Strategy Selection | Choose your strategic direction based on your analysis. |
| 2 | Strategy tabs | Four Strategy Types | Corporate Strategy, Competitive Strategy, Directional Strategy, and Core Capabilities. |
| 3 | IE Matrix | IE Matrix | Your position on this matrix guides your overall strategic posture. |

### 6.6 Plans Tour (3 tooltips)

| Step | Target | Title | Description |
|------|--------|-------|-------------|
| 1 | Page header | Plans & Objectives | Turn your strategy into actionable plans and measurable objectives. |
| 2 | Plans tabs | Three Components | Tactical Plans, Corporate Objectives, and Functional Objectives. |
| 3 | Export button | Export Your Work | Download your complete strategy as Excel or PowerPoint. |

### 6.7 Knowledge Hub Tour (3 tooltips)

| Step | Target | Title | Description |
|------|--------|-------|-------------|
| 1 | Phase cards | Learning Resources | Detailed guides for each phase of strategy formulation. |
| 2 | Search | Search Knowledge | Find specific topics, frameworks, or guidance. |
| 3 | Downloads | Templates & Tools | Download worksheets and templates to help your planning. |

---

## 7. Implementation Roadmap

### 7.1 Phase 1: Infrastructure (with Copilot)

**Build alongside Copilot implementation:**
- TourProvider component
- Tooltip UI component
- UserTourProgress database model
- API endpoints (complete, skip, progress)
- Data attribute system

**Initial tours:**
- Foundation page tour
- Analysis page tour

### 7.2 Phase 2: Core Pages

- Workspace Home tour
- Project Dashboard tour

### 7.3 Phase 3: Remaining Pages

- Strategy page tour
- Plans page tour

### 7.4 Phase 4: Polish

- Knowledge Hub tour
- Project Settings tour
- Mobile optimization
- Analytics on tour completion/drop-off

---

## Appendix A: Tooltip Decision Summary

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Auto-start behavior | Yes, with Skip All | Guide new users, respect experienced users |
| Max tooltips per page | 3-4 | Keep tours short, avoid overwhelm |
| Experienced user exemption | After completing a project | They know the platform |
| Tracking | Completion rate + drop-off | Product improvement data |
| Mobile support | Bottom slide-up cards | Better UX on small screens |
| Re-accessibility | "?" icon on each page | Users can replay tours |

---

## Appendix B: CSS Considerations

```css
/* Tooltip overlay - subtle dimming */
.tour-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.3);
  z-index: 1000;
  pointer-events: none; /* Allow clicking through */
}

/* Highlighted element */
[data-tour-active] {
  position: relative;
  z-index: 1001;
  box-shadow: 0 0 0 4px rgba(99, 102, 241, 0.5); /* Indigo glow */
  pointer-events: auto;
}

/* Tooltip card */
.tour-tooltip {
  position: absolute;
  z-index: 1002;
  background: white;
  border-radius: 12px;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.15);
  padding: 20px;
  max-width: 320px;
  pointer-events: auto;
}
```

---

*Document Version: 1.0*
*Created: February 2026*
*Authors: Strategy Formulation Team*
