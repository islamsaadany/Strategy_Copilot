# Strategic Planning App - Project Details

> **⚠️ MAJOR ARCHITECTURE UPDATE (2026-01-18)**
> The application is being transformed from a client-side IndexedDB app to a full-stack Next.js application with PostgreSQL backend. See "New Architecture" section below.

## Project Overview

**Name:** Strategic Planning Web Application for Forefront Consulting
**Purpose:** A comprehensive strategic planning tool that guides consultants through building strategic elements with AI-powered refinement
**Client:** Forefront Consulting
**Development Approach:** Iterative, starting with MVP and expanding features progressively
**Architecture:** Full-stack Next.js 15 + PostgreSQL (Neon) + Vercel Blob Storage

---

## New Architecture (Phase 0 - January 2026)

### Technology Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Frontend** | Next.js 15 (App Router) + React 19 | Server and client components, routing |
| **Backend API** | Next.js API Routes | RESTful APIs for all operations |
| **Database** | PostgreSQL (Neon) | Persistent storage with connection pooling |
| **ORM** | Prisma 7 | Type-safe database client and migrations |
| **File Storage** | Vercel Blob | Document uploads (PDF, Excel, Word) |
| **AI** | Google Gemini 2.5 Flash | Content generation and refinement |
| **State Management** | React Query (TanStack) | Server state caching and synchronization |
| **Styling** | Tailwind CSS v4 | Utility-first CSS framework |
| **File Processing** | xlsx, pdf-parse | Extract text from uploaded documents |
| **Validation** | Zod | Runtime type validation |

### Database Schema Overview

**25+ Tables across 6 categories:**

1. **Authentication & Users**
   - `User` - User accounts with roles, status, and 2FA settings
   - `Account` - OAuth provider accounts (NextAuth.js)
   - `Session` - Active user sessions (NextAuth.js)
   - `VerificationToken` - Email verification tokens
   - `TwoFactorOTP` - OTP codes for 2FA verification
   - `TrustedDevice` - Trusted devices for 2FA bypass

2. **Project Management**
   - `Project` - Root entity for all strategic planning projects
   - `ProjectMember` - Project membership with roles (OWNER, SUPPORT)
   - `ProjectInvitation` - Project invitation tracking
   - `ProjectSettings` - Project-specific settings (company info, departments, etc.)
   - `Settings` - Global AI instructions and configuration
   - `Comment` - User feedback for iterative AI refinement
   - `ActivityLog` - Audit trail for project activities

3. **Phase 1: Strategic Foundation**
   - `FoundationIteration` - Stores each AI refinement version (0, 1, 2...)
   - `FoundationActive` - Tracks which version is active for each component
   - `FoundationDraftVersion` - User's draft version checkpoints

4. **Phase 2: Situational Analysis**
   - `UploadedFile` - File metadata and extracted text
   - `SwotIteration` - Legacy SWOT analysis versions
   - `GeneralSwotIteration` - Organization-wide SWOT (S, W, O, T)
   - `DepartmentSwotIteration` - Department-level SWOT (S, W per dept)
   - `MicroAnalysisIteration` - Porter's 5 Forces analysis
   - `MacroAnalysisIteration` - DESTEP analysis

5. **Phase 3: Strategy Selection**
   - `CorporateStrategyIteration` - IFE/EFE scores and IE Matrix analysis
   - `CompetitiveStrategyIteration` - Value disciplines assessment
   - `DirectionalStrategyIteration` - Strategic directions with scoring
   - `CoreCapabilitiesIteration` - Required capabilities with measures

6. **Phase 4: Objectives & Plans**
   - `TacticalPlansIteration` - Tactical initiatives per direction
   - `CorporateObjectivesIteration` - Corporate-level objectives (SMART/BSC/OKR)
   - `FunctionalObjectivesIteration` - Department-level objectives

7. **Platform Features**
   - `AIInstruction` - Versioned AI instructions (editable by super users)
   - `AIResponseCache` - Cached AI responses for performance
   - `FeedbackSubmission` - Bug reports, enhancements, and ideas
   - `FeatureTestingState` - Feature testing tracking
   - `FeatureHistory` - Feature state change audit trail
   - `DynamicFeature` - Auto-created features from resolved feedback

### Key Features of New Architecture

✅ **Multi-Version System**
- Every AI generation creates a new iteration (version 0, 1, 2...)
- Users can toggle between versions and apply specific refinements
- Full version history maintained for audit trail

✅ **File Upload & Processing**
- Drag-and-drop interface for documents
- Automatic text extraction from PDF, Excel, Word
- Stored in Vercel Blob with metadata in PostgreSQL
- AI processes extracted text for SWOT generation

✅ **Iterative AI Refinement**
- Phase 1: One button refines all 5 components together
- User can apply refinements per component
- Each refinement creates new version, preserving history

✅ **AI Response Caching**
- Database-backed caching reduces API calls by 50-80%
- SHA-256 hashed input keys for deduplication
- 24-hour cache expiration (configurable)
- "Fresh Regenerate" buttons to bypass cache when needed
- Cache invalidates automatically when input changes

✅ **AI-Driven Strategy Generation**
- Phase 2: AI generates SWOT from uploaded documents
- Phase 3: AI generates 4 strategy components from SWOT
- Phase 4: AI generates plans/objectives from strategies
- All outputs editable and re-refinable

✅ **Standardized Output Formatting**
- **North Star:** Enforced bullet format (`- Metric here`)
- **Core Values:** Enforced `Value X: Name` with behavior bullets
- Hard-coded in prompts for consistency across consultants
- Documented in code comments to prevent accidental changes

### API Structure

```
/api
  /auth
    - POST   /register             User registration
    - POST   /verify-email         Verify email with token
    - POST   /resend-verification  Resend verification email
    - POST   /forgot-password      Request password reset
    - POST   /reset-password       Reset password with token
    - POST   /change-password      Change password (authenticated)
    - POST   /check-2fa            Check if 2FA is required (validates credentials)
    - POST   /send-otp             Send OTP code to user's email
    - POST   /verify-otp           Verify OTP and optionally trust device

  /user
    - GET    /profile              Get current user profile
    - PATCH  /profile              Update user profile
    - POST   /upload-image         Upload profile image
    - GET    /two-factor           Get 2FA status
    - POST   /two-factor           Enable/disable 2FA
    - GET    /trusted-devices      List trusted devices
    - DELETE /trusted-devices      Remove a trusted device
    - POST   /dismiss-2fa-tip      Dismiss 2FA security tip

  /projects
    - GET    /             List all projects
    - POST   /             Create project
    - GET    /[id]         Get project details
    - PATCH  /[id]         Update project
    - DELETE /[id]         Delete project
    - POST   /[id]/invite  Invite user to project

  /foundation
    - POST   /save         Save iteration 0 (original draft)
    - POST   /refine       Generate new iteration (AI refinement)
    - POST   /refine-stream Streaming AI refinement
    - POST   /refine-component  Per-component AI refinement (no save)
    - GET    /[projectId]  Get all iterations + active selection
    - POST   /apply        Apply specific component from iteration
    /drafts
      - POST   /save-version   Save draft version checkpoint
      - POST   /auto-save      Auto-save current draft
      - GET    /[projectId]    Get all draft versions
      - POST   /load           Load specific draft version
    /template
      - GET    /               Download Excel interview template
      - POST   /parse          Parse uploaded Excel template
    /expert
      - POST   /generate       Generate Foundation from interview data (streaming)

  /files
    - POST   /upload       Upload file to Vercel Blob
    - GET    /project/[projectId]  List project files
    - DELETE /[id]         Delete file

  /swot
    - POST   /generate         Generate SWOT from files (AI)
    - POST   /generate-stream  Streaming SWOT generation
    - GET    /[projectId]      Get all SWOT iterations
    /department
      - POST /generate         Generate department SWOT
      - POST /generate-stream  Streaming department SWOT

  /analysis
    - GET    /[projectId]          Get all analysis data
    - POST   /explain              Explain a concept
    - POST   /explain-personalized Personalized explanation
    - POST   /answer-for-me        AI answer helper
    - POST   /research-prompt      Generate research prompt
    /micro
      - POST /generate             Generate Porter's 5 Forces (AI)
    /macro
      - POST /generate             Generate DESTEP analysis (AI)

  /strategies
    /corporate
      - POST /generate         Generate corporate strategy (AI)
      - POST /generate-stream  Streaming corporate strategy
      - POST /generate-guided  Generate guided-mode corporate assessment (IFE/EFE + IE Matrix)
      - POST /adjust           Persist user-adjusted IFE/EFE scores
      - POST /confirm          Confirm strategy scores
      - GET  /[projectId]      Get corporate strategy
    /competitive
      - POST /generate         Generate competitive strategy (AI)
      - POST /generate-guided  Generate guided-mode competitive focus (value disciplines)
      - POST /adjust           Persist user-adjusted discipline allocations
      - GET  /[projectId]      Get competitive strategy
      /outcome
        - POST /generate       Generate competitive outcome
        - POST /save           Save competitive outcome
    /directional
      - POST /generate         Generate directional strategy (AI)
      - POST /generate-stream  Streaming directional strategy
      - POST /generate-guided  Generate guided-mode directional strategy (actions: identify, cases, score, map)
      - GET  /[projectId]      Get directional strategy
    /capabilities
      - POST /generate         Generate core capabilities (AI)
      - POST /generate-stream  Streaming capabilities
      - POST /generate-guided  Generate guided-mode capabilities
      - POST /generate-measures Generate capability measures
      - GET  /[projectId]      Get core capabilities
    /coherence-review
      - POST /                 Run alignment checks across all 4 strategies
    - GET  /[projectId]        Get all strategy iterations

  /plans
    - POST   /generate         Generate tactical plans (AI)
    - GET    /[projectId]      Get all plan iterations
    /tactical
      - POST /generate-stream  Streaming tactical plans
      - GET  /[projectId]      Get tactical plans

  /objectives
    - POST   /generate         Generate corporate objectives (AI)
    - GET    /[projectId]      Get all objective iterations
    /corporate
      - POST /generate-stream  Streaming corporate objectives
      - GET  /[projectId]      Get corporate objectives
    /functional
      - POST /generate-stream  Streaming functional objectives
      - GET  /[projectId]      Get functional objectives

  /settings
    - GET    /[projectId]  Get settings
    - PATCH  /[projectId]  Update settings

  /project-settings
    - GET    /[projectId]  Get project-specific settings
    - PATCH  /[projectId]  Update project-specific settings

  /comments
    - POST   /             Add comment for refinement
    - GET    /             Get all comments
    - GET    /[id]         Get single comment
    - DELETE /[id]         Delete comment

  /ai-instructions
    - GET    /                           List all AI instructions
    - POST   /                           Create AI instruction version
    - GET    /[phase]/[component]        Get instruction for phase/component
    - PATCH  /[phase]/[component]        Update instruction
    - POST   /[phase]/[component]/activate  Activate instruction version
    - POST   /convert                    Convert legacy instructions
    - POST   /sync                       Sync instructions to files

  /admin
    /users
      - GET    /                  List all users
      - POST   /[id]/approve      Approve user
      - POST   /[id]/reject       Reject user
      - POST   /[id]/suspend      Suspend user
      - POST   /[id]/verify       Verify user email
      - POST   /[id]/resend-verification  Resend verification email
      - PATCH  /[id]/role         Change user role
      - DELETE /[id]/delete       Delete user
    /features-testing
      - GET    /                  Get testing states
      - PATCH  /                  Update testing state
      - POST   /create-bug        Create bug from failed test
      - GET    /history           Get feature history
      - POST   /seed              Seed initial features
      - POST   /migrate-bugs      Migrate bugs
    /dynamic-features
      - GET    /                  Get dynamic features
    - GET    /pending-count       Get pending approval count

  /feedback
    - POST   /                  Submit feedback (bug, enhancement, idea)
    - GET    /                  List all feedback (super users only)
    - GET    /[id]              Get single feedback
    - PATCH  /[id]              Update feedback status/priority
    - DELETE /[id]              Delete feedback
    - POST   /report-error      Report login/auth error

  /claude/features
    - GET    /                  Get features/bugs for Claude (API key required)
    - PATCH  /                  Update bug status
    - PUT    /                  Update feature testing status

  /activity
    - GET    /                  Get activity logs

  /health
    - GET    /                  Health check endpoint

  /invitations
    - GET    /[token]           Get invitation details
```

### Phase 1 Refinement Logic (New) - Two-Column Hybrid Approach

**UI Layout:**
- **Left Column:** User's Strategic Drafts (editable text boxes)
- **Right Column:** AI Suggestions (read-only, with APPLY buttons)

**User Workflow:**
1. User fills in 5 text boxes on the LEFT column (Who We Are, Purpose, Winning Aspiration, North Star, Core Values)
2. Click "Refine with AI" → AI generates suggestions shown on the RIGHT column
3. Hover over any AI suggestion → APPLY button appears
4. Click APPLY → Copies that field from right to left (updates draft)
5. Click "Apply All" → Copies all AI suggestions to drafts
6. Click "Refine with AI" again → Creates new AI iteration (v2, v3, etc.)
7. Version pills appear in header → Click to VIEW different AI versions on the right
8. "Save Draft" → Persists left column content to database

**Critical Logic Rules:**
1. ✅ **Left column NEVER changes automatically** - Only changes when:
   - User types in the text box
   - User clicks APPLY on a specific field
   - User clicks "Apply All"
2. ✅ **Right column shows selected AI version** - Controlled by `displayedAIVersion` state
3. ✅ **New AI refinement auto-selects the new version** - Right column updates to show new iteration
4. ✅ **Previous AI versions preserved** - Accessible via version pills in header

**State Management:**
```typescript
// Left column content (user's drafts)
const [currentContent, setCurrentContent] = useState<FoundationContent>({...})

// All AI iterations from database
const [iterations, setIterations] = useState<FoundationIteration[]>([])

// Which AI version to display on right (null = latest)
const [displayedAIVersion, setDisplayedAIVersion] = useState<number | null>(null)

// Derived: AI content to show on right column
const displayedIteration = displayedAIVersion !== null
  ? iterations.find(i => i.version === displayedAIVersion)
  : aiIterations[0] // latest

const aiContent = displayedIteration ? {...} : null
```

**Data Flow:**
```
User Draft (Left)  →  "Refine with AI"  →  AI Iteration v1 (Right)
      ↑                                            ↓
      ←←←←←←←←←  User clicks APPLY  ←←←←←←←←←←←←←←
      ↓
User Draft (Left)  →  "Refine with AI"  →  AI Iteration v2 (Right)
      ↑                                            ↓
      ←←←←←←←←←  User clicks APPLY  ←←←←←←←←←←←←←←
```

**Version History UI:**
- Version pills show all AI iterations (v1, v2, v3...)
- Active version is highlighted (indigo background)
- Clicking a pill VIEWS that version on the right (does NOT apply to left)
- "Apply All" copies currently displayed version to left

### Migration Status

- ✅ Next.js 15 installed and configured
- ✅ Prisma schema created (15 tables)
- ✅ Database client configured
- ✅ Package.json scripts updated
- ✅ Basic app structure created
- ✅ **Phase 1:** Backend APIs complete (Foundation iteration system)
- ✅ **Phase 2:** Backend APIs complete (File upload + SWOT generation)
- ✅ **Phase 3:** Backend APIs complete (4 strategy components)
- ✅ **Phase 4:** Backend APIs complete (Tactical Plans + Corporate Objectives)
- ✅ **ALL BACKEND APIS COMPLETE** - 25+ endpoints across 4 phases
- ⏳ **Pending:** Database migrations (run locally or on deploy)
- ⏳ **Pending:** Frontend UI migration
- ⏳ **Pending:** Testing and validation

### Development Workflow

**Local Development:**
```bash
npm run dev              # Start Next.js dev server on port 3000
npm run prisma:studio    # View database in browser
npm run prisma:migrate   # Run new migrations
```

**Database Migrations:**
```bash
# From your local machine (with network access to Neon):
npx prisma migrate dev --name <migration_name>
```

**Deployment (Vercel):**
- Push to `main` branch triggers automatic deployment
- Environment variables configured in Vercel dashboard
- Migrations run automatically via `postinstall` hook

---

## Phase 3: Strategy Selection Implementation (January 2026)

### Overview
Phase 3 generates 4 strategic components using AI based on SWOT analysis and previous strategies. Each component builds on the previous one to create a comprehensive strategic framework.

### Strategy Components

#### 1. Corporate Strategy (IFE/EFE & IE Matrix)
**Purpose:** Analyze internal and external factors to determine strategic positioning

**AI-Generated Output:**
- **Internal Factor Evaluation (IFE)**
  - List of strength factors with weights and ratings
  - Calculated weighted scores
  - Total IFE score (1.0 - 4.0)

- **External Factor Evaluation (EFE)**
  - List of opportunity and threat factors
  - Weights and ratings per factor
  - Total EFE score (1.0 - 4.0)

- **IE Matrix Position**
  - Determined position (e.g., "Cell V - Hold & Maintain")
  - Strategic recommendations based on position
  - Detailed reasoning for position

**API Endpoint:** `POST /api/strategies/corporate/generate`

**Dependencies:** Requires SWOT analysis

#### 2. Competitive Strategy (SWOT Matrix)
**Purpose:** Develop strategic initiatives by combining SWOT elements

**AI-Generated Output:**
- **SO Strategies** (Strength-Opportunity)
  - Strategies leveraging strengths to capture opportunities
  - Links to specific SWOT elements

- **WO Strategies** (Weakness-Opportunity)
  - Strategies overcoming weaknesses to pursue opportunities

- **ST Strategies** (Strength-Threat)
  - Strategies using strengths to mitigate threats

- **WT Strategies** (Weakness-Threat)
  - Defensive strategies addressing weaknesses and threats

- **Strategic Reasoning**
  - Comprehensive analysis of strategy selection
  - Prioritization recommendations

**API Endpoint:** `POST /api/strategies/competitive/generate`

**Dependencies:** Requires SWOT analysis

#### 3. Directional Strategy (Scoring & Distribution)
**Purpose:** Prioritize strategic directions and distribute them across 3 years

**AI-Generated Output:**
- **Direction Cases**
  - List of potential strategic directions
  - Detailed descriptions and rationale for each

- **Scoring Table**
  - Evaluation criteria with weights
  - Scores for each direction against criteria
  - Total scores and ranking

- **Year Distribution**
  - Year 1, 2, 3 strategic focus
  - Directions allocated to each year
  - Implementation priorities

- **Year 1 Detailed Plan**
  - Summary of Year 1 focus
  - Specific targets and KPIs

**API Endpoint:** `POST /api/strategies/directional/generate`

**Dependencies:** Requires SWOT, Corporate Strategy, and Competitive Strategy

#### 4. Core Capabilities
**Purpose:** Identify required organizational capabilities and development plan

**AI-Generated Output:**
- **Capabilities List**
  - Name and description of each capability
  - Current vs. required capability level
  - Gap analysis
  - Priority level (High/Medium/Low)

- **Development Plan**
  - Immediate actions (0-6 months)
  - Short-term initiatives (6-12 months)
  - Long-term development (1-3 years)
  - Timeline and resource requirements

- **Strategic Reasoning**
  - Justification for capability priorities
  - Alignment with strategic directions

**API Endpoint:** `POST /api/strategies/capabilities/generate`

**Dependencies:** Requires SWOT, Corporate Strategy, Competitive Strategy, and Directional Strategy

### Technical Implementation

**Prompt Engineering:**
- All prompts follow **settings-driven pattern**
- NO hardcoded strategic planning instructions
- Three-level instruction hierarchy:
  1. General instructions (from Settings)
  2. Phase instructions (from Settings → phaseSettings → strategy_selection → phase)
  3. Component instructions (from Settings → phaseSettings → strategy_selection → [component])

**AI Configuration:**
- Model: `gemini-2.5-flash`
- Temperature: `0.7` (balanced creativity and consistency)
- Max tokens:
  - Corporate: 2048 tokens
  - Competitive: 2048 tokens
  - Directional: 4096 tokens (complex analysis)
  - Capabilities: 4096 tokens (detailed planning)

**Data Flow:**
```
SWOT Analysis (Phase 2)
    ↓
Corporate Strategy → Competitive Strategy
    ↓                      ↓
    ↓←--------------------↓
    ↓
Directional Strategy
    ↓
Core Capabilities
```

**Version Tracking:**
- Each generation creates new iteration (version 0, 1, 2...)
- All versions stored in database
- Future UI will support version comparison and re-generation

### Files Created

**Prompt Files:**
- `lib/ai/prompts/strategies/corporate.ts` - Corporate Strategy prompts
- `lib/ai/prompts/strategies/competitive.ts` - Competitive Strategy prompts
- `lib/ai/prompts/strategies/directional.ts` - Directional Strategy prompts
- `lib/ai/prompts/strategies/capabilities.ts` - Core Capabilities prompts

**API Routes:**
- `app/api/strategies/corporate/generate/route.ts` - Generate Corporate Strategy
- `app/api/strategies/competitive/generate/route.ts` - Generate Competitive Strategy
- `app/api/strategies/directional/generate/route.ts` - Generate Directional Strategy
- `app/api/strategies/capabilities/generate/route.ts` - Generate Core Capabilities
- `app/api/strategies/[projectId]/route.ts` - Retrieve all strategies

**Database Tables:**
- `CorporateStrategyIteration` - Stores IFE/EFE and IE Matrix
- `CompetitiveStrategyIteration` - Stores SWOT Matrix strategies
- `DirectionalStrategyIteration` - Stores direction scoring and distribution
- `CoreCapabilitiesIteration` - Stores capabilities and development plan

### Key Features

✅ **Sequential Generation with Dependencies**
- Each strategy component checks for required prerequisites
- Clear error messages if dependencies not met
- Ensures logical progression through strategy development

✅ **Comprehensive JSON Output**
- All AI responses parsed and validated
- Structured data stored in JSONB fields
- Easy to query and display in frontend

✅ **Settings-Driven AI**
- Zero hardcoded strategic frameworks
- Users have 100% control over AI behavior
- Flexible enough for different consulting methodologies

✅ **Large Token Limits**
- Directional and Capabilities use 4096 tokens
- Supports complex, detailed strategic analysis
- Comprehensive outputs ready for client presentations

---

## Phase 4: Objectives & Plans Implementation (January 2026)

### Overview
Phase 4 generates the final two components that translate strategies into actionable execution plans. These components provide the tactical roadmap and measurable objectives needed for strategy implementation.

### Plan Components

#### 1. Tactical Plans
**Purpose:** Create detailed execution plans with specific initiatives, timelines, and resource requirements

**AI-Generated Output:**
- **Plan Structure**
  - Name and comprehensive description
  - Linked objectives (what the plan achieves)
  - Priority level (High/Medium/Low)

- **Initiatives**
  - Initiative name and description
  - Timeline (specific quarters or dates)
  - Owner (responsible party)
  - Resources required (budget, people, tools)
  - KPIs for tracking success

- **Risk Management**
  - Dependencies (what must happen first)
  - Identified risks and mitigation strategies

- **Strategic Reasoning**
  - Justification for plan selection
  - Alignment with Phase 3 strategies

**API Endpoint:** `POST /api/plans/generate`

**Dependencies:** Requires all Phase 3 strategies (Corporate, Competitive, Directional, Capabilities)

#### 2. Corporate Objectives
**Purpose:** Define SMART objectives with measurable KPIs aligned to strategic priorities

**AI-Generated Output:**
- **Balanced Scorecard Categories**
  - Financial objectives
  - Customer objectives
  - Internal Process objectives
  - Learning & Growth objectives

- **Objective Details**
  - Clear objective statement
  - Detailed description
  - Strategic alignment (links to strategies)
  - Owner (responsible executive)
  - Priority level

- **KPIs per Objective**
  - KPI name and measurement method
  - Target value (what success looks like)
  - Baseline value (current state)
  - Timeline for achievement
  - How to measure progress

- **Strategic Reasoning**
  - How objectives align with strategies
  - Balance across four perspectives
  - Prioritization rationale

**API Endpoint:** `POST /api/objectives/generate`

**Dependencies:** Requires all Phase 3 strategies (Corporate, Competitive, Directional, Capabilities)

### Technical Implementation

**Prompt Engineering:**
- All prompts follow **settings-driven pattern**
- NO hardcoded strategic planning instructions
- Three-level instruction hierarchy:
  1. General instructions (from Settings)
  2. Phase instructions (from Settings → phaseSettings → objectives_plans → phase)
  3. Component instructions (from Settings → phaseSettings → objectives_plans → [tactical/objectives])

**AI Configuration:**
- Model: `gemini-2.5-flash`
- Temperature: `0.7` (balanced creativity and consistency)
- Max tokens: **4096 tokens** (large limit for comprehensive plans and objectives)

**Data Flow:**
```
Phase 3 Strategies (All 4 Components)
    ↓
    ├─→ Tactical Plans Generation
    └─→ Corporate Objectives Generation
```

**Version Tracking:**
- Each generation creates new iteration (version 0, 1, 2...)
- All versions stored in database
- Future UI will support version comparison and re-generation
- Users can refine plans/objectives based on stakeholder feedback

### Files Created

**Prompt Files:**
- `lib/ai/prompts/plans/tactical.ts` - Tactical Plans prompts
- `lib/ai/prompts/plans/objectives.ts` - Corporate Objectives prompts

**API Routes:**
- `app/api/plans/generate/route.ts` - Generate Tactical Plans
- `app/api/plans/[projectId]/route.ts` - Retrieve all plans iterations
- `app/api/objectives/generate/route.ts` - Generate Corporate Objectives
- `app/api/objectives/[projectId]/route.ts` - Retrieve all objectives iterations

**Database Tables:**
- `TacticalPlansIteration` - Stores tactical plans with initiatives and resources
- `CorporateObjectivesIteration` - Stores objectives with KPIs and targets

### Key Features

✅ **Comprehensive Tactical Planning**
- Detailed initiatives with owners, timelines, resources
- Risk identification and dependency mapping
- Clear KPIs for each initiative
- Ready for project management tools

✅ **Balanced Scorecard Alignment**
- Objectives across four perspectives (Financial, Customer, Internal, Learning & Growth)
- Ensures balanced focus on all aspects of organization
- Strategic alignment clearly documented

✅ **SMART Objectives with KPIs**
- Specific, Measurable, Achievable, Relevant, Time-bound
- Each objective has multiple KPIs with baselines and targets
- Clear ownership and measurement methods
- Timeline-driven accountability

✅ **Settings-Driven AI**
- Zero hardcoded planning frameworks
- Users can customize planning methodology
- Flexible for different consulting approaches

✅ **Large Token Limits**
- 4096 tokens support detailed, comprehensive outputs
- No truncation of complex plans
- Ready for client presentations

✅ **Complete Dependency Chain**
- Validates all Phase 3 strategies exist
- Ensures logical progression through all phases
- Clear error messages if prerequisites missing

### Example Use Cases

**1. Digital Transformation Program**
- Tactical Plans would include: Cloud migration initiative, API development project, staff training program
- Objectives would include: Reduce infrastructure costs by 30%, Improve system uptime to 99.9%, Upskill 80% of IT staff

**2. Market Expansion Strategy**
- Tactical Plans would include: Market research project, local partnership development, product localization initiative
- Objectives would include: Launch in 3 new countries, Achieve $2M revenue from new markets, Establish 15 distribution partners

**3. Operational Excellence Initiative**
- Tactical Plans would include: Process automation project, quality management system implementation, lean six sigma rollout
- Objectives would include: Reduce waste by 25%, Improve customer satisfaction to 4.5/5, Decrease production time by 20%

---

## Current Features

### 1. User Authentication
- Simple login system with role-based access (Lead Consultant / Support Consultant)
- Persistent sessions using IndexedDB
- Protected routes for authenticated users only

### 2. Project Management
- Create and manage multiple strategic planning projects
- Each project includes:
  - Client name
  - Project date
  - Creation timestamp
  - Last updated timestamp

### 3. Four Strategic Planning Phases

#### Phase 1: Strategic Foundation (5 Components)
- **Who We Are Statement** - Organization identity and positioning
- **Purpose of Existence** - Core mission beyond profit
- **Winning Aspiration** - Visionary success definition
- **North Star Metric** - Key performance indicator
- **Core Values** - Cultural manifesto and behaviors

**UI Features:**
- All 5 elements displayed on single scrollable page (no tabs)
- Each element expanded by default
- Draft input → AI refinement → Refined output flow
- Version history tracking for all refinements
- Editable outputs at all stages

#### Phase 2: Situational Analysis (2 Components)
- **File Upload & Processing** - Document analysis and insight extraction
- **SWOT Consolidation** - Comprehensive SWOT matrix development

**UI Features:**
- File upload interface for multiple documents
- Separate sections for each component
- AI-powered synthesis and analysis

#### Phase 3: Strategy Selection (4 Components)
- **Corporate Strategy** - IE Matrix, IFE/EFE analysis
- **Competitive Strategy** - Value disciplines and positioning
- **Directional Strategy** - Strategic roadmap and priorities
- **Core Capabilities** - Required competencies and gap analysis

**UI Features:**
- Color-coded sections (blue, purple, green, orange)
- Individual refinement per component
- Clear visual hierarchy

#### Phase 4: Objectives & Tactical Plans (2 Components)
- **Tactical Plans** - Detailed execution roadmap
- **Corporate Objectives** - SMART objectives with KPIs

**UI Features:**
- Separate sections for plans and objectives
- Focus on execution readiness

### 4. Hierarchical AI Instructions System

**Three-Level Instruction Hierarchy:**
1. **General Instructions** - Apply to all refinements across all phases
2. **Phase Instructions** - Specific to each of the 4 phases
3. **Component Instructions** - Detailed guidance for each component

**Instruction Combining Logic:**
When refining content, the system automatically combines:
```
Combined Instructions = General + Phase + Component
```

**Default Instructions Include:**
- Professional tone and formatting guidelines
- Industry-specific requirements
- Output format specifications
- Quality criteria and best practices
- Strategic frameworks (SWOT, IE Matrix, Value Disciplines, etc.)

### 5. AI-Powered Content Refinement

**Technology:** Google Gemini API
**Model:** gemini-2.5-flash
**API Version:** v1beta
**Configuration:** Environment variable (VITE_GEMINI_API_KEY)

**Features:**
- Real-time progress tracking
- Streaming refinement feedback
- Error handling with user-friendly messages
- Configurable temperature and token limits

**Refinement Process:**
1. User enters draft input
2. System combines relevant instructions
3. AI refines content based on guidelines
4. User can edit refined output
5. Version history maintained

### 6. Settings Management

**UI Structure:**
- Collapsible sections for easy navigation
- All settings visible on one scrollable page
- Real-time save with elegant success notification
- API status indicator

**Configurable Settings:**
- General project instructions
- Phase-level instructions (4 phases)
- Component-level instructions (13 components total)
- All instructions editable and persistent

**Success Notification:**
- Slide-in animation from right
- Auto-dismiss after 3 seconds
- Manual close option
- Green theme with checkmark icon

### 7. Knowledge Hub
- **Consultant Reference Library** - Comprehensive methodology documentation for all 7 phases
- **Phase-by-Phase Guides** - Detailed explanations of each strategic planning component
- **Interactive Sections** - Expandable content sections with Do's/Don'ts and examples
- **Completion Checklists** - Track progress through each phase
- **Template Downloads** - Excel and PDF templates (placeholders for future)
- **Fictional Examples** - Realistic business examples for training consultants

**Available Knowledge Pages:**
- Foundation (5 components)
- Analysis (3 components)
- Corporate Strategy (4 components)
- Competitive Strategy (4 components)
- Directional Strategy (4 components)
- Core Capabilities (4 components)
- Plans (3 components)

### 8. Progressive Web App (PWA)
- Offline-first architecture
- Installable on desktop and mobile
- Service worker for caching
- Works without internet connection (except AI features)

---

## Technical Stack

### Frontend Framework
- **React 18** - Component-based UI library
- **TypeScript** - Type-safe development
- **Vite** - Fast build tool and dev server

### Styling
- **Tailwind CSS** (@tailwindcss/vite v4) - Utility-first CSS framework
- **Lucide React** - Icon library
- Custom animations (slide-in-right for notifications)

### Routing
- **React Router v6** - Client-side routing
- Protected routes with authentication guards

### State Management
- **React Context API** - Global state (user, settings)
- **React Hooks** - Local component state
- **IndexedDB** - Client-side data persistence

### Data Storage
- **IndexedDB** via `idb` library
- Stores: users, projects, foundationElements, settings
- No backend required for MVP

### AI Integration
- **Google Gemini API** (v1beta)
- Model: gemini-1.5-pro
- Streaming responses with progress tracking

### Build & Deployment
- **Vite** - Development and production builds
- **Vercel** - Hosting and continuous deployment
- **PWA Plugin** - Service worker generation

---

## Architecture

### Database Schema (IndexedDB)

```typescript
interface StrategyDB {
  users: {
    key: string;
    value: User;
  };
  projects: {
    key: string;
    value: Project;
    indexes: { 'by-date': string };
  };
  foundationElements: {
    key: string;
    value: FoundationElement;
    indexes: { 'by-project': string };
  };
  settings: {
    key: string;
    value: Settings;
  };
}
```

### Component Structure

```
src/
├── components/
│   ├── Layout.tsx              # Basic layout wrapper
│   └── ProjectLayout.tsx       # Phase navigation sidebar
├── pages/
│   ├── Login.tsx              # Authentication
│   ├── Projects.tsx           # Project listing
│   ├── FoundationNew.tsx      # Phase 1 (all 5 elements)
│   ├── SituationalAnalysis.tsx # Phase 2
│   ├── StrategySelection.tsx   # Phase 3
│   ├── ObjectivesPlans.tsx    # Phase 4
│   └── Settings.tsx           # Hierarchical settings
├── contexts/
│   └── AppContext.tsx         # Global state
├── services/
│   ├── database.ts            # IndexedDB operations
│   └── ai.ts                  # Gemini API integration
├── types/
│   └── index.ts               # TypeScript definitions
└── hooks/
    ├── useAuth.ts
    └── useProjects.ts
```

### Navigation Flow

```
Login → Projects List
         ↓
    Select Project
         ↓
    Phase Navigation (Sidebar):
    - 📊 Strategic Foundation
    - 📈 Situational Analysis
    - 🎯 Strategy Selection
    - ✅ Objectives & Plans
```

---

## Testing Framework

### Setup
- **Test Runner:** Vitest (fast, Jest-compatible)
- **Component Testing:** React Testing Library
- **Environment:** jsdom (browser simulation)

### Test Commands
```bash
npm run test          # Watch mode (re-runs on changes)
npm run test:run      # Single run (CI/CD)
npm run test:coverage # Generate coverage report
npm run test:ui       # Visual test UI
```

### Test Structure
```
tests/
├── setup.ts              # Global mocks (Next.js, next-auth)
├── unit/
│   ├── password.test.ts  # Auth utilities (13 tests)
│   └── api.test.ts       # API response helpers (10 tests)
└── components/
    └── Button.test.tsx   # UI component tests (19 tests)
```

### Current Coverage (42 tests)

| Category | Tests | What's Covered |
|----------|-------|----------------|
| Password Utils | 13 | Hashing, verification, token generation, validation |
| API Utils | 10 | Success/error responses, error handling |
| Button Component | 19 | Variants, sizes, loading, disabled, click handlers |

### Running Tests
```bash
# Quick verification
npm run test:run

# Expected output:
# ✓ tests/unit/api.test.ts (10 tests)
# ✓ tests/components/Button.test.tsx (19 tests)
# ✓ tests/unit/password.test.ts (13 tests)
# Test Files  3 passed (3)
#      Tests  42 passed (42)
```

### Future Test Coverage (Planned)
- [ ] API Route Integration Tests (SWOT, Foundation, Strategy endpoints)
- [ ] Auth Flow Tests (login, registration, password reset)
- [ ] Form Component Tests (Input validation, error states)
- [ ] Phase Component Tests (data loading, user interactions)

---

## Security Implementation

### Authentication Validation Checks
Location: `lib/auth/auth.ts:96-118`

The following security checks are enforced during login:

| Check | Purpose | Error Message |
|-------|---------|---------------|
| Email Verification | Confirms user owns email address | "Please verify your email before signing in..." |
| Pending Approval | Admin must approve new accounts | "Your account is pending approval..." |
| Suspended Status | Blocks temporarily restricted users | "Your account has been suspended..." |
| Deactivated Status | Blocks permanently removed users | "Your account has been deactivated..." |

### User Status Lifecycle
```
Registration → REGISTERED → (Email verified) → VERIFIED → (Admin approves) → ACTIVE
                                                                                 ↓
                                                                    SUSPENDED (temporary)
                                                                         or
                                                                    DEACTIVATED (permanent)
```

### Two-Factor Authentication (2FA)
**Optional Security Layer:** Users can enable 2FA from their profile settings.

**Login Flow with 2FA:**
```
1. User enters email/password
2. System validates credentials via /api/auth/check-2fa
3. If 2FA enabled:
   a. Check for trusted device cookie
   b. If trusted device found and valid → Skip OTP
   c. Otherwise → Send OTP email, redirect to /verify-otp
4. User enters 6-digit OTP
5. Optionally check "Trust this device" (30-day validity)
6. System creates session
```

**OTP Specifications:**
- 6-digit numeric code
- 10-minute expiration
- Single-use (deleted after verification)
- Old OTPs deleted when new one is sent

**Trusted Devices:**
- 30-day validity from creation
- Stores device fingerprint (user agent, IP address)
- User can view and revoke trusted devices
- Automatically cleaned up on expiration

**Security Tip Notification:**
- Shown to users without 2FA enabled
- Can be dismissed (stored in user record)
- Encourages enabling 2FA for account security

### Admin-Only Features
- **AI Instructions Page** (`/knowledge/ai-instructions`)
  - Hidden from header navigation for non-admin users
  - URL protection redirects non-admins to home page
  - Only users with `role === 'SUPER_USER'` can access

### User Roles
| Role | Capabilities |
|------|-------------|
| SUPER_USER | Full platform control - view/edit AI instructions, approve users, view all projects |
| PROJECT_LEAD | Create and manage own projects |
| PROJECT_SUPPORT | Assist on invited projects only |

---

## Recent Changes (Last Updated: 2026-02-11)

### Latest Updates

1. **Strategy Selection Revamp — Session 2 UX Refinements** (2026-02-11)
   - **15 commits** on branch `claude/strategy-selection-revamp-GKtct` addressing bugs, UX, and architecture

   **Critical Bug Fixes:**
   - **React Error #310**: Hooks placed after `if (!mounted) return null` early return caused variable hook count across renders. All hooks moved before early return.
   - **Copilot disappeared**: When saved strategy mode failed to load from DB, `copilotMode` stayed null — no panel, no button. Now defaults to guided mode for in-progress projects.
   - **Empty directions cache poisoning**: AI returning empty directions got cached forever. Added API validation (reject empty), client guard, and `skipCache` on retry.
   - **Case data not showing**: `loadCasesForAllDirections` read `directions` from stale React state closure (empty). Fixed by returning dirs from `loadDirectionalData` and passing explicitly.

   **UX Improvements:**
   - **3-step directional flow**: Merged Identify + Case Building into 3 steps: Identify → Prioritize → Map (was 4)
   - **Inline case data**: Factors For/Against + Cost of Lost Opportunity shown under each direction card during identification
   - **Compact header**: Single-row with stepper dots, title, and 3 action buttons
   - **3-state panel sizing**: default (35%) → expanded (55%) → maximized (full-width to sidebar)
   - **Per-step Regenerate**: Confirmed steps show "Regenerate this step" button with `skipCache=true`
   - **Header button order**: Maximize (square icon, leftmost) → Expand (horizontal arrows) → Close (right chevron)

   **Files Modified:**
   - `components/strategy/StrategyCopilotPanel.tsx` — Major changes (3-step flow, panel sizing, inline cases, header layout, stale closure fix)
   - `components/phases/strategy/StrategyPage.tsx` — handleStepRegenerate, mode recovery, handleSelectMode resume
   - `app/api/strategies/directional/generate-guided/route.ts` — Empty directions validation

2. **Welcome Screen & Session Banner Fixes** (2026-02-05)
   - **Welcome Screen Fix:** Projects with existing progress no longer show the "Welcome to Strategy Copilot" screen
     - When clicking "Open Project" on the dashboard, checks project progress percentage
     - If progress > 0%, marks onboarding as completed before navigating
     - Added fallback in FoundationPage: if content or sessions exist, welcome modal is suppressed and DB is silently fixed
     - New projects (0% progress) still show the welcome screen as intended
   - **Session Banner "Creating" State:** Added a third banner state when the copilot panel is open
     - Green "Creating [Component]" banner when actively working in the copilot panel
     - Amber "Continue where you left off" when panel is closed and component is in progress
     - Blue "Continue to next" when panel is closed and next component hasn't started
     - Refine and Revise flows show their own specific banners (amber), hiding the session banner
   - **Files Modified:**
     - `components/projects/ProjectDashboard.tsx` - Changed "Open Project" from Link to onClick with progress check
     - `components/phases/foundation/FoundationPage.tsx` - Welcome modal fallback check, passes activeComponent to dashboard view
     - `components/foundation/FoundationDashboardView.tsx` - New activeComponent prop, 3-state session banner logic

2. **Foundation Page UX - Copilot Panel & Banner Fixes** (2026-02-05)
   - **Banner/Button Consistency:** Fixed mismatch where banner said "Resume Session" but clicking showed a choice popup
     - Now validates session status against actual content
     - If session is "completed" but content is empty, opens panel directly (no popup)
   - **Double Session Load Prevention:** Fixed issue where session loaded twice when switching components
     - Added ref-based tracking to skip immediate load during transitions
     - Session now loads once after animation completes
   - **Banner Persistence:** Banner now stays until ALL 5 Foundation components are completed
     - Shows "Resume Session" (amber) for in-progress components
     - Shows "Start Next" (indigo) for not-started components
   - **Inline Edit Versioning:** Every inline card edit now creates a new draft version
   - **Copilot Button Redesign:** Compact sparkle icon that expands on hover
   - **Files Modified:**
     - `components/phases/foundation/FoundationPage.tsx` - Validated status in onRevise handler, inline edit versioning
     - `components/copilot/GuidedSessionPanel.tsx` - Transition ref to prevent double load
     - `components/foundation/FoundationDashboardView.tsx` - Banner logic, floating button redesign

2. **Two-Factor Authentication (2FA) System** (2026-01-31)
   - **Optional 2FA:** Users can enable 2FA from their profile settings
   - **OTP Verification:** 6-digit one-time password sent via email
   - **Trusted Devices:** Users can mark devices as trusted (30-day validity)
   - **Security Tip Notification:** Gentle prompt for users who haven't enabled 2FA
   - **Graceful Degradation:** 2FA features work even without database migration
   - **Database Models:**
     - `TwoFactorOTP` - Stores OTP codes with expiration
     - `TrustedDevice` - Stores trusted device tokens with user agent and IP
   - **API Endpoints:**
     - `POST /api/auth/check-2fa` - Check if 2FA required (validates credentials first)
     - `POST /api/auth/send-otp` - Send OTP code to user's email
     - `POST /api/auth/verify-otp` - Verify OTP and create trusted device if requested
     - `GET /api/user/trusted-devices` - List user's trusted devices
     - `DELETE /api/user/trusted-devices` - Remove a trusted device
     - `POST /api/user/dismiss-2fa-tip` - Dismiss 2FA security tip
   - **Files Created/Modified:**
     - `app/(auth)/verify-otp/page.tsx` - OTP verification page
     - `app/api/auth/check-2fa/route.ts` - 2FA check endpoint
     - `app/api/auth/send-otp/route.ts` - OTP sending endpoint
     - `app/api/auth/verify-otp/route.ts` - OTP verification endpoint
     - `lib/auth/trusted-device.ts` - Trusted device utilities
     - `components/ui/SecurityTipNotification.tsx` - 2FA tip notification component

2. **Enhanced Login Page** (2026-01-31)
   - **Split Layout Design:** Brand panel on left, login form on right
   - **Improved Error Handling:** User-friendly error codes (AUTH_001-AUTH_013)
   - **Contextual Actions:** Each error shows relevant action (resend verification, forgot password, report issue)
   - **Error Reporting:** Users can report login issues directly from error message
   - **2FA Integration:** Seamless redirect to OTP page when 2FA is required
   - **Visual Improvements:** Compact branding panel with brand colors
   - **Files Modified:**
     - `app/(auth)/login/page.tsx` - Complete login page redesign

3. **Chat Help System with Deep Research Prompts** (2026-01-30)
   - **Context-Aware Help Panel:** Expandable side panel that shows relevant help content based on current page
   - **Deep Research Prompts:** Pre-built prompts for Porter's 5 Forces and DESTEP analysis
   - **Copy & Use Workflow:** Copy prompts to use with ChatGPT Deep Research, Perplexity, etc.
   - **Company Context Integration:** Prompts include company name, industry, and foundation elements
   - **Files Created:**
     - `lib/prompts/deep-research-prompts.ts` - Porter's and DESTEP prompt generators
     - `components/chat/ResearchPromptDownload.tsx` - Research prompt UI component
     - `components/help/HelpPanel.tsx` - Contextual help panel

4. **Super User Header** (2026-01-30)
   - **Unified Navigation:** Dark slate header for super user admin pages
   - **Inline Navigation:** Users, AI Instructions, Features Log, Knowledge Hub
   - **Consistent Branding:** Forefront logo with "Strategy Copilot" tagline
   - **Active State Highlighting:** Visual indicators for current page
   - **Files Created:**
     - `components/admin/SuperUserHeader.tsx` - Unified super user header

5. **Feature Testing Workflow System** (2026-01-30)
   - **Complete Development Workflow:**
     - Testing Log → Bug Found → Bugs Tab → Claude Fixes → Back to Testing
     - Full lifecycle tracking with audit history
   - **Bug Tracking Integration:**
     - "Bug Found" status in Testing Log opens bug description modal
     - Auto-creates bug report in Bugs tab with feature linking
     - Screenshots support via paste (Ctrl+V) or file upload
     - Features with linked bugs hidden from Testing Log (shown in Bugs tab)
   - **History Tracking:**
     - Clock icon next to each feature opens history popup
     - Tracks status changes, bug creation, bug resolution events
     - Timestamps and details for full audit trail
   - **Claude API Access:**
     - `GET /api/claude/features?type=all&key=xxx` - Read testing data, bugs, enhancements, ideas
     - `PATCH /api/claude/features` - Update bug status (resolves and returns feature to testing)
     - `PUT /api/claude/features` - Update feature testing status
   - **Database Updates:**
     - Added `featureId` to `FeedbackSubmission` for feature-bug linking
     - New `FeatureHistory` model for audit trail
   - **Files Created/Modified:**
     - `app/api/claude/features/route.ts` - Claude API endpoints
     - `app/api/admin/features-testing/create-bug/route.ts` - Bug creation from testing
     - `app/api/admin/features-testing/migrate-bugs/route.ts` - Migration endpoint
     - `app/api/admin/features-testing/history/route.ts` - History fetch endpoint
     - `app/admin/features-log/tabs/TestingLogTab.tsx` - Updated with bug modal and history popup

2. **Bug & Feature Suggestion System** (2026-01-30)
   - **Feedback Button:** Speech bubble with sparkle icon in header (visible on all pages)
   - **Feedback Modal:** Minimizable popup for submitting bugs, enhancements, or ideas
   - **Features:**
     - Three feedback types: Bug, Enhancement, Idea
     - Auto-detected page context and browser info
     - Screenshot paste from clipboard or file upload
     - Title and description fields
   - **Admin Features Log Page:** Restructured with 4 tabs
     - Testing Log (existing feature testing)
     - Bugs (submitted bug reports)
     - Enhancements (improvement suggestions)
     - Ideas (new feature ideas)
   - **Status Workflow:** Open → In Progress → Resolved/Declined
   - **Priority Assignment:** Low, Medium, High, Critical (admin assigns)
   - **Database:** New FeedbackSubmission model with full audit trail
   - **API Endpoints:**
     - `POST /api/feedback` - Submit feedback
     - `GET /api/feedback` - List all feedback (super users only)
     - `GET /api/feedback/[id]` - Get single feedback
     - `PATCH /api/feedback/[id]` - Update status/priority
     - `DELETE /api/feedback/[id]` - Delete feedback

2. **Foundation Page UX Improvements** (2026-01-29)
   - **Dynamic Content Boxes:** Draft content boxes now properly auto-resize based on content
     - Improved autoResize function with useCallback for better performance
     - Added CSS class selector for more reliable targeting
     - Small delay ensures DOM updates before resize calculation
     - Removed conflicting Tailwind min-height classes in favor of inline styles
   - **Header Layout Redesign:**
     - Added visual divider between Chat button and content action buttons
     - Grouped Export, Refine, and Regenerate buttons together
     - Increased icon sizes from 10px to 16px for better visibility
     - Consistent button heights (h-11) across all action buttons
     - Responsive text labels: hide "Export" and "Regenerate" text on mobile
     - Changed font-weight from bold to semibold for cleaner appearance

2. **Multi-Phase UI Implementation**
   - Created 4 separate phase pages with consistent design
   - Added ProjectLayout with left sidebar navigation
   - All phases accessible via intuitive icons and names

2. **Foundation Page Redesign**
   - Removed tab navigation
   - Show all 5 elements on one scrollable page
   - All elements expanded by default
   - Improved user experience for consultants

3. **Hierarchical Settings System**
   - Three-level instruction structure (General → Phase → Component)
   - 13 total component settings across 4 phases
   - Automatic instruction combining during AI refinement
   - Comprehensive default instructions with requirements and formats

4. **Enhanced Default AI Instructions**
   - Professional guidelines and tone specifications
   - Industry-specific requirements for each component
   - Clear output format specifications
   - Strategic frameworks (SWOT, IE Matrix, etc.)
   - Best practices and quality criteria

5. **Settings UX Improvements**
   - Replaced browser alerts with elegant slide-in notifications
   - Auto-dismiss after 3 seconds
   - Smooth animation from right
   - Green success theme with checkmark

6. **API Fixes**
   - Changed model from gemini-1.5-flash to gemini-pro (more stable and widely available)
   - Using v1 API endpoint with gemini-pro model
   - Resolved "model not found" error
   - Proper error handling and user feedback

7. **Routing Fixes**
   - Fixed parameter mismatch (projectId → id)
   - All phase navigation now working correctly
   - Consistent routing across application

---

## Configuration

### Environment Variables

```bash
# Required for AI Refinement (Next.js server-side)
GEMINI_API_KEY=your_gemini_api_key_here

# Database (Neon PostgreSQL)
DATABASE_URL=postgresql://user:password@host/database?sslmode=require
```

**Setup Instructions:**
1. **Local Development:**
   - Copy `.env.example` to `.env`
   - Add your Gemini API key: `GEMINI_API_KEY=your_key_here`
   - Restart dev server (`npm run dev`)

2. **Vercel Deployment:**
   - Go to Project Settings → Environment Variables
   - Add: `GEMINI_API_KEY` = your_api_key
   - Add: `DATABASE_URL` = your_neon_connection_string
   - Redeploy application

**Get API Key:**
Visit [Google AI Studio](https://aistudio.google.com/app/apikey)

**Important:** The `.env` file is NOT tracked in git (for security). Each developer/deployment needs their own API key.

---

## Development Workflow

### Local Development

```bash
# Install dependencies
npm install

# Start dev server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

### Deployment to Vercel

**Automatic Deployment:**
- Push to `main` branch triggers automatic deployment
- Vercel builds and deploys within 1-2 minutes

**Branch Strategy:**
- `claude/strategic-planning-app-U7a9N` - Feature development branch
- `main` - Production branch (auto-deploys to Vercel)

**Deployment Process:**
1. Develop features on feature branch
2. Test locally
3. Merge to main when ready to deploy
4. Vercel automatically deploys

---

## Known Limitations

1. **File Processing:** Phase 2 file upload only accepts files but doesn't process them yet (manual draft input required)
2. **Version History:** Currently stored but not fully implemented in UI for phases 2-4
3. **Collaboration:** Single-user sessions (no real-time collaboration)
4. ~~**Data Export:** No export functionality yet~~ ✅ **RESOLVED** - Foundation exports to Excel & PowerPoint available
5. ~~**Presentation Generation:** Manual copy/paste required~~ ✅ **RESOLVED** - PowerPoint export generates ready-to-use slides

---

## Future Enhancements (Planned)

### High Priority
- [ ] Implement actual file processing for Phase 2
- [x] Add data export (PDF, PowerPoint, Excel) ✅ Foundation exports complete (Excel + PPT)
- [x] Version history UI for all phases ✅ Foundation draft versioning complete
- [x] Presentation template generation ✅ PowerPoint export with branded slides
- [ ] Multi-user collaboration
- [ ] Real-time sync across devices

### Medium Priority
- [ ] Dashboard with project analytics
- [ ] Template library for common industries
- [ ] Strategic framework visualizations
- [ ] AI-powered insights and recommendations
- [ ] Progress tracking and milestones

### Low Priority
- [ ] Mobile app (native)
- [ ] Integration with project management tools
- [ ] Client portal for sharing plans
- [ ] Custom branding options

---

## Technical Decisions & Rationale

### Why IndexedDB?
- Offline-first approach
- No backend costs for MVP
- Fast local access
- Client-side data ownership

### Why Gemini API?
- Cost-effective compared to GPT-4
- Fast response times
- Good quality for business content
- Flexible context window

### Why React + TypeScript?
- Type safety reduces bugs
- Component reusability
- Strong ecosystem
- Easy to maintain and scale

### Why Tailwind CSS?
- Rapid UI development
- Consistent design system
- Small production bundle
- Easy customization

---

## Performance Metrics

- **Build Size:** ~318 KB (gzipped: ~89 KB JS + 4.8 KB CSS)
- **First Load:** < 2 seconds
- **AI Refinement:** 2-5 seconds (depends on content length)
- **PWA Score:** 100/100 (Lighthouse)

---

## Browser Support

- Chrome/Edge: ✅ (Recommended)
- Firefox: ✅
- Safari: ✅
- Mobile browsers: ✅

**Requirements:**
- JavaScript enabled
- IndexedDB support
- Modern browser (last 2 versions)

---

## Contact & Support

**Project Owner:** Forefront Consulting
**Repository:** https://github.com/islamsaadany/Strategy-Formulation
**Production URL:** [Vercel Deployment URL]

---

## Change Log

### Bug & Feature Suggestion System (2026-01-30)
- **New Feedback System:**
  - Added feedback button (speech bubble with sparkle icon) to header
  - Feedback modal with minimize/maximize functionality
  - Three feedback types: Bug, Enhancement, Idea
  - Auto-detected page context and browser info
  - Screenshot support via paste (Ctrl+V) or file upload

- **Features Log Restructure:**
  - Main Features Log page now has 4 tabs
  - Testing Log tab (existing feature testing functionality)
  - Bugs tab (view/manage bug reports)
  - Enhancements tab (view/manage enhancement suggestions)
  - Ideas tab (view/manage new feature ideas)
  - Status workflow: Open → In Progress → Resolved/Declined
  - Priority levels: Low, Medium, High, Critical

- **Database Schema:**
  - New `FeedbackSubmission` model
  - New enums: `FeedbackType`, `FeedbackStatus`, `FeedbackPriority`
  - Relations to User model (submitter and assignee)

- **API Endpoints:**
  - `POST /api/feedback` - Submit new feedback
  - `GET /api/feedback` - List all feedback (super users only)
  - `GET /api/feedback/[id]` - Get single feedback item
  - `PATCH /api/feedback/[id]` - Update status/priority/assignment
  - `DELETE /api/feedback/[id]` - Delete feedback item

- **Files Created:**
  - `components/feedback/FeedbackModal.tsx` - Modal and button components
  - `components/icons/MegaphoneIcon.tsx` - Speech bubble with sparkle icon
  - `app/api/feedback/route.ts` - POST and GET endpoints
  - `app/api/feedback/[id]/route.ts` - Individual feedback operations
  - `app/admin/features-log/tabs/FeedbackTab.tsx` - Reusable feedback list tab
  - `app/admin/features-log/tabs/TestingLogTab.tsx` - Extracted testing log

- **Files Modified:**
  - `prisma/schema.prisma` - Added FeedbackSubmission model
  - `components/layout/Header.tsx` - Added FeedbackButton
  - `app/admin/features-log/page.tsx` - Restructured with tab navigation

### Security & Testing Improvements (2026-01-28)
- **Security Fixes:**
  - Re-enabled auth validation checks in `lib/auth/auth.ts` (were disabled for debugging)
  - Email verification check - prevents login without verified email
  - User status checks - blocks PENDING_APPROVAL, SUSPENDED, DEACTIVATED users
  - Clear error messages for each blocked state

- **Admin-Only AI Instructions:**
  - Removed AI Instructions link from header for non-admin users
  - Added URL protection - non-admins redirected to home page
  - Fixed back button to use `router.back()` instead of hardcoded `/knowledge` link

- **Testing Framework Setup:**
  - Installed Vitest + React Testing Library
  - Added test scripts: `test`, `test:run`, `test:coverage`, `test:ui`
  - Created test setup with Next.js and next-auth mocks
  - Added 42 initial tests:
    - Password utilities (13 tests)
    - API response helpers (10 tests)
    - Button component (19 tests)

- **Files Changed:**
  - `lib/auth/auth.ts` - Re-enabled security checks
  - `components/layout/Header.tsx` - Admin-only AI Instructions link
  - `app/knowledge/ai-instructions/page.tsx` - Access control + back button fix
  - `package.json` - Added test scripts
  - `vitest.config.ts` - New test configuration
  - `tests/` - New test directory with unit and component tests

### Unified 3-Option Capabilities Framework (2026-01-27)
- **Unified Structure Across All Options:**
  - **Fundamental Distinction:**
    - **Option 1: Core Capabilities** - REACTIVE (gap-closing enablers) - "What do we NEED to build?"
    - **Option 2: Internal Pillars** - PROACTIVE (transformation initiatives) - "What transformation do we CHOOSE?"
    - **Option 3: Cross-Cutting Enablers** - Support layer for multiple initiatives

  - **Unified Input Sources (5):**
    - SWOT Weaknesses, Hindering Factors, Competitive Discipline, Strategic Directions, Foundation Elements
    - Same sources used differently by Core Capabilities vs Internal Pillars

  - **Unified Categories (6):**
    - Technology & Digital, People & Talent, Operations & Process
    - Culture & Organization, Finance & Capital, Market & Innovation

  - **Unified Structure (7 Elements):**
    - Name (3-5 words, balanced - not too generic, not too specific)
    - Description (what and why)
    - Category (one of 6)
    - Key Measures (Year 1 success metrics)
    - Key Tactics (Year 1 development actions)
    - Owner (accountable function)
    - Rationale (strategic link to inputs)

  - **Count:** 3-5 items (recommended 4) for both options

- **Key Distinctions:**
  - Core Capabilities: Reactive, gap-closing, support layer for external strategy
  - Internal Pillars: Proactive, transformation, part of strategy itself
  - NO themes in either (removed from Internal Pillars)
  - Both use Key Measures + Key Tactics for Year 1

- **Files Updated:**
  - `lib/ai/prompts/instructions/capabilities.ts` - Complete rewrite with unified exports
  - `lib/ai/prompts/strategies/capabilities.ts` - Updated to use UNIFIED_CATEGORIES
  - `app/knowledge/capabilities/page.tsx` - Complete rewrite with approved comparison
  - `app/knowledge/ai-instructions/page.tsx` - Updated to display unified 3-option framework

- **New Exports:**
  - `UNIFIED_CATEGORIES` - 6 categories with descriptions and examples
  - `UNIFIED_INPUT_SOURCES` - 5 sources with different use cases per option
  - `UNIFIED_STRUCTURE` - 7-element structure with guidelines
  - `CAPABILITIES_COMPARISON` - Summary for documentation

### Core Capabilities 3-Option Framework (2026-01-26)
- **Initial 3-Option Approach for Internal Strategy:**
  - **Option 1: Core Capabilities (Reactive Enablers)** - Original approach preserved
    - Derived from strategic directions, hindering factors, and SWOT weaknesses
    - 5 Capability Types: Operational, Technology, People, Market, Innovation
    - Discipline-specific priorities for BTC/BTS/BP
    - Structure: Name, Description, Key Measures, Key Tactics, Owner, Rationale
  - **Option 2: Internal Pillars (Proactive Transformation)** - NEW
    - Major transformation initiatives that ARE the strategy (not just enablers)
    - 5 Pillar Categories: Technology & Digital, People & Talent, Operations & Process, Culture & Organization, Finance & Capital
    - Same structure as external directions (themes, tactics, targets, KPIs)
  - **Option 3: Cross-Cutting Enablers (Support Layer)** - NEW
    - Smaller capabilities supporting multiple directions/pillars
    - Added as second layer after Option 1 or Option 2
    - Simplified structure: Name, Description, Key Measures, Owner

- **Knowledge Hub Alignment:**
  - Updated Capabilities knowledge page with all 3 options
  - Added Capability Types section (5 types with examples)
  - Added Discipline-Specific Priority Capabilities (BTC/BTS/BP)
  - Decision guide for choosing between options
  - Completion checklist updated for all scenarios

- **AI Instructions:**
  - `CORE_CAPABILITIES_INSTRUCTIONS` - Original, unchanged
  - `INTERNAL_PILLARS_INSTRUCTIONS` - New for Option 2
  - `CROSS_CUTTING_ENABLERS_INSTRUCTIONS` - New for Option 3

- **Files Updated:**
  - `lib/ai/prompts/instructions/capabilities.ts` - Added Options 2 & 3
  - `app/knowledge/capabilities/page.tsx` - Complete 3-option documentation

### TypeScript Build Fixes (2026-01-26)
- Fixed `JsonValue` type mismatch in functional objectives route
- Fixed `yearGuidelines` property access errors in directional strategy prompts
- All Vercel builds now passing

### Knowledge Hub Implementation (2026-01-25)
- **Comprehensive Methodology Documentation:**
  - New `/knowledge` route with main hub page featuring 7 clickable phase panels
  - Each phase has dedicated knowledge page with expandable component sections
  - Covers all strategic planning phases with framework documentation

- **Knowledge Pages Created:**
  - **Foundation:** Who We Are (7-question framework), Purpose, Winning Aspiration, North Star, Core Values
  - **Analysis:** General SWOT, Department SWOT, Document Analysis (5-7 items, document evidence required)
  - **Corporate Strategy:** IFE/EFE Scoring with 4-level criteria per SWOT category, IE Matrix 9-cell variations
  - **Competitive Strategy:** Value Disciplines (BTC/BTS/BP), 10 External/Internal Factors, Gap Zones
  - **Directional Strategy:** 12 Strategy Categories, Case Building, Scoring (5+5+5 sub-factors)
  - **Capabilities:** Core Capabilities framework with primary/secondary sources
  - **Plans:** Corporate Objectives, Tactical Plans, Execution Governance

- **Knowledge Hub Enhancements (2026-01-25):**
  - **Foundation:** Added "Raw Statement, Not Marketing" warning and 7-question framework for Who We Are
  - **Analysis:** Added document evidence requirement (5-7 items, no assumptions)
  - **Corporate Strategy:** Detailed 4-level scoring for each SWOT category (Critical/Strong/Relevant/Moderate for Strengths, etc.), correct IFE/EFE formulas, all 9 IE Matrix cells with taglines and focus areas
  - **Competitive Strategy:** Complete 10 External/Internal Factors tables, Gap Zones (>25%/10-25%/<10%), warning that external may not match internal
  - **Directional Strategy:** All 12 strategy categories (Integration/Growth/Defensive), new scoring formula (Urgency × Importance × Ease), 15 sub-factors total
  - **Capabilities:** Added strengths as secondary input source for capability identification

- **Reusable Knowledge Components:**
  - `KnowledgeLayout` - Shared layout with header, phase navigation, footer
  - `ComponentSection` - Expandable accordion sections
  - `DosAndDonts` - Best practice lists (Do/Don't format)
  - `ExampleBox` - Good/bad/neutral example displays with fictional realistic content
  - `DownloadButton` - Placeholder template download buttons (Excel/PDF)

- **Navigation Update:**
  - Added "Knowledge" link to main header navigation with book icon
  - Active state highlighting for knowledge routes

- **Content Features:**
  - Detailed methodology explanations for each component
  - Fictional realistic examples for consultants
  - Phase completion checklists
  - Template download placeholders (coming soon)
  - Footer notes for planned future enhancements (quizzes, workshops, videos)

- **New Files:**
  - `app/knowledge/page.tsx` - Main hub with phase panels
  - `app/knowledge/foundation/page.tsx`
  - `app/knowledge/analysis/page.tsx`
  - `app/knowledge/corporate-strategy/page.tsx`
  - `app/knowledge/competitive-strategy/page.tsx`
  - `app/knowledge/directional-strategy/page.tsx`
  - `app/knowledge/capabilities/page.tsx`
  - `app/knowledge/plans/page.tsx`
  - `components/knowledge/KnowledgeLayout.tsx`

### Foundation Exports & Draft Versioning (2026-01-23)
- **Foundation Export to Excel & PowerPoint:**
  - New "Export" dropdown button in Foundation page header
  - **Excel Export (.xlsx):** Professional formatted spreadsheet with section headers, descriptions, and content areas
  - **PowerPoint Export (.pptx):** Multi-slide presentation with title slide, 5 content slides (one per section), and summary overview slide
  - Color-coded sections, branded design, version numbering in filenames
  - Uses `exceljs` and `pptxgenjs` libraries

- **Hybrid Draft Versioning System:**
  - **Auto-save:** Drafts auto-save after 2 seconds of inactivity
  - **Manual versioning:** "Save Version" button creates numbered checkpoints (v1, v2, v3...)
  - **Draft version selector:** Pills above left column to load previous draft versions
  - **AI version selector:** Pills above right column to view different AI refinement versions
  - **Session persistence:** Unsaved changes preserved across navigation using sessionStorage

- **New Database Models:**
  - `FoundationDraftVersion` - Stores draft version checkpoints
  - `currentDraftVersion` field on `FoundationActive` - Tracks current draft version

- **New API Endpoints:**
  - `POST /api/foundation/drafts/save-version` - Create new draft checkpoint
  - `POST /api/foundation/drafts/auto-save` - Auto-save current draft
  - `GET /api/foundation/drafts/[projectId]` - Fetch all draft versions
  - `POST /api/foundation/drafts/load` - Load specific draft version

- **SWOT JSON Parsing Fix:**
  - Improved `parseAIJsonResponse` function to handle edge cases
  - Extracts JSON from markdown code blocks (```json ... ```)
  - Finds JSON objects/arrays even with surrounding explanatory text
  - Fixes trailing commas and quote issues
  - Removes control characters that break parsing
  - Updated SWOT prompt with stricter JSON output rules

- **UX Improvements:**
  - Toast notifications fixed at bottom-right (6 second duration)
  - "No Changes Detected" modal with "Refine Anyway" option
  - Unsaved changes warning modal
  - AI versions start at 1 (version 0 reserved for drafts)

### Corporate Strategy (IE Matrix) Implementation (2026-01-22)
- **Complete Corporate Strategy Workflow:**
  - AI generates scores (1-4) for each SWOT item with rationale
  - User can review and edit scores before confirming
  - Live preview of IFE/EFE scores as user adjusts
  - IFE formula: `1 + 3 × ((Strengths Avg - Weaknesses Avg + 3) / 6)`
  - EFE formula: `1 + 3 × ((Opportunities Avg - Threats Avg + 3) / 6)`
  - Confirmation calculates final scores and determines IE Matrix position
  - "Edit Scores" button allows adjustments after confirmation

- **IE Matrix Visual Component:**
  - 3x3 grid with color-coded zones (Green/Yellow/Red)
  - Selected cell highlighted with ring border and checkmark
  - Axis labels for Internal (IFE) and External (EFE) positions
  - Legend showing zone meanings

- **Corporate Strategy Settings:**
  - Expandable configuration in Global Settings page
  - Editable scoring criteria for Strengths, Weaknesses, Opportunities, Threats (4 levels each)
  - Editable IE Matrix cell definitions (9 cells with zones, variations, mindsets, actions)
  - Customizable AI prompt templates
  - Reset to defaults functionality

- **Strategy Selection Tabbed Interface:**
  - Corporate (active), Competitive, Directional, Capabilities tabs
  - "Coming Soon" state for unreleased strategy types
  - Clean tab navigation with visual indicators

- **Database Schema Updates:**
  - `CorporateStrategyIteration` model expanded with:
    - `strengthScores`, `weaknessScores`, `opportunityScores`, `threatScores` (JSON arrays)
    - `strengthsAvg`, `weaknessesAvg`, `opportunitiesAvg`, `threatsAvg` (Float)
    - `ifeScore`, `efeScore` (Float)
    - `selectedZone`, `selectedVariation` (String)
    - `strategicMindset`, `recommendedActions`, `finalBriefing` (Text)
    - `confirmedAt` (DateTime for workflow state)

- **New API Endpoints:**
  - `POST /api/strategies/corporate/generate` - AI scoring with cache support
  - `POST /api/strategies/corporate/confirm` - Save confirmed scores and calculate result
  - `GET /api/strategies/corporate/[projectId]` - Fetch existing confirmed strategy

- **New Files:**
  - `lib/strategy/corporateStrategyConfig.ts` - Config types, defaults, utility functions
  - `components/strategy/CorporateStrategy.tsx` - Full workflow component
  - `components/strategy/IEMatrixGrid.tsx` - Visual matrix component

### UX Improvements (2026-01-22)
- **Custom Delete Confirmation Modal:**
  - Replaced native browser `confirm()` dialogs with styled modal
  - Warning icon, item name display, red danger button
  - Loading state during deletion
  - Applied to project deletion and file deletion

- **Multiple File Upload:**
  - SWOT analysis now supports selecting multiple files at once
  - Upload progress shows "Uploading 2/5" etc.
  - Individual file removal before upload
  - Batch success/failure summary message

### AI Response Caching & Fresh Regeneration (2026-01-22)
- **AI Response Caching:** Implemented database-backed caching to reduce API calls by 50-80%
  - New `AIResponseCache` table stores responses with SHA-256 hashed input keys
  - 24-hour cache expiration by default
  - Cache invalidates automatically when input content or settings change
  - All 8 AI generation endpoints now use caching (SWOT, Foundation, 4 Strategies, Plans, Objectives)
- **Fresh Regeneration Buttons:** Added "Fresh" / "Fresh Regenerate" buttons to bypass cache
  - SWOT page: "Generate SWOT" + "Fresh Regenerate"
  - Foundation page: "Refine with AI" + "Fresh"
  - Strategy page: "Generate" + "Fresh" for all 4 strategy types
- **Rate Limit Modal Simplification:** Removed unsustainable model switching logic
  - Clean error message with countdown timer
  - Shows "Free Tier Limits" info box
  - Removed fallback model options (both models share same quota)
- **North Star Formatting:** Strengthened bullet format requirements
  - Added explicit correct/wrong examples in AI prompt
  - Updated documentation comment with mandatory formatting rules
  - Ensures consistent output: `- 100 outlets in operation` format
- **Documentation Updates:** Updated README.md with current tech stack and features

### Foundation Rollout & Expert Mode (2026-02-02)

> **Major Feature:** Complete redesign of Foundation phase with dual-mode workflow

**Overview:**
Implemented a comprehensive Expert Mode alongside the existing Copilot Mode for Foundation content generation. Users can now choose between guided questions (Copilot) or bulk interview data upload (Expert).

**New Components:**
- `ModeChoiceScreen.tsx` - Entry point selection between Expert and Copilot modes
- `ExpertModeUpload.tsx` - Drag-drop template upload with parsing preview
- `RefinementChatPanel.tsx` - Per-component AI refinement chat interface
- `FoundationCelebration.tsx` - Completion celebration modal
- `ModeSwitchWarning.tsx` - Warning when switching between modes with existing content
- `EmbeddedChatPanel.tsx` - Always-visible discussion panel (replaced AI Suggestions column)

**New API Endpoints:**
- `GET /api/foundation/template` - Download Excel interview template (5 rows × 22 columns)
- `POST /api/foundation/template/parse` - Parse uploaded Excel template
- `POST /api/foundation/expert/generate` - Generate Foundation from interview data (streaming SSE)
- `POST /api/foundation/refine-component` - Per-component AI refinement (no database save)

**Expert Mode Workflow:**
1. Download Excel template with 20 interview columns (CEO, CFO, COO, etc.)
2. Fill template with client interview responses
3. Upload template → System parses and shows summary
4. Click "Generate Foundation" → AI synthesizes all interviews into cohesive content
5. Review generated content with Expert Mode source banner
6. Use "AI Refine" button per component for further refinement

**Key Features:**
- **Hybrid Support:** Mix Expert + Copilot modes per component
- **Mode Switch Warning:** Preserves content when switching modes
- **Per-Component Refinement:** Chat-based AI refinement with quick action buttons
- **Source Tracking:** Banner shows interview stats when content from Expert Mode
- **Version System:** Auto-save + manual version checkpoints (pre-existing)

**AI Synthesis Prompt:**
- Synthesizes multiple stakeholder perspectives into unified content
- Weights C-suite perspectives appropriately
- Reconciles differences to find common themes
- Preserves organization's unique voice

**Implementation Status:** ✅ All 10 phases complete
- Phase 1-5: Copilot flow, Celebration, Choice screen, Template, Upload/Parse
- Phase 6-10: AI generation, Review UI, Refinement chat, Mode warning, Versioning

### Foundation Page Bug Fixes & Documentation (2026-01-21)
- **Bug Fix:** AI refinement no longer auto-applies to left column on subsequent iterations
- **Bug Fix:** AI suggestions now properly display on right column after refinement
- **Enhancement:** Added explicit `displayedAIVersion` state for predictable version display
- **Enhancement:** Version pills now VIEW AI versions (highlight active) instead of restoring
- **Enhancement:** Right column header shows which AI version is displayed (e.g., "AI Suggestions (v2)")
- **Documentation:** Updated PROJECT_DETAILS.md with comprehensive Foundation page logic
- **Environment:** Changed `VITE_GEMINI_API_KEY` to `GEMINI_API_KEY` (proper Next.js server-side convention)
- **Security:** Removed `.env` from git tracking to protect API keys

### Phase 4: Objectives & Plans APIs (2026-01-19)
- **COMPLETE PHASE 4 IMPLEMENTATION:** Final backend APIs created
- **Tactical Plans API:** Detailed execution plans with initiatives, timelines, resources, and KPIs
- **Corporate Objectives API:** SMART objectives with Balanced Scorecard alignment (Financial, Customer, Internal, Learning & Growth)
- **Settings-Driven Prompts:** All prompts follow zero-hardcoding pattern from previous phases
- **Complete Dependency Chain:** Validates all Phase 3 strategies before generation
- **Large Token Support:** 4096 tokens for comprehensive plans and objectives
- **Retrieval APIs:** GET endpoints for both plans and objectives iterations
- **Comprehensive Documentation:** API_DOCUMENTATION.md updated with Phase 4 endpoints, examples, and curl commands
- **🎉 ALL BACKEND APIS COMPLETE:** 25+ endpoints across 4 strategic planning phases
- Database schema already supported all tables from Phase 0
- Ready for frontend UI implementation

### Phase 3: Strategy Selection APIs (2026-01-19)
- **COMPLETE PHASE 3 IMPLEMENTATION:** All 4 strategy generation APIs created
- **Corporate Strategy API:** IFE/EFE Matrix and IE Matrix positioning
- **Competitive Strategy API:** SWOT Matrix with SO/WO/ST/WT strategies
- **Directional Strategy API:** Direction scoring table and 3-year distribution
- **Core Capabilities API:** Capability gap analysis and development plan
- **Settings-Driven Prompts:** All prompts follow zero-hardcoding pattern from Phase 1/2 fixes
- **Sequential Dependencies:** Each API validates prerequisites before generation
- **Large Token Support:** 4096 tokens for complex analysis (Directional & Capabilities)
- **Strategy Retrieval API:** GET endpoint to fetch all strategy iterations
- **Comprehensive Documentation:** API_DOCUMENTATION.md updated with all endpoints and examples
- Database schema already supported all tables from Phase 0
- Ready for frontend UI implementation

### Strategic Pillars Mode — Sessions 6 & 7 Fixes (2026-02-21)

**Branch:** `claude/strategic-pillars-revamp` | **Commits:** `03580f0`, `5fcc03d`

#### Session 6 — Allocation Step Display + Confirm-to-Tab Sync
- Allocation table in copilot replaced with proper `<table>` layout: rows = pillars, cols = Year 1 / Year 2 / Year 3
- Copilot panel auto-expands to `maximized` (full-width) when showing allocation table
- `PillarsAllocationView` tab rewritten to same table layout
- `handleConfirmAllocation` and `handleConfirmTactics` added to hook — re-dispatch custom events on confirmation so page tab components receive updates regardless of when they mounted

#### Session 7 — 6 Critical Fixes
- **Smooth panel expansion:** `left-[60px]` → `w-[calc(100vw-60px)]` so `transition-all duration-300` produces fluid animated width change
- **Column widths:** Pillar col narrowed (20%), year cols equalized (26.7% each)
- **Year themes as bullets:** Allocation prompt updated to return `string[]` arrays (2-3 bullets/year); `PillarThemesData` interface supports `string | string[]` for backward compat; cache bumped to `pillars-allocate-v5`
- **Allocation discussion chat:** Full chat section added below allocation table in copilot panel — user can discuss/refine 3-year themes before confirming
- **CRITICAL — Allocate/Define tabs permanently locked (bug fix):** `PillarsMainView.handleAllocationUpdate` was checking `detail.allocations` but event fires with `detail.pillarAllocations`. Mount check used `p.yearAllocation`/`p.tactics` but actual saved keys are `p.yearThemes`/`p.year1Tactics`. Both bugs fixed. Allocation + tactics data now lifted to `PillarsMainView` state and passed as `initialData` props to child components
- **Tactics as table:** `PillarsTacticsView` rewritten as flat table (Pillar | Tactic | Measure) with `rowSpan` for pillar names

**Files modified (Session 6+7):**
- `lib/hooks/usePillarsCopilotFlow.ts`
- `components/strategy/StrategyCopilotPanel.tsx`
- `components/strategy/PillarsMainView.tsx`
- `components/strategy/PillarsAllocationView.tsx`
- `components/strategy/PillarsTacticsView.tsx`
- `lib/ai/prompts/strategies/pillars.ts`
- `app/api/strategies/pillars/generate-guided/route.ts`

---

### Version 1.0.3 (2026-01-18)
- **DIAGNOSTIC TOOL:** Added ListModels API diagnostic in Settings to discover available models
- **API FIX:** Updated to gemini-2.5-flash (latest stable model)
- Root cause: Was using outdated model names (1.5 series no longer exists)
- Successfully identified correct model via diagnostic approach
- AI refinement now functional with proper model name

### Version 1.0.2 (2026-01-18)
- **API Model Update:** Changed to gemini-1.5-pro with v1beta API for better compatibility
- Resolved persistent "model not found" errors by using stable v1beta endpoint
- Updated all API documentation to reflect gemini-1.5-pro model

### Version 1.0.1 (2026-01-18)
- **API Model Update:** Changed from gemini-1.5-flash to gemini-pro for better stability
- Fixed "model not found" error with Gemini API
- Added comprehensive PROJECT_DETAILS.md documentation
- Documentation now auto-updated with each change

### Version 1.0.0 (2026-01-18)
- Initial MVP release
- Complete 4-phase strategic planning workflow
- AI-powered content refinement
- Hierarchical settings system
- PWA with offline support
- Responsive design for all devices

---

*This document is automatically updated with each significant project change.*
