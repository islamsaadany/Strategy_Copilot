# Strategic Planning App

A web application designed for Forefront Consulting to guide consultants through the strategic planning process with AI-powered assistance.

## Features

### Phase 1: Strategic Foundation
Define your organization's core identity:
- **"Who We Are" Statement** - Company identity and unique market position
- **Purpose of Existence** - Core drive beyond profit
- **Winning Aspiration** - Visionary description of future success
- **North Star** - Key success metrics (bullet point format)
- **Core Values** - Culture manifesto with behavioral examples

### Phase 2: Situational Analysis
- **Compact Document Management** - Upload dropdown in the header for streamlined file management
- **Multi-Format Support** - PDF, Excel, and Word document uploads
- **AI-Powered SWOT Generation** - Generate comprehensive SWOT analysis from uploaded documents
- **Department-Level Analysis** - SWOT analysis organized by departments with detailed items
- **Evidence-Based Analysis** - Each SWOT item includes evidence citations from source documents
- **Excel Export** - Download SWOT analysis as formatted Excel file
- **Vercel Blob Storage** - Cloud file storage with local fallback for development

### Phase 3: Strategy Selection

#### Corporate Strategy (2 Subtabs)
**Scoring Tab:**
- **IFE Matrix** - Internal Factor Evaluation with weighted scoring
- **EFE Matrix** - External Factor Evaluation with weighted scoring
- **IE Matrix Positioning** - Automatic quadrant calculation based on IFE/EFE scores
- **Committee Scoring** - Customizable scoring templates for team-based evaluation
- **Score Locking** - Confirm scores before viewing results

**Results Tab:**
- **Strategy Recommendations** - AI-generated corporate strategy based on IE Matrix position
- **Tagline & Focus Areas** - Clear strategic direction with supporting focus areas
- **Regeneration Options** - Fresh regenerate to get alternative recommendations

#### Competitive Strategy (3 Subtabs)
**Assessment Tab:**
- **Porter's Value Disciplines** - Operational Excellence, Product Leadership, Customer Intimacy
- **Weighted Scoring System** - Evaluate each discipline with multiple criteria
- **Automated Discipline Selection** - Highest scoring discipline becomes primary strategy

**Results Tab:**
- **Value Proposition Analysis** - AI-generated value proposition based on assessment
- **Strategic Recommendations** - Detailed recommendations for chosen discipline
- **Customer Value Focus** - How the strategy delivers customer value

**Strategic Outcome Tab:**
- **Value Proposition Canvas** - Visual canvas showing key value elements
- **5 Pillars Structure** - Products/Services, Pain Relievers, Gain Creators, Customer Jobs, Customer Outcomes
- **AI-Generated Content** - Comprehensive value proposition canvas generation
- **Editable Pillars** - Customize each pillar after generation

#### Directional Strategy (4-Phase Workflow)
**Phase 1: Direction Selection**
- **5 Strategic Directions** - Growth, Stability, Contraction, Combination, Transformation
- **Multi-Select Support** - Choose multiple directions for combination strategies

**Phase 2: Variant Selection**
- **Direction-Specific Variants** - Sub-strategies for each direction
- **Detailed Descriptions** - Clear explanation of each variant

**Phase 3: Scoring**
- **Rating System** - Score each selected variant on key criteria
- **Committee Templates** - Team-based scoring with customizable criteria

**Phase 4: Year Distribution**
- **Multi-Year Planning** - Distribute strategies across planning horizon
- **Strategy Activation Timeline** - Visual representation of strategy rollout

#### Core Capabilities (Coming Soon)
- Required capabilities analysis
- Gap identification and development planning

### Phase 4: Objectives & Plans
- **Corporate Objectives** - AI-generated objectives aligned with strategy
- **Tactical Plans** - Detailed action plans for implementation

### AI Features
- **Google Gemini Integration** - Powered by Gemini 2.5 Flash
- **Response Caching** - Cached responses reduce API calls (24-hour cache)
- **Fresh Regeneration** - Bypass cache when new perspective is needed
- **Rate Limit Handling** - User-friendly error messages with retry guidance
- **Project-Specific Settings** - Configure AI behavior per project via Settings
- **Customizable Instructions** - Tailor AI prompts for specific consulting needs

### UI/UX Features
- **Sticky Headers** - Persistent navigation across all pages while scrolling
- **Nested Tab Navigation** - Clear hierarchy with main tabs and subtabs
- **Disabled State Management** - Progressive disclosure based on completion status
- **Responsive Design** - Optimized for desktop and tablet views
- **Loading States** - Smooth transitions with loading indicators

## Tech Stack

- **Framework**: Next.js 16 with App Router
- **Language**: TypeScript
- **Database**: PostgreSQL (via Prisma ORM)
- **Styling**: Tailwind CSS
- **AI**: Google Gemini API
- **File Storage**: Vercel Blob (with local fallback)
- **File Processing**: PDF, Excel, and Word document extraction
- **Deployment**: Vercel

## Getting Started

### Prerequisites
- Node.js 18+
- PostgreSQL database (or use Neon/Supabase)

### Environment Variables

```env
DATABASE_URL=your_postgresql_connection_string
DIRECT_URL=your_postgresql_direct_connection_string
GEMINI_API_KEY=your_gemini_api_key
BLOB_READ_WRITE_TOKEN=your_vercel_blob_token  # Optional, for cloud file storage
```

### Installation

```bash
# Install dependencies
npm install

# Generate Prisma client and push schema
npx prisma generate
npx prisma db push

# Run development server
npm run dev

# Build for production
npm run build
```

## Output Formatting Standards

To ensure consistency across all consultants, the following formats are enforced:

### North Star Format
Must be bullet points with measurable metrics:
```
- 100 outlets in operation
- 1 million orders fulfilled annually
- Maintain 85%+ customer retention rate
```

### Core Values Format
Each value with behavioral examples:
```
Value 1: Radical Transparency
- Share progress in public channels daily
- Give direct feedback within 24 hours

Value 2: Relentless Ownership
- Own problems until fully resolved
- Flag potential delays proactively
```

## API Caching

The application implements response caching to reduce API calls:

- **Cache Duration**: 24 hours
- **Cache Key**: SHA-256 hash of input content + settings
- **Skip Cache**: Use "Fresh Regenerate" buttons to bypass cache
- **Automatic Invalidation**: Cache invalidates when input content changes

## Project Structure

```
/app                    # Next.js App Router pages
  /api                  # API routes
    /projects           # Project CRUD operations
    /strategies         # Strategy generation endpoints
    /swot               # SWOT analysis endpoints
/components             # React components
  /phases               # Phase-specific page components
    /foundation         # Strategic Foundation page
    /analysis           # Situational Analysis page
    /strategy           # Strategy Selection page
  /strategy             # Strategy tab components
    /CorporateStrategy  # Corporate strategy with scoring/results
    /CompetitiveStrategy # Competitive strategy with 3 tabs
    /DirectionalStrategy # Directional strategy 4-phase workflow
  /ui                   # Reusable UI components
  /layout               # Layout components
/lib
  /ai                   # AI utilities (Gemini, caching, prompts)
  /db                   # Database client
  /utils                # Utility functions
/prisma                 # Database schema
```

## Strategy Framework Overview

```
Strategic Foundation → Situational Analysis → Strategy Selection → Objectives & Plans
       ↓                       ↓                      ↓                    ↓
   Identity             SWOT Analysis         Corporate (IE Matrix)    Goals
   Purpose              Department Focus      Competitive (Value)      Actions
   Aspirations          Evidence-Based        Directional (Timeline)   KPIs
   Values               Export Options        Capabilities (Gaps)      Plans
```

## License

Proprietary - Forefront Consulting
