/**
 * Directional Strategy Configuration
 *
 * Defines strategy types, categories, and structures for the 4-phase
 * directional strategy process: Identification → Case Building → Scoring → Mapping
 */

// ===========================================
// TYPE DEFINITIONS
// ===========================================

export type StrategyType = 'integration' | 'growth' | 'defensive'

export type StrategyCategory =
  | 'forward_integration'
  | 'backward_integration'
  | 'horizontal_integration'
  | 'market_penetration'
  | 'market_expansion'
  | 'market_development'
  | 'product_development'
  | 'related_diversification'
  | 'unrelated_diversification'
  | 'retrenchment'
  | 'divestiture'
  | 'liquidation'

export type DirectionalPhase = 'identification' | 'case_building' | 'scoring' | 'mapping'

export interface EvidenceSource {
  phase: 'foundation' | 'swot' | 'corporate' | 'competitive'
  type: string // e.g., 'opportunity', 'strength', 'zone_1', 'value_discipline'
  reference: string // The actual text or identifier
  description: string // Human-readable description
}

export interface Direction {
  id: string
  name: string
  description: string
  category: StrategyCategory
  type: StrategyType
  evidence: EvidenceSource[]
  isCustom: boolean // true if manually added by consultant
  status: 'suggested' | 'accepted' | 'rejected'
  isFavorable?: boolean // true if matches corporate strategy zone
  order?: number // for manual reordering
}

export interface EnableFactor {
  id: string
  description: string
  type: 'external' | 'internal'
}

export interface HinderFactor {
  id: string
  description: string
  type: 'external' | 'internal'
}

export interface DirectionCase {
  directionId: string
  initialDescription: string
  enablingFactors: EnableFactor[]
  hinderingFactors: HinderFactor[]
  estimateBudget: string
  estimateROI: string
  // These fields support both string (legacy) and array (new) formats
  majorPrerequisites: string | string[]
  whatIfWeDont: string | string[]
  relevanceToPurpose: string | string[]
  relevanceToAspiration: string | string[]
  relevanceToNorthStar: string | string[]
  relevanceToCompetitiveStrategy: string | string[]
}

export interface DirectionScore {
  directionId: string
  urgency: number // 1-5
  importance: number // 1-5
  ease: number // 1-5
  midWayScore: number // urgency × importance
  finalScore: number // midWayScore × ease
}

export interface YearTactics {
  keyTactics: string[]
  keyTargets: string[]
}

export interface DirectionMapping {
  directionId: string
  years: {
    year1: boolean
    year2: boolean
    year3: boolean
  }
  tactics: {
    year1?: YearTactics
    year2?: YearTactics
    year3?: YearTactics
  }
}

export interface DirectionalStrategyState {
  phase: DirectionalPhase
  directions: Direction[]
  cases: DirectionCase[]
  scores: DirectionScore[]
  mappings: DirectionMapping[]
  completedPhases: DirectionalPhase[]
}

// ===========================================
// STRATEGY CATEGORIES CONFIGURATION
// ===========================================

export interface CategoryInfo {
  id: StrategyCategory
  type: StrategyType
  name: string
  definition: string
  examples: string
}

export const strategyCategories: CategoryInfo[] = [
  // Integration Strategies
  {
    id: 'forward_integration',
    type: 'integration',
    name: 'Forward Integration',
    definition: 'Gaining ownership or increased control over distributors or retailers',
    examples: 'PayPal pushing its service into stores via agreement with Discover card'
  },
  {
    id: 'backward_integration',
    type: 'integration',
    name: 'Backward Integration',
    definition: "Seeking ownership or increased control of a firm's suppliers",
    examples: 'Fancy Motels Inc. acquiring a furniture manufacturer'
  },
  {
    id: 'horizontal_integration',
    type: 'integration',
    name: 'Horizontal Integration',
    definition: 'Seeking ownership or increased control over competitors',
    examples: "Britain's GlaxoSmithKline PLC acquired Human Genome Sciences Inc. for $3 billion"
  },
  // Growth Strategies
  {
    id: 'market_penetration',
    type: 'growth',
    name: 'Market Penetration',
    definition: 'Seeking increased market share for present products or services in present markets through greater marketing efforts',
    examples: 'PepsiCo heavily advertising its new Diet Pepsi special-edition silver cans'
  },
  {
    id: 'market_expansion',
    type: 'growth',
    name: 'Market Expansion',
    definition: 'Introducing present products or services into new geographic areas',
    examples: 'China Petrochemical purchased three Canadian oil companies'
  },
  {
    id: 'market_development',
    type: 'growth',
    name: 'Market Development',
    definition: 'Offering current products or services to a new customer segment',
    examples: 'Nike introducing performance footwear line tailored for senior athletes'
  },
  {
    id: 'product_development',
    type: 'growth',
    name: 'Product Development',
    definition: 'Seeking increased sales by improving present products or services or developing new ones',
    examples: 'General Electric building new composite material jet engines'
  },
  {
    id: 'related_diversification',
    type: 'growth',
    name: 'Related Diversification',
    definition: 'Adding new products and services to new segments or markets but related to our industry',
    examples: "Toys 'R' Us developed a new Wi-Fi tablet computer for children"
  },
  {
    id: 'unrelated_diversification',
    type: 'growth',
    name: 'Unrelated Diversification',
    definition: 'Adding new products and services to new segments or markets but unrelated to our industry',
    examples: 'Retailer IKEA opening a chain of motels in Europe'
  },
  // Defensive Strategies
  {
    id: 'retrenchment',
    type: 'defensive',
    name: 'Retrenchment',
    definition: 'Regrouping through cost and asset reduction to reverse declining sales and profit',
    examples: 'Callaway Golf cut 12% of its workforce; Deutsche Bank AG cut 1,000 jobs'
  },
  {
    id: 'divestiture',
    type: 'defensive',
    name: 'Divestiture',
    definition: 'Selling a division or part of an organization',
    examples: 'Dean Foods sold off its WhiteWave-Alpro organic dairy business'
  },
  {
    id: 'liquidation',
    type: 'defensive',
    name: 'Liquidation',
    definition: "Selling all of a company's assets, in parts, for their tangible worth",
    examples: "Big Sky Farms, one of Canada's biggest hog-producing firms, liquidated"
  }
]

// ===========================================
// IE MATRIX ZONE FAVORABILITY MAPPING
// Based on the Internal-External (IE) Matrix framework
// ===========================================

export type CorporateZone = 'grow_build' | 'hold_maintain' | 'harvest_divest'

/**
 * Maps IE Matrix zones to favorable strategy categories
 * Based on Figure 8-10: The Internal-External (IE) Matrix
 */
export const zoneFavorability: Record<CorporateZone, StrategyCategory[]> = {
  // Cells I, II, IV - Grow and Build
  grow_build: [
    'forward_integration',
    'backward_integration',
    'horizontal_integration',
    'market_penetration',
    'market_expansion',
    'market_development',
    'product_development',
    'related_diversification',
    'unrelated_diversification',
  ],
  // Cells III, V, VII - Hold and Maintain
  hold_maintain: [
    'market_penetration',
    'product_development',
    'related_diversification',
    'unrelated_diversification',
  ],
  // Cells VI, VIII, IX - Harvest or Divest
  harvest_divest: [
    'retrenchment',
    'divestiture',
    'liquidation',
  ],
}

/**
 * Check if a direction category is favorable for a given corporate zone
 */
export function isCategoryFavorable(category: StrategyCategory, zone: CorporateZone | string | null): boolean {
  if (!zone) return false
  const favorableCategories = zoneFavorability[zone as CorporateZone]
  return favorableCategories?.includes(category) ?? false
}

/**
 * Mark directions with favorability based on corporate strategy zone
 */
export function markDirectionsFavorability(
  directions: Direction[],
  corporateZone: CorporateZone | string | null
): Direction[] {
  return directions.map(d => ({
    ...d,
    isFavorable: isCategoryFavorable(d.category, corporateZone),
  }))
}

// ===========================================
// SCORING CONFIGURATION
// ===========================================

export const scoringFactors = {
  urgency: {
    name: 'Urgency',
    description: 'How time-sensitive is this direction?',
    subFactors: [
      'Competition pressure',
      'Market demand',
      'Non-utilized, non-dispensable resources',
      'Time sensitivity of opportunity'
    ]
  },
  importance: {
    name: 'Importance',
    description: 'How significant is this direction strategically?',
    subFactors: [
      'Revenue potential (Market Size)',
      'Strategic fit and alignment',
      'Long-term protection',
      'Brand/Customer impact'
    ]
  },
  ease: {
    name: 'Ease',
    description: 'How feasible is this direction to execute?',
    subFactors: [
      'Resources & tools availability',
      'People capabilities',
      'Operational complexity',
      'Cultural readiness',
      'Financial investment',
      'Time to go-to-market'
    ]
  }
}

// ===========================================
// UTILITY FUNCTIONS
// ===========================================

export function getCategoryInfo(categoryId: StrategyCategory): CategoryInfo | undefined {
  return strategyCategories.find(c => c.id === categoryId)
}

export function getCategoriesByType(type: StrategyType): CategoryInfo[] {
  return strategyCategories.filter(c => c.type === type)
}

export function calculateMidWayScore(urgency: number, importance: number): number {
  return urgency * importance
}

export function calculateFinalScore(urgency: number, importance: number, ease: number): number {
  return urgency * importance * ease
}

export function sortDirectionsByScore(scores: DirectionScore[]): DirectionScore[] {
  return [...scores].sort((a, b) => b.finalScore - a.finalScore)
}

export function getScoreColor(score: number, maxScore: number): string {
  const percentage = score / maxScore
  if (percentage >= 0.7) return 'bg-green-500'
  if (percentage >= 0.4) return 'bg-yellow-500'
  return 'bg-red-500'
}

export function getScoreLabel(score: number): string {
  if (score >= 4) return 'High'
  if (score >= 3) return 'Medium'
  if (score >= 2) return 'Low'
  return 'Very Low'
}

export function generateDirectionId(): string {
  return `dir_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
}

// ===========================================
// PHASE MANAGEMENT
// ===========================================

export const phaseConfig = {
  identification: {
    name: 'Identification',
    description: 'Identify potential strategic directions from previous analyses',
    order: 1
  },
  case_building: {
    name: 'Case Building',
    description: 'Develop comprehensive business cases for each direction',
    order: 2
  },
  scoring: {
    name: 'Scoring',
    description: 'Evaluate and compare directions using Urgency, Importance, and Ease',
    order: 3
  },
  mapping: {
    name: 'Mapping & Estimation',
    description: 'Map directions to timeline with tactics and targets',
    order: 4
  }
}

export function getPhaseOrder(phase: DirectionalPhase): number {
  return phaseConfig[phase].order
}

export function canAccessPhase(
  targetPhase: DirectionalPhase,
  completedPhases: DirectionalPhase[]
): boolean {
  const targetOrder = getPhaseOrder(targetPhase)
  if (targetOrder === 1) return true

  // Check if previous phase is completed
  const previousPhase = Object.entries(phaseConfig).find(
    ([_, config]) => config.order === targetOrder - 1
  )?.[0] as DirectionalPhase | undefined

  return previousPhase ? completedPhases.includes(previousPhase) : false
}

// ===========================================
// AI PROMPT BUILDERS
// ===========================================

export interface ProjectContext {
  companyDescription?: string | null
  industryContext?: string | null
  language?: string | null
  tone?: string | null
}

export interface DirectionPromptSettings {
  generalInstructions?: string
  directionalInstructions?: string
  minDirections?: number
  maxDirections?: number
  includeInternalDirections?: boolean // Include internal optimization/enhancement directions
  projectContext?: ProjectContext // Project-specific context for AI generation
}

export function buildDirectionIdentificationPrompt(
  foundation: any,
  swot: any,
  corporateStrategy: any,
  competitiveStrategy: any,
  settings?: DirectionPromptSettings
): string {
  // Determine strategic posture based on corporate zone
  const corporateZone = corporateStrategy?.selectedZone || ''
  let zoneGuidance = ''

  if (corporateZone === 'grow_build') {
    zoneGuidance = `
**STRATEGIC POSTURE: GROW & BUILD**
Based on IE Matrix positioning, PRIORITIZE these strategy types:
- Integration: Forward, Backward, Horizontal
- Growth: Market Penetration, Market Development, Market Expansion, Product Development
- Consider: Related/Unrelated Diversification if context supports

Other strategy types may be included if strong evidence exists.`
  } else if (corporateZone === 'hold_maintain') {
    zoneGuidance = `
**STRATEGIC POSTURE: HOLD & MAINTAIN**
Based on IE Matrix positioning, PRIORITIZE these strategy types:
- Growth: Market Penetration, Product Development
- Consider: Related/Unrelated Diversification selectively

Other strategy types may be included if strong evidence exists.`
  } else if (corporateZone === 'harvest_divest') {
    zoneGuidance = `
**STRATEGIC POSTURE: HARVEST & DIVEST**
Based on IE Matrix positioning, PRIORITIZE these strategy types:
- Defensive: Retrenchment, Divestiture, Liquidation

Other strategy types may be included if strong evidence exists (e.g., selective market penetration in strongest segments).`
  }

  // Build custom instructions section
  let customInstructions = ''
  if (settings?.generalInstructions) {
    customInstructions += `\n**GENERAL CONSULTANT INSTRUCTIONS:**\n${settings.generalInstructions}\n`
  }
  if (settings?.directionalInstructions) {
    customInstructions += `\n**DIRECTIONAL STRATEGY SPECIFIC INSTRUCTIONS:**\n${settings.directionalInstructions}\n`
  }

  // Build project context section
  let projectContextSection = ''
  if (settings?.projectContext) {
    const ctx = settings.projectContext
    if (ctx.companyDescription || ctx.industryContext) {
      projectContextSection += '\n**PROJECT-SPECIFIC CONTEXT:**\n'
      if (ctx.companyDescription) {
        projectContextSection += `Company Description: ${ctx.companyDescription}\n`
      }
      if (ctx.industryContext) {
        projectContextSection += `Industry Context: ${ctx.industryContext}\n`
      }
    }
    if (ctx.language && ctx.language !== 'English') {
      projectContextSection += `\n**LANGUAGE REQUIREMENT:** Generate all content in ${ctx.language}.\n`
    }
    if (ctx.tone) {
      projectContextSection += `\n**TONE:** Use a ${ctx.tone.toLowerCase()} tone in all generated content.\n`
    }
  }

  // Extract company context for better naming
  const companyContext = foundation?.whoWeAre || foundation?.purpose || 'the company'

  // Get quantity settings with defaults
  const minDirections = settings?.minDirections || 8
  const maxDirections = settings?.maxDirections || 12
  const includeInternal = settings?.includeInternalDirections !== false

  // Build direction scope guidance
  let scopeGuidance = ''
  if (includeInternal) {
    scopeGuidance = `
6. **DIRECTION SCOPE**: Generate BOTH types of directions:
   - **External/Market-facing**: Directions related to market expansion, new products, customer acquisition, competitive positioning
   - **Internal/Operational**: Directions related to process optimization, capability building, operational efficiency, cost reduction`
  } else {
    scopeGuidance = `
6. **DIRECTION SCOPE**: Focus ONLY on EXTERNAL/MARKET-FACING directions:
   - Market expansion, geographic growth
   - New products/services for customers
   - Customer acquisition and market share
   - Competitive positioning and differentiation
   - DO NOT include internal optimization, process improvement, or operational efficiency directions`
  }

  return `You are an expert strategic consultant helping identify potential strategic directions for a company.

**YOUR TASK:** Generate ${minDirections}-${maxDirections} comprehensive strategic directions based on the strategic analyses below.

**CRITICAL REQUIREMENTS:**

1. **QUANTITY**: Generate exactly ${minDirections}-${maxDirections} directions. Not less. Cover multiple strategy types.

2. **NAMING**: Each direction name must be:
   - SPECIFIC to this company (not generic)
   - ACTION-ORIENTED (start with verbs like "Launch", "Expand", "Develop", "Acquire", "Enter", "Optimize")
   - DESCRIPTIVE of WHAT will be done

   GOOD EXAMPLES (action-oriented, specific):
   - "Launch Digital Freight Management Platform" (Logistics - Product Development)
   - "Expand Retail Presence to Southeast Asian Markets" (Retail - Market Expansion)
   - "Acquire Regional Healthcare Clinics Network" (Healthcare - Horizontal Integration)
   - "Develop AI-Powered Customer Service Solution" (Technology - Product Development)
   - "Divest Underperforming Manufacturing Division" (Manufacturing - Divestiture)
   - "Enter B2B Segment with Enterprise Software Suite" (SaaS - Market Development)

   BAD EXAMPLES (too generic):
   - "Market Expansion"
   - "New Product"
   - "Growth Strategy"
   - "Integration"

3. **CATEGORY DIVERSITY**: Ensure directions span multiple categories:
   - Include at least 2-3 from Growth strategies
   - Include 1-2 from Integration strategies (if appropriate)
   - Include 1-2 from Defensive strategies (for optimization/efficiency)

4. **EVIDENCE REQUIRED**: Each direction MUST have 2-4 evidence items linking to the input analyses:
   - Reference specific SWOT items (S1, W2, O3, T4 format)
   - Reference corporate strategy zone and recommendations
   - Reference competitive strategy positioning
   - Reference foundation elements (purpose, aspiration)

5. **DESCRIPTION QUALITY**: Each description should:
   - Be 2-3 sentences
   - Explain the strategic rationale
   - Mention expected outcomes or benefits
${scopeGuidance}
${zoneGuidance}
${customInstructions}
${projectContextSection}

**STRATEGY CATEGORIES (use exact IDs):**

Integration Strategies:
- forward_integration: Control over distributors/retailers (e.g., open company stores, acquire distributors)
- backward_integration: Control over suppliers (e.g., acquire raw material suppliers, vertical integration)
- horizontal_integration: Control over competitors (e.g., acquire competitors, strategic mergers)

Growth Strategies:
- market_penetration: Increase share in CURRENT markets with CURRENT products (e.g., aggressive marketing, pricing)
- market_expansion: Take CURRENT products to NEW geographic areas (e.g., enter new countries/regions)
- market_development: Offer CURRENT products to NEW customer segments (e.g., B2B to B2C, new demographics)
- product_development: Create NEW/improved products for CURRENT markets (e.g., R&D, innovation)
- related_diversification: New products/services in RELATED industries (e.g., logistics company adding warehousing)
- unrelated_diversification: New products/services in UNRELATED industries (e.g., retailer opening hotels)

Defensive Strategies:
- retrenchment: Cost reduction, restructuring, operational efficiency (e.g., layoffs, consolidation)
- divestiture: Sell a division or business unit (e.g., spin off non-core business)
- liquidation: Exit completely, sell all assets (e.g., close failing business line)

===========================================
INPUT DATA FOR ANALYSIS
===========================================

**COMPANY FOUNDATION:**
${JSON.stringify(foundation, null, 2)}

**SWOT ANALYSIS:**
Strengths: ${JSON.stringify(swot?.strengths || [], null, 2)}
Weaknesses: ${JSON.stringify(swot?.weaknesses || [], null, 2)}
Opportunities: ${JSON.stringify(swot?.opportunities || [], null, 2)}
Threats: ${JSON.stringify(swot?.threats || [], null, 2)}

**CORPORATE STRATEGY (IE Matrix):**
- IFE Score: ${corporateStrategy?.ifeScore || 'N/A'}
- EFE Score: ${corporateStrategy?.efeScore || 'N/A'}
- Selected Zone: ${corporateStrategy?.selectedZone || 'N/A'}
- Strategic Mindset: ${corporateStrategy?.strategicMindset || 'N/A'}
- Recommended Actions: ${corporateStrategy?.recommendedActions || 'N/A'}

**COMPETITIVE STRATEGY (Value Disciplines):**
- External Direction: ${competitiveStrategy?.externalDirection || 'N/A'}
- Internal Direction: ${competitiveStrategy?.internalDirection || 'N/A'}
- Is Aligned: ${competitiveStrategy?.isAligned || 'N/A'}
- Alignment Message: ${competitiveStrategy?.alignmentMessage || 'N/A'}

===========================================
OUTPUT FORMAT (JSON ARRAY)
===========================================

Return ONLY a valid JSON array. No additional text or explanation.

[
  {
    "name": "Specific Action-Oriented Direction Name",
    "description": "2-3 sentence description explaining the strategic rationale and expected outcomes.",
    "category": "market_expansion",
    "evidence": [
      {
        "phase": "swot",
        "type": "opportunity",
        "reference": "O1",
        "description": "Brief description of the supporting evidence"
      },
      {
        "phase": "corporate",
        "type": "zone_recommendation",
        "reference": "grow_build",
        "description": "IE Matrix suggests aggressive growth"
      },
      {
        "phase": "competitive",
        "type": "value_discipline",
        "reference": "customer_intimacy",
        "description": "Aligns with customer-focused positioning"
      }
    ]
  }
]

REMEMBER: Generate ${minDirections}-${maxDirections} directions with specific, action-oriented names tied to this company's context.`
}

export function buildCaseBuildingPrompt(
  direction: Direction,
  foundation: any,
  competitiveStrategy: any
): string {
  const evidenceText = direction.evidence && direction.evidence.length > 0
    ? direction.evidence.map(e => e.description).join('; ')
    : 'Not specified'

  return `You are a strategic consultant building a business case for a strategic direction.

**DIRECTION:**
Name: ${direction.name}
Description: ${direction.description || ''}
Category: ${getCategoryInfo(direction.category)?.name || direction.category}
Evidence: ${evidenceText}

**COMPANY FOUNDATION:**
${JSON.stringify(foundation, null, 2)}

**COMPETITIVE STRATEGY:**
${JSON.stringify(competitiveStrategy, null, 2)}

Build a comprehensive business case with:

1. **Enabling Factors** (4 external, 4 internal factors that support this direction)
2. **Hindering Factors** (4 external, 4 internal factors that could obstruct this direction)
3. **Major Prerequisites**: 3-5 bullet points of what must be in place before pursuing this
4. **What if We Don't Do It**: 3-5 bullet points of consequences of not pursuing this direction
5. **Strategy Relevance** (each as 2-3 bullet points):
   - How it relates to Purpose
   - How it relates to Aspiration/Vision
   - How it relates to North Star metrics
   - How it aligns with Competitive Strategy

Return as JSON with arrays for bullet point sections:
{
  "enablingFactors": {
    "external": ["factor1", "factor2", "factor3", "factor4"],
    "internal": ["factor1", "factor2", "factor3", "factor4"]
  },
  "hinderingFactors": {
    "external": ["factor1", "factor2", "factor3", "factor4"],
    "internal": ["factor1", "factor2", "factor3", "factor4"]
  },
  "majorPrerequisites": ["prerequisite 1", "prerequisite 2", "prerequisite 3"],
  "whatIfWeDont": ["consequence 1", "consequence 2", "consequence 3"],
  "relevanceToPurpose": ["point 1", "point 2"],
  "relevanceToAspiration": ["point 1", "point 2"],
  "relevanceToNorthStar": ["point 1", "point 2"],
  "relevanceToCompetitiveStrategy": ["point 1", "point 2"]
}`
}

/**
 * Build prompt for generating business cases for ALL directions at once
 */
export function buildBatchCaseBuildingPrompt(
  directions: Direction[],
  foundation: any,
  competitiveStrategy: any
): string {
  const directionsList = directions.map((d, i) => {
    const evidenceText = d.evidence && d.evidence.length > 0
      ? d.evidence.map(e => e.description).join('; ')
      : 'Not specified'
    return `
${i + 1}. **${d.name}** (ID: ${d.id})
   Category: ${getCategoryInfo(d.category)?.name || d.category}
   Description: ${d.description || ''}
   Evidence: ${evidenceText}`
  }).join('\n')

  return `You are a strategic consultant building business cases for multiple strategic directions.

**DIRECTIONS TO ANALYZE:**
${directionsList}

**COMPANY FOUNDATION:**
${JSON.stringify(foundation, null, 2)}

**COMPETITIVE STRATEGY:**
${JSON.stringify(competitiveStrategy, null, 2)}

For EACH direction, build a comprehensive business case with:

1. **Enabling Factors** (4 external, 4 internal factors that support this direction)
2. **Hindering Factors** (4 external, 4 internal factors that could obstruct this direction)
3. **Major Prerequisites**: 3-5 bullet points of what must be in place before pursuing this
4. **What if We Don't Do It**: 3-5 bullet points of consequences of not pursuing this direction
5. **Strategy Relevance** (each as 2-3 bullet points):
   - How it relates to Purpose
   - How it relates to Aspiration/Vision
   - How it relates to North Star metrics
   - How it aligns with Competitive Strategy

Return as JSON array - one object per direction, using the direction ID as key:
[
  {
    "directionId": "dir_xxx",
    "enablingFactors": {
      "external": ["factor1", "factor2", "factor3", "factor4"],
      "internal": ["factor1", "factor2", "factor3", "factor4"]
    },
    "hinderingFactors": {
      "external": ["factor1", "factor2", "factor3", "factor4"],
      "internal": ["factor1", "factor2", "factor3", "factor4"]
    },
    "majorPrerequisites": ["prerequisite 1", "prerequisite 2", "prerequisite 3"],
    "whatIfWeDont": ["consequence 1", "consequence 2", "consequence 3"],
    "relevanceToPurpose": ["point 1", "point 2"],
    "relevanceToAspiration": ["point 1", "point 2"],
    "relevanceToNorthStar": ["point 1", "point 2"],
    "relevanceToCompetitiveStrategy": ["point 1", "point 2"]
  }
]

Generate cases for ALL ${directions.length} directions.`
}

/**
 * Direction Theme type definition
 * Each direction is assigned one of these 5 themes based on its nature
 */
export type DirectionTheme = 'Exploration' | 'Foundation' | 'Growth' | 'Consolidation' | 'Optimization'

/**
 * Direction Theme definitions with descriptions
 */
export const directionThemeDefinitions: Record<DirectionTheme, { description: string; tacticsNature: string; targetsNature: string }> = {
  Exploration: {
    description: 'Research, feasibility, pilot programs, proof of concept',
    tacticsNature: 'Exploratory, experimental, learning-focused',
    targetsNature: 'Learning milestones, validation metrics, go/no-go decisions',
  },
  Foundation: {
    description: 'Establish core capabilities, initial implementation, early wins',
    tacticsNature: 'Implementation-focused, capability-building, foundational',
    targetsNature: 'Implementation milestones, adoption metrics, capability readiness',
  },
  Growth: {
    description: 'Scale operations, expand reach, increase capacity',
    tacticsNature: 'Scaling-focused, expansion-oriented, aggressive',
    targetsNature: 'Growth metrics, market share, revenue targets, capacity utilization',
  },
  Consolidation: {
    description: 'Solidify gains, optimize efficiency, ensure sustainability',
    tacticsNature: 'Efficiency-focused, defensive, sustainability-oriented',
    targetsNature: 'Efficiency metrics, retention rates, margin improvement, stability indicators',
  },
  Optimization: {
    description: 'Fine-tune performance, continuous improvement, maintain leadership',
    tacticsNature: 'Refinement-focused, excellence-driven, innovation-oriented',
    targetsNature: 'Performance benchmarks, efficiency ratios, quality scores, innovation metrics',
  },
}

/**
 * Build tactics prompt for a direction with its assigned theme
 * @param direction - The strategic direction
 * @param directionCase - The business case for the direction
 * @param year - Which year (1, 2, or 3) this is for
 * @param directionTheme - The theme assigned to THIS DIRECTION (not the year)
 */
export function buildTacticsPrompt(
  direction: Direction,
  directionCase: DirectionCase,
  year: 1 | 2 | 3,
  directionTheme?: DirectionTheme
): string {
  // Default theme based on direction category if not provided
  const defaultTheme: DirectionTheme = directionTheme || 'Foundation'
  const themeInfo = directionThemeDefinitions[defaultTheme]

  return `You are a strategic consultant developing tactics and targets for a strategic direction.

**DIRECTION:**
Name: ${direction.name}
Description: ${direction.description}

**BUSINESS CASE:**
${JSON.stringify(directionCase, null, 2)}

**YEAR:** ${year} of 3

**DIRECTION THEME: ${defaultTheme}**
${themeInfo.description}

Generate specific, actionable tactics and measurable targets for Year ${year} that align with this direction's "${defaultTheme}" theme.

**Theme Guidance:**
- Tactics Nature: ${themeInfo.tacticsNature}
- Targets Nature: ${themeInfo.targetsNature}

**Theme-Specific Considerations:**
${defaultTheme === 'Exploration' ? `- Focus on research, testing, and validation activities
- Tactics should be low-risk, high-learning
- Targets should measure insights gained and decisions enabled` : ''}
${defaultTheme === 'Foundation' ? `- Focus on building core capabilities and infrastructure
- Tactics should establish essential processes and systems
- Targets should measure readiness and initial adoption` : ''}
${defaultTheme === 'Growth' ? `- Focus on scaling and expansion activities
- Tactics should drive market penetration and capacity increase
- Targets should measure growth metrics (revenue, market share, volume)` : ''}
${defaultTheme === 'Consolidation' ? `- Focus on efficiency and sustainability
- Tactics should strengthen position and optimize operations
- Targets should measure efficiency gains and retention` : ''}
${defaultTheme === 'Optimization' ? `- Focus on performance refinement and excellence
- Tactics should drive continuous improvement
- Targets should measure performance benchmarks and quality` : ''}

Return as JSON:
{
  "keyTactics": [
    "Specific tactic 1 aligned with ${defaultTheme} theme",
    "Specific tactic 2 aligned with ${defaultTheme} theme",
    "Specific tactic 3 aligned with ${defaultTheme} theme"
  ],
  "keyTargets": [
    "Measurable target 1 (${themeInfo.targetsNature.split(',')[0].trim()})",
    "Measurable target 2",
    "Measurable target 3"
  ]
}`
}
