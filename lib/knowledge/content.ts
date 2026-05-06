/**
 * CENTRALIZED KNOWLEDGE HUB CONTENT
 * ==================================
 *
 * This file serves as the SINGLE SOURCE OF TRUTH for all Knowledge Hub content.
 * Both the KB pages and the Help Panel consume content from this file.
 *
 * Structure:
 * - Each phase has a summary (for Help Panel) and full content (for KB page)
 * - Analysis phase breaks down into: General SWOT, Departmental SWOT, Micro, Macro
 *
 * To update KB content: Edit this file. Changes will reflect in both places.
 */

export interface KnowledgeSection {
  id: string
  title: string
  icon: string
  summary: string
  keyPoints: string[]
  dosAndDonts?: {
    dos: string[]
    donts: string[]
  }
}

export interface PhaseKnowledge {
  id: string
  title: string
  subtitle: string
  description: string
  color: string
  icon: string
  sections: KnowledgeSection[]
}

// ============================================
// PHASE 1: FOUNDATION
// ============================================
export const foundationKnowledge: PhaseKnowledge = {
  id: 'foundation',
  title: 'Strategic Foundation',
  subtitle: 'Define Your Identity',
  description: 'The Strategic Foundation phase establishes the core identity and direction of your organization. These elements define who you are, why you exist, and what success looks like.',
  color: 'indigo',
  icon: '🏛️',
  sections: [
    {
      id: 'who-we-are',
      title: 'Who We Are',
      icon: '🎯',
      summary: 'A raw, honest statement of organizational identity - what the company actually does and who it serves. Not marketing language.',
      keyPoints: [
        'Answer the 7-question framework: What, How, Where, Who, Why different, Why trusted, Why chosen',
        'Use raw, internal language - not marketing speak',
        'Be specific about your actual business model',
        'Include what makes you genuinely different',
      ],
      dosAndDonts: {
        dos: [
          'Be brutally honest about what you actually do',
          'Include specific details (geography, customer types)',
          'Explain your real competitive advantages',
        ],
        donts: [
          'Use marketing slogans or aspirational language',
          'Be vague or generic',
          'Copy competitor descriptions',
        ],
      },
    },
    {
      id: 'purpose',
      title: 'Purpose of Existence',
      icon: '💡',
      summary: 'The deeper reason your organization exists beyond making money. The positive impact you create for stakeholders.',
      keyPoints: [
        'Goes beyond profit - the "why" behind your work',
        'Should inspire and motivate employees',
        'Connects to broader societal value',
        'Must be authentic and believable',
      ],
      dosAndDonts: {
        dos: [
          'Connect to real impact you create',
          'Make it meaningful to employees',
          'Be specific to your industry/context',
        ],
        donts: [
          'Use generic purpose statements',
          'Make it too lofty or unbelievable',
          'Focus only on shareholder value',
        ],
      },
    },
    {
      id: 'winning-aspiration',
      title: 'Winning Aspiration',
      icon: '🏆',
      summary: 'A vivid description of what winning looks like for your organization. Your ambitious vision of success.',
      keyPoints: [
        'Describes the future state when you succeed',
        'Should be ambitious but achievable',
        'Creates a clear picture everyone can rally behind',
        'Typically 5-10 year horizon',
      ],
      dosAndDonts: {
        dos: [
          'Be specific and measurable',
          'Make it inspiring and ambitious',
          'Ensure it differentiates you',
        ],
        donts: [
          'Be vague ("be the best")',
          'Set impossible goals',
          'Copy competitors\' visions',
        ],
      },
    },
    {
      id: 'north-star',
      title: 'North Star Metric',
      icon: '⭐',
      summary: 'The single most important metric that indicates whether your strategy is working. Guides all decisions.',
      keyPoints: [
        'One primary metric (with 2-3 supporting metrics)',
        'Directly tied to customer value',
        'Leading indicator of success',
        'Everyone in the company can influence it',
      ],
      dosAndDonts: {
        dos: [
          'Choose a metric that reflects customer value',
          'Ensure it can be measured regularly',
          'Make it actionable for teams',
        ],
        donts: [
          'Pick vanity metrics',
          'Choose lagging indicators only',
          'Have multiple "north stars"',
        ],
      },
    },
    {
      id: 'core-values',
      title: 'Core Values',
      icon: '💎',
      summary: 'The non-negotiable principles that guide behavior and decision-making. What you stand for.',
      keyPoints: [
        '4-6 core values maximum',
        'Each with specific behaviors that demonstrate it',
        'Used in hiring, firing, and promotion decisions',
        'Must be authentic to your culture',
      ],
      dosAndDonts: {
        dos: [
          'Define specific behaviors for each value',
          'Use values in real decisions',
          'Make them memorable',
        ],
        donts: [
          'List generic values (integrity, excellence)',
          'Have values you don\'t actually follow',
          'Have too many values (>6)',
        ],
      },
    },
  ],
}

// ============================================
// PHASE 2: ANALYSIS
// ============================================
export const analysisKnowledge: PhaseKnowledge = {
  id: 'analysis',
  title: 'Situational Analysis',
  subtitle: 'Understand Your Position',
  description: 'The Situational Analysis phase provides a comprehensive assessment of your organization\'s current position through SWOT analysis, competitive environment analysis (Porter\'s 5 Forces), and macro environment analysis (DESTEP).',
  color: 'emerald',
  icon: '🔍',
  sections: [
    {
      id: 'general-swot',
      title: 'General SWOT Analysis',
      icon: '📊',
      summary: 'Organization-wide assessment of internal Strengths & Weaknesses, and external Opportunities & Threats. Foundation for all strategic decisions.',
      keyPoints: [
        '5-7 items per SWOT category (no more, no less)',
        'All items must cite evidence from documents',
        'Internal factors (S/W) are within your control',
        'External factors (O/T) are market/environment driven',
        'Each item needs: Title, Description, Evidence',
      ],
      dosAndDonts: {
        dos: [
          'Be specific with concrete examples',
          'Support each item with evidence',
          'Validate external factors with market data',
        ],
        donts: [
          'Use vague descriptions',
          'List aspirations as strengths',
          'Confuse internal and external factors',
        ],
      },
    },
    {
      id: 'department-swot',
      title: 'Department-Level SWOT',
      icon: '🏬',
      summary: 'Drill-down analysis of Strengths & Weaknesses for each functional area. Provides granular insight for capability building.',
      keyPoints: [
        'Focus on internal factors only (S/W)',
        'Cover all key departments',
        'Get input from department leaders',
        'Look for cross-department patterns',
        'Weaknesses feed into Core Capabilities identification',
      ],
      dosAndDonts: {
        dos: [
          'Be consistent across departments',
          'Validate with department members',
          'Connect to strategic implications',
        ],
        donts: [
          'Let departments self-assess without validation',
          'Compare departments to each other',
          'Skip departments that seem "fine"',
        ],
      },
    },
    {
      id: 'micro-analysis',
      title: 'Micro Analysis (Porter\'s 5 Forces)',
      icon: '🔬',
      summary: 'Competitive environment analysis using Porter\'s 5 Forces framework. Helps understand competition intensity and profit potential.',
      keyPoints: [
        '5 Forces: Rivalry, New Entrants, Substitutes, Supplier Power, Buyer Power',
        '2-4 factors per force',
        'Impact levels: High, Medium, Low',
        'Include evidence for each factor',
        'Overall assessment synthesizes all forces',
      ],
      dosAndDonts: {
        dos: [
          'Base analysis on actual competitive data',
          'Be specific about industry dynamics',
          'Assess forces independently, then interactions',
        ],
        donts: [
          'Use generic factors for any industry',
          'Ignore "obvious" or "stable" forces',
          'Skip overall synthesis',
        ],
      },
    },
    {
      id: 'macro-analysis',
      title: 'Macro Analysis (DESTEP)',
      icon: '🌍',
      summary: 'Macro environment analysis using DESTEP framework. Identifies broad external factors that influence strategic context.',
      keyPoints: [
        '6 Categories: Demographic, Economic, Social, Technological, Environmental, Political',
        '2-4 factors per category',
        'Trend direction: Increasing, Stable, Decreasing',
        'Timeframe: Short (1-2yr), Medium (3-5yr), Long (5+yr)',
        'Feeds into SWOT Opportunities and Threats',
      ],
      dosAndDonts: {
        dos: [
          'Research with industry-specific data',
          'Include both opportunities and threats',
          'Consider category interactions',
        ],
        donts: [
          'List every possible factor',
          'Ignore long-term trends',
          'Treat all factors equally',
        ],
      },
    },
  ],
}

// ============================================
// PHASE 3: STRATEGY - CORPORATE
// ============================================
export const corporateStrategyKnowledge: PhaseKnowledge = {
  id: 'corporate-strategy',
  title: 'Corporate Strategy',
  subtitle: 'IFE/EFE & IE Matrix',
  description: 'Corporate Strategy uses the Internal Factor Evaluation (IFE) and External Factor Evaluation (EFE) matrices to calculate your strategic position on the IE Matrix.',
  color: 'blue',
  icon: '📈',
  sections: [
    {
      id: 'ife-efe',
      title: 'IFE/EFE Scoring',
      icon: '🎯',
      summary: 'Score each SWOT item (1-4) based on its significance. Scores determine IFE (internal) and EFE (external) totals.',
      keyPoints: [
        'Strengths: 4=Critical, 3=Strong, 2=Relevant, 1=Moderate',
        'Weaknesses: 4=Critical weakness, 3=Significant, 2=Notable, 1=Minor',
        'Opportunities: 4=Major, 3=Significant, 2=Moderate, 1=Limited',
        'Threats: 4=Severe, 3=Significant, 2=Moderate, 1=Minor',
        'IFE/EFE scores range from 1.0 to 4.0',
      ],
      dosAndDonts: {
        dos: [
          'Score based on strategic significance',
          'Be consistent across items',
          'Consider business impact',
        ],
        donts: [
          'Score everything as 4',
          'Ignore scoring criteria',
          'Let bias affect ratings',
        ],
      },
    },
    {
      id: 'ie-matrix',
      title: 'IE Matrix Position',
      icon: '📊',
      summary: 'The IE Matrix plots IFE (x-axis) against EFE (y-axis) to determine strategic position and recommended actions.',
      keyPoints: [
        '9-cell matrix with 3 zones: Grow & Build, Hold & Maintain, Harvest & Divest',
        'Green Zone (I, II, IV): Grow & Build - aggressive strategies',
        'Yellow Zone (III, V, VII): Hold & Maintain - selective strategies',
        'Red Zone (VI, VIII, IX): Harvest & Divest - defensive strategies',
        'Position determines strategic mindset for Phase 3',
      ],
      dosAndDonts: {
        dos: [
          'Accept the matrix position objectively',
          'Align strategies with zone recommendations',
          'Use position as input, not absolute rule',
        ],
        donts: [
          'Ignore uncomfortable positions',
          'Override matrix with wishful thinking',
          'Use matrix in isolation',
        ],
      },
    },
  ],
}

// ============================================
// PHASE 3: STRATEGY - COMPETITIVE
// ============================================
export const competitiveStrategyKnowledge: PhaseKnowledge = {
  id: 'competitive-strategy',
  title: 'Competitive Strategy',
  subtitle: 'Value Disciplines & SWOT Matrix',
  description: 'Competitive Strategy selects your primary value discipline and generates strategic initiatives from the SWOT Matrix.',
  color: 'purple',
  icon: '⚔️',
  sections: [
    {
      id: 'value-disciplines',
      title: 'Value Disciplines',
      icon: '🎯',
      summary: 'Choose ONE primary competitive focus: Best Total Cost (BTC), Best Total Solution (BTS), or Best Product (BP).',
      keyPoints: [
        'Best Total Cost: Lowest total cost of ownership, operational excellence',
        'Best Total Solution: Customer intimacy, tailored solutions, relationships',
        'Best Product: Innovation, superior features, product leadership',
        'One discipline primary, others at "industry standard"',
        'Informs capability priorities and resource allocation',
      ],
      dosAndDonts: {
        dos: [
          'Commit to ONE primary discipline',
          'Align operations with chosen discipline',
          'Maintain minimum standards on others',
        ],
        donts: [
          'Try to be best at everything',
          'Change discipline frequently',
          'Ignore competitive reality',
        ],
      },
    },
    {
      id: 'swot-matrix',
      title: 'SWOT Matrix Strategies',
      icon: '📋',
      summary: 'Generate strategic initiatives by combining SWOT elements: SO, WO, ST, WT strategies.',
      keyPoints: [
        'SO: Use Strengths to capture Opportunities',
        'WO: Overcome Weaknesses to pursue Opportunities',
        'ST: Use Strengths to mitigate Threats',
        'WT: Defensive strategies addressing Weaknesses and Threats',
        'Each strategy links to specific SWOT items',
      ],
      dosAndDonts: {
        dos: [
          'Create strategies for all four quadrants',
          'Link strategies to specific SWOT items',
          'Prioritize based on IE Matrix position',
        ],
        donts: [
          'Generate strategies in isolation',
          'Ignore WT (defensive) strategies',
          'Create too many strategies',
        ],
      },
    },
  ],
}

// ============================================
// PHASE 3: STRATEGY - DIRECTIONAL
// ============================================
export const directionalStrategyKnowledge: PhaseKnowledge = {
  id: 'directional-strategy',
  title: 'Directional Strategy',
  subtitle: 'Strategic Directions & Priorities',
  description: 'Directional Strategy creates, scores, and prioritizes strategic directions across a 3-year horizon.',
  color: 'green',
  icon: '🧭',
  sections: [
    {
      id: 'direction-cases',
      title: 'Strategic Directions',
      icon: '📍',
      summary: 'Build cases for potential strategic directions based on SWOT strategies and competitive analysis.',
      keyPoints: [
        '12 categories: Forward/Backward/Horizontal Integration, Market Penetration/Development, Product Development, Related/Unrelated Diversification, Retrenchment, Divestiture, Liquidation',
        'Each direction has a clear rationale',
        'Linked to SWOT Matrix strategies',
        'Consider IE Matrix position',
      ],
      dosAndDonts: {
        dos: [
          'Consider multiple direction options',
          'Link to SWOT and competitive analysis',
          'Be realistic about capabilities',
        ],
        donts: [
          'Limit to one direction only',
          'Ignore defensive options',
          'Pursue directions without rationale',
        ],
      },
    },
    {
      id: 'scoring',
      title: 'Direction Scoring',
      icon: '📊',
      summary: 'Score each direction on Urgency, Importance, and Ease. Formula: Urgency × Importance × Ease.',
      keyPoints: [
        'Urgency: Time pressure (5 sub-factors)',
        'Importance: Strategic significance (5 sub-factors)',
        'Ease: Implementation feasibility (5 sub-factors)',
        'Score 1-5 for each sub-factor',
        'Final score = Urgency × Importance × Ease',
      ],
      dosAndDonts: {
        dos: [
          'Score objectively with evidence',
          'Use all 15 sub-factors',
          'Involve multiple perspectives',
        ],
        donts: [
          'Score based on preference',
          'Skip sub-factors',
          'Manipulate scores for desired outcome',
        ],
      },
    },
    {
      id: 'year-distribution',
      title: '3-Year Distribution',
      icon: '📅',
      summary: 'Distribute prioritized directions across Years 1, 2, and 3 based on scores and dependencies.',
      keyPoints: [
        'Year 1: Highest priority and quickest wins',
        'Year 2: Build on Year 1, medium-term initiatives',
        'Year 3: Long-term transformation, prepare for future',
        'Consider dependencies between directions',
        'Balance workload across years',
      ],
      dosAndDonts: {
        dos: [
          'Front-load highest impact directions',
          'Consider resource constraints',
          'Plan for dependencies',
        ],
        donts: [
          'Overload Year 1',
          'Ignore sequencing needs',
          'Push everything to Year 3',
        ],
      },
    },
  ],
}

// ============================================
// PHASE 3: STRATEGY - CAPABILITIES
// ============================================
export const capabilitiesKnowledge: PhaseKnowledge = {
  id: 'capabilities',
  title: 'Core Capabilities',
  subtitle: 'Internal Strategy',
  description: 'Core Capabilities identifies the organizational capabilities needed to execute your strategy. Choose between reactive (gap-closing) or proactive (transformation) approaches.',
  color: 'orange',
  icon: '🔧',
  sections: [
    {
      id: 'options',
      title: 'Capability Options',
      icon: '🎯',
      summary: 'Three approaches: Core Capabilities (reactive), Internal Pillars (proactive), or Cross-Cutting Enablers (support layer).',
      keyPoints: [
        'Option 1 - Core Capabilities: REACTIVE, gap-closing enablers',
        'Option 2 - Internal Pillars: PROACTIVE, transformation initiatives',
        'Option 3 - Cross-Cutting Enablers: Support layer for multiple initiatives',
        '3-5 items recommended (typically 4)',
        '6 Categories: Technology, People, Operations, Culture, Finance, Market',
      ],
      dosAndDonts: {
        dos: [
          'Choose approach based on strategic needs',
          'Be clear about reactive vs proactive',
          'Limit to 3-5 capabilities',
        ],
        donts: [
          'Mix reactive and proactive without clarity',
          'Create too many capabilities',
          'Ignore capability dependencies',
        ],
      },
    },
    {
      id: 'structure',
      title: 'Capability Structure',
      icon: '📋',
      summary: 'Each capability has 7 elements: Name, Description, Category, Key Measures, Key Tactics, Owner, Rationale.',
      keyPoints: [
        'Name: 3-5 words, balanced specificity',
        'Description: What and why',
        'Category: One of 6 unified categories',
        'Key Measures: Year 1 success metrics',
        'Key Tactics: Year 1 development actions',
        'Owner: Accountable function',
        'Rationale: Strategic link to inputs',
      ],
      dosAndDonts: {
        dos: [
          'Be specific in naming',
          'Define clear measures',
          'Assign single owner',
        ],
        donts: [
          'Use generic names',
          'Skip rationale',
          'Have shared ownership',
        ],
      },
    },
  ],
}

// ============================================
// PHASE 4: PLANS
// ============================================
export const plansKnowledge: PhaseKnowledge = {
  id: 'plans',
  title: 'Objectives & Plans',
  subtitle: 'Execution Roadmap',
  description: 'Phase 4 translates strategies into actionable execution plans with measurable objectives and tactical initiatives.',
  color: 'rose',
  icon: '📋',
  sections: [
    {
      id: 'objectives',
      title: 'Corporate Objectives',
      icon: '🎯',
      summary: 'SMART objectives using Balanced Scorecard framework: Financial, Customer, Internal Process, Learning & Growth.',
      keyPoints: [
        'Balanced across 4 perspectives',
        'SMART: Specific, Measurable, Achievable, Relevant, Time-bound',
        'Each objective has multiple KPIs',
        'KPIs have baseline, target, and measurement method',
        'Clear ownership per objective',
      ],
      dosAndDonts: {
        dos: [
          'Balance across all 4 perspectives',
          'Set realistic targets',
          'Define clear measurement methods',
        ],
        donts: [
          'Focus only on financial objectives',
          'Set unmeasurable goals',
          'Have objectives without owners',
        ],
      },
    },
    {
      id: 'tactical-plans',
      title: 'Tactical Plans',
      icon: '📝',
      summary: 'Detailed execution plans with specific initiatives, timelines, resources, and KPIs.',
      keyPoints: [
        'Each plan links to strategic objectives',
        'Initiatives have: Name, Description, Timeline, Owner, Resources, KPIs',
        'Include dependencies and risks',
        'Prioritize: High, Medium, Low',
        'Resource requirements: budget, people, tools',
      ],
      dosAndDonts: {
        dos: [
          'Link plans to objectives',
          'Identify dependencies',
          'Plan for risks',
        ],
        donts: [
          'Create plans in isolation',
          'Ignore resource constraints',
          'Skip risk assessment',
        ],
      },
    },
  ],
}

// ============================================
// CONTENT MAPPING BY ROUTE
// ============================================
export const knowledgeByRoute: Record<string, PhaseKnowledge> = {
  // Foundation phase
  '/projects/[id]/foundation': foundationKnowledge,

  // Analysis phase
  '/projects/[id]/analysis': analysisKnowledge,

  // Strategy phases
  '/projects/[id]/strategy': corporateStrategyKnowledge,

  // Plans phase
  '/projects/[id]/plans': plansKnowledge,
}

// Helper function to get knowledge for a route
export function getKnowledgeForRoute(pathname: string): PhaseKnowledge | null {
  // Normalize the path by replacing dynamic IDs with [id]
  const normalizedPath = pathname.replace(/\/projects\/[^/]+/, '/projects/[id]')

  // Direct match first
  if (knowledgeByRoute[normalizedPath]) {
    return knowledgeByRoute[normalizedPath]
  }

  // Check which phase the path belongs to
  if (normalizedPath.includes('/foundation')) {
    return foundationKnowledge
  }
  if (normalizedPath.includes('/analysis')) {
    return analysisKnowledge
  }
  if (normalizedPath.includes('/strategy')) {
    // Strategy phase - return corporate as default (first tab)
    // In the future, could detect specific tab from URL query params
    return corporateStrategyKnowledge
  }
  if (normalizedPath.includes('/plans')) {
    return plansKnowledge
  }

  return null
}

// Get specific section based on current tab/subpage
// Note: Since tabs are managed by component state (not URL),
// this function is limited. Returns null for now.
// Could be enhanced to accept a tab parameter in the future.
export function getSectionForRoute(pathname: string): KnowledgeSection | null {
  // Tabs are not reflected in the URL currently
  return null
}

// Export all phase knowledge for the main KB pages
export const allPhaseKnowledge: PhaseKnowledge[] = [
  foundationKnowledge,
  analysisKnowledge,
  corporateStrategyKnowledge,
  competitiveStrategyKnowledge,
  directionalStrategyKnowledge,
  capabilitiesKnowledge,
  plansKnowledge,
]
