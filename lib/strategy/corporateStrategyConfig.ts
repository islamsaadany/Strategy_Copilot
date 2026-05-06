/**
 * Corporate Strategy (IE Matrix) Configuration
 *
 * This module contains:
 * 1. Default scoring criteria for S, W, O, T
 * 2. IE Matrix zone definitions
 * 3. Prompt generation utilities
 */

// ===========================================
// TYPE DEFINITIONS
// ===========================================

export interface ScoringLevel {
  score: number
  label: string
  description: string
  guidance: string
}

export interface ScoringCriteria {
  strengths: ScoringLevel[]
  weaknesses: ScoringLevel[]
  opportunities: ScoringLevel[]
  threats: ScoringLevel[]
}

export interface MatrixCell {
  internalRange: { min: number; max: number; label: string }
  externalRange: { min: number; max: number; label: string }
  zone: 'grow_build' | 'hold_maintain' | 'harvest_divest'
  variation: string
  tagline: string // Short description for the cell (e.g., "Stay stable, optimize")
  strategicMindset: string
  actions: string
  focusAreas: string[] // Key action items as bullet points
}

export interface CorporateStrategyConfig {
  scoringCriteria: ScoringCriteria
  matrixCells: MatrixCell[]
  scoringPromptTemplate: string
  finalBriefingTemplate: string
}

// ===========================================
// DEFAULT SCORING CRITERIA
// ===========================================

export const defaultScoringCriteria: ScoringCriteria = {
  strengths: [
    {
      score: 4,
      label: 'Critical Strength',
      description: 'Core to competitive advantage and strategic success.',
      guidance: 'This strength is fundamental to why customers choose you over competitors. Losing it would severely damage market position.'
    },
    {
      score: 3,
      label: 'Strong Strength',
      description: 'Clearly differentiates or materially supports execution.',
      guidance: 'This strength noticeably sets you apart or significantly enables strategy delivery. Valuable but not irreplaceable.'
    },
    {
      score: 2,
      label: 'Relevant Strength',
      description: 'Contributes positively but is not decisive.',
      guidance: 'This strength helps but doesn\'t determine success. Competitors may have similar capabilities.'
    },
    {
      score: 1,
      label: 'Moderate Strength',
      description: 'Helpful, but limited in scope or influence.',
      guidance: 'This strength provides minor advantages in specific situations. Nice to have but not strategically significant.'
    }
  ],
  weaknesses: [
    {
      score: 4,
      label: 'Critical Weakness',
      description: 'Severely constrains execution or threatens viability.',
      guidance: 'This weakness could cause business failure if not addressed. It blocks major strategic initiatives or creates existential risk.'
    },
    {
      score: 3,
      label: 'Significant Weakness',
      description: 'Regularly creates risk, delay, or inefficiency.',
      guidance: 'This weakness consistently causes problems and drains resources. It limits growth potential and competitive response.'
    },
    {
      score: 2,
      label: 'Manageable Weakness',
      description: 'Requires attention but does not block progress.',
      guidance: 'This weakness needs monitoring and gradual improvement. It causes friction but can be worked around.'
    },
    {
      score: 1,
      label: 'Moderate Weakness',
      description: 'Creates friction but can be absorbed or worked around.',
      guidance: 'This weakness is a minor inconvenience. Low priority for immediate action.'
    }
  ],
  opportunities: [
    {
      score: 4,
      label: 'Transformational Opportunity',
      description: 'Can materially change positioning or scale.',
      guidance: 'This opportunity could redefine the business or industry position. Capturing it would create step-change growth.'
    },
    {
      score: 3,
      label: 'Strong Opportunity',
      description: 'Clear growth or advantage potential.',
      guidance: 'This opportunity offers significant upside with reasonable probability of capture. Worth meaningful investment.'
    },
    {
      score: 2,
      label: 'Viable Opportunity',
      description: 'Worth pursuing under the right conditions.',
      guidance: 'This opportunity has potential but depends on timing, resources, or external factors aligning.'
    },
    {
      score: 1,
      label: 'Moderate Opportunity',
      description: 'Incremental or situational upside.',
      guidance: 'This opportunity provides marginal improvement. Low risk but also low reward.'
    }
  ],
  threats: [
    {
      score: 4,
      label: 'Severe Threat',
      description: 'High likelihood and high impact; requires strategic response.',
      guidance: 'This threat is probable and could cause major damage. Immediate action and contingency planning required.'
    },
    {
      score: 3,
      label: 'Serious Threat',
      description: 'Likely to affect results or constrain choices.',
      guidance: 'This threat will probably impact performance or limit strategic options. Proactive mitigation needed.'
    },
    {
      score: 2,
      label: 'Material Threat',
      description: 'Needs monitoring and mitigation.',
      guidance: 'This threat could cause problems if ignored. Regular assessment and defensive measures appropriate.'
    },
    {
      score: 1,
      label: 'Moderate Threat',
      description: 'Limited impact or low urgency.',
      guidance: 'This threat is unlikely or would cause minimal damage. Awareness sufficient; no immediate action required.'
    }
  ]
}

// ===========================================
// IE MATRIX CELL DEFINITIONS
// ===========================================

export const defaultMatrixCells: MatrixCell[] = [
  // GROW & BUILD (Green) - 3 cells
  {
    internalRange: { min: 3.0, max: 4.0, label: 'Strong' },
    externalRange: { min: 3.0, max: 4.0, label: 'Favorable' },
    zone: 'grow_build',
    variation: 'Grow & Build',
    tagline: 'Invest, scale, innovate',
    strategicMindset: 'You have high internal capacity operating in a growing, favorable market. This is the optimal position for aggressive expansion.',
    actions: 'Maximize investment in growth initiatives. Pursue market share aggressively. Innovate to extend competitive advantage. Scale operations rapidly. Consider acquisitions to accelerate growth.',
    focusAreas: [
      'Maximize investment in growth initiatives',
      'Pursue market share aggressively',
      'Innovate to extend competitive advantage',
      'Scale operations rapidly',
      'Consider acquisitions to accelerate growth'
    ]
  },
  {
    internalRange: { min: 3.0, max: 4.0, label: 'Strong' },
    externalRange: { min: 2.0, max: 2.99, label: 'Neutral' },
    zone: 'grow_build',
    variation: 'Grow Selectively',
    tagline: 'Targeted initiatives, focused bets',
    strategicMindset: 'You are internally strong, but the market offers mixed signals. Be strategic about where you invest.',
    actions: 'Focus resources on highest-potential segments. Avoid broad expansion; target specific opportunities. Leverage strengths in niches where you can win. Build optionality for when market conditions improve.',
    focusAreas: [
      'Focus resources on highest-potential segments',
      'Avoid broad expansion; target specific opportunities',
      'Leverage strengths in niches where you can win',
      'Build optionality for market condition changes'
    ]
  },
  {
    internalRange: { min: 2.0, max: 2.99, label: 'Average' },
    externalRange: { min: 3.0, max: 4.0, label: 'Favorable' },
    zone: 'grow_build',
    variation: 'Grow with Caution',
    tagline: 'Fix while scaling',
    strategicMindset: 'The market opportunity is excellent, but your internal capabilities are just adequate. Don\'t let opportunity pass, but fix internal gaps while scaling.',
    actions: 'Invest in growth but simultaneously address internal weaknesses. Prioritize capability building alongside expansion. Partner or outsource where internal capacity is weak. Monitor for overextension risks.',
    focusAreas: [
      'Invest in growth while addressing internal weaknesses',
      'Prioritize capability building alongside expansion',
      'Partner or outsource where internal capacity is weak',
      'Monitor for overextension risks'
    ]
  },

  // HOLD & MAINTAIN (Yellow) - 3 cells
  {
    internalRange: { min: 3.0, max: 4.0, label: 'Strong' },
    externalRange: { min: 1.0, max: 1.99, label: 'Hostile' },
    zone: 'hold_maintain',
    variation: 'Hold or Defend',
    tagline: 'Use strength to survive or stabilize',
    strategicMindset: 'You are strong, but the external environment is challenging or declining. Use your strength to survive and protect position, not to expand.',
    actions: 'Defend market share without major new investment. Optimize for efficiency and cash generation. Prepare contingency plans. Look for selective opportunities within the challenging environment. Consider diversification into better markets.',
    focusAreas: [
      'Defend market share without major new investment',
      'Optimize for efficiency and cash generation',
      'Prepare contingency plans',
      'Look for selective opportunities',
      'Consider diversification into better markets'
    ]
  },
  {
    internalRange: { min: 2.0, max: 2.99, label: 'Average' },
    externalRange: { min: 2.0, max: 2.99, label: 'Neutral' },
    zone: 'hold_maintain',
    variation: 'Hold & Maintain',
    tagline: 'Stay stable, optimize',
    strategicMindset: 'Both internal and external factors are moderate. This is a stable but unremarkable position. Focus on optimization rather than transformation.',
    actions: 'Maintain current operations with incremental improvements. Focus on stability and consistent cash flow. Selectively invest in strengthening key capabilities. Wait for clearer signals before major strategic moves.',
    focusAreas: [
      'Maintain current operations with incremental improvements',
      'Focus on stability and consistent cash flow',
      'Selectively invest in strengthening key capabilities',
      'Wait for clearer signals before major strategic moves'
    ]
  },
  {
    internalRange: { min: 1.0, max: 1.99, label: 'Weak' },
    externalRange: { min: 3.0, max: 4.0, label: 'Favorable' },
    zone: 'hold_maintain',
    variation: 'Fix Before Growth',
    tagline: 'Urgent internal improvement',
    strategicMindset: 'A goldmine market exists, but your company is currently too weak to capture it. Rushing to grow would be dangerous.',
    actions: 'Prioritize urgent internal improvements. Build capabilities before scaling. Consider partnerships to access opportunity while fixing weaknesses. Avoid overcommitting to growth you cannot execute.',
    focusAreas: [
      'Prioritize urgent internal improvements',
      'Build capabilities before scaling',
      'Consider partnerships to access opportunities',
      'Avoid overcommitting to growth you cannot execute'
    ]
  },

  // HARVEST OR DIVEST (Red) - 3 cells
  {
    internalRange: { min: 2.0, max: 2.99, label: 'Average' },
    externalRange: { min: 1.0, max: 1.99, label: 'Hostile' },
    zone: 'harvest_divest',
    variation: 'Harvest',
    tagline: 'Reduce investment, monitor closely',
    strategicMindset: 'The environment is unfavorable and your position is mediocre. Extract value while you can.',
    actions: 'Minimize new investment. Focus on cash extraction and cost reduction. Milk existing assets and customer relationships. Prepare exit strategy. Avoid long-term commitments.',
    focusAreas: [
      'Minimize new investment',
      'Focus on cash extraction and cost reduction',
      'Milk existing assets and customer relationships',
      'Prepare exit strategy',
      'Avoid long-term commitments'
    ]
  },
  {
    internalRange: { min: 1.0, max: 1.99, label: 'Weak' },
    externalRange: { min: 2.0, max: 2.99, label: 'Neutral' },
    zone: 'harvest_divest',
    variation: 'Fix or Exit',
    tagline: 'Consider restructuring',
    strategicMindset: 'You are weak in a mediocre market. The situation requires decisive action—either commit to turnaround or exit.',
    actions: 'Conduct honest assessment of turnaround feasibility. If fixable, implement aggressive restructuring. If not viable, pursue sale, merger, or orderly wind-down. Do not drift—indecision is the worst outcome.',
    focusAreas: [
      'Conduct honest assessment of turnaround feasibility',
      'If fixable, implement aggressive restructuring',
      'If not viable, pursue sale, merger, or orderly wind-down',
      'Do not drift—indecision is the worst outcome'
    ]
  },
  {
    internalRange: { min: 1.0, max: 1.99, label: 'Weak' },
    externalRange: { min: 1.0, max: 1.99, label: 'Hostile' },
    zone: 'harvest_divest',
    variation: 'Divest or Exit',
    tagline: 'High risk, consider letting go',
    strategicMindset: 'High-risk zone. You have no internal strength and the market is failing. Continued operation destroys value.',
    actions: 'Exit as soon as possible. Sell assets, business units, or entire company. Minimize losses. Protect stakeholders in wind-down. Do not invest further hoping for turnaround.',
    focusAreas: [
      'Exit as soon as possible',
      'Sell assets, business units, or entire company',
      'Minimize losses',
      'Protect stakeholders in wind-down',
      'Do not invest further hoping for turnaround'
    ]
  }
]

// ===========================================
// DEFAULT PROMPT TEMPLATES
// ===========================================

export const defaultScoringPromptTemplate = `You are a strategic analysis expert evaluating SWOT items for corporate strategy formulation.

PROJECT CONTEXT:
{project_name}
{project_description}

TASK:
Analyze each SWOT item and assign a score from 1-4 based on the scoring criteria. Provide a brief rationale (1-2 sentences) for each score.

SCORING CRITERIA:
{scoring_criteria}

SWOT ITEMS TO SCORE:
{swot_items}

OUTPUT FORMAT:
Return a JSON object:
{
  "strengths": [{"item": "text", "score": 1-4, "rationale": "explanation"}],
  "weaknesses": [{"item": "text", "score": 1-4, "rationale": "explanation"}],
  "opportunities": [{"item": "text", "score": 1-4, "rationale": "explanation"}],
  "threats": [{"item": "text", "score": 1-4, "rationale": "explanation"}]
}

Be objective and consistent. Higher scores = greater strategic significance.`

export const defaultFinalBriefingTemplate = `Based on your IFE/EFE analysis, your organization is positioned in the **{zone_name}** zone with the strategic variation: **{variation_name}**.

=== POSITION SUMMARY ===

Internal Position (IFE): {ife_score}/4.0 ({internal_level})
- Strengths Average: {strengths_avg}
- Weaknesses Average: {weaknesses_avg}

External Position (EFE): {efe_score}/4.0 ({external_level})
- Opportunities Average: {opportunities_avg}
- Threats Average: {threats_avg}

=== STRATEGIC INTERPRETATION ===

{strategic_mindset}

=== RECOMMENDED ACTIONS ===

{actions}

=== KEY IMPLICATIONS ===

This corporate strategy should guide all subsequent strategic decisions:
- Business unit strategies should align with this direction
- Resource allocation should reflect this priority
- Performance metrics should measure progress toward this orientation`

// ===========================================
// DEFAULT CONFIG OBJECT
// ===========================================

export const defaultCorporateStrategyConfig: CorporateStrategyConfig = {
  scoringCriteria: defaultScoringCriteria,
  matrixCells: defaultMatrixCells,
  scoringPromptTemplate: defaultScoringPromptTemplate,
  finalBriefingTemplate: defaultFinalBriefingTemplate
}

// ===========================================
// UTILITY FUNCTIONS
// ===========================================

/**
 * Generate condensed scoring criteria for AI prompts (token-efficient)
 */
export function generateCondensedCriteria(criteria: ScoringCriteria): string {
  const formatCategory = (items: ScoringLevel[], name: string) => {
    return `${name}: ${items.map(i => `${i.score}=${i.label}`).join(', ')}`
  }

  return [
    formatCategory(criteria.strengths, 'Strengths'),
    formatCategory(criteria.weaknesses, 'Weaknesses'),
    formatCategory(criteria.opportunities, 'Opportunities'),
    formatCategory(criteria.threats, 'Threats')
  ].join('\n')
}

/**
 * Generate detailed scoring criteria for AI prompts (more accurate)
 */
export function generateDetailedCriteria(criteria: ScoringCriteria): string {
  const formatCategory = (items: ScoringLevel[], name: string) => {
    const lines = items.map(i => `  ${i.score} - ${i.label}: ${i.description}`)
    return `${name}:\n${lines.join('\n')}`
  }

  return [
    formatCategory(criteria.strengths, 'STRENGTHS'),
    formatCategory(criteria.weaknesses, 'WEAKNESSES'),
    formatCategory(criteria.opportunities, 'OPPORTUNITIES'),
    formatCategory(criteria.threats, 'THREATS')
  ].join('\n\n')
}

/**
 * Calculate IFE score from strength and weakness averages
 */
export function calculateIFE(strengthsAvg: number, weaknessesAvg: number): number {
  const ife = 1 + 3 * ((strengthsAvg - weaknessesAvg + 3) / 6)
  return Math.round(ife * 100) / 100 // Round to 2 decimal places
}

/**
 * Calculate EFE score from opportunity and threat averages
 */
export function calculateEFE(opportunitiesAvg: number, threatsAvg: number): number {
  const efe = 1 + 3 * ((opportunitiesAvg - threatsAvg + 3) / 6)
  return Math.round(efe * 100) / 100 // Round to 2 decimal places
}

/**
 * Get the matrix cell based on IFE and EFE scores
 */
export function getMatrixCell(ife: number, efe: number, cells: MatrixCell[]): MatrixCell | null {
  return cells.find(cell =>
    ife >= cell.internalRange.min && ife <= cell.internalRange.max &&
    efe >= cell.externalRange.min && efe <= cell.externalRange.max
  ) || null
}

/**
 * Get internal position label from IFE score
 */
export function getInternalPositionLabel(ife: number): string {
  if (ife >= 3.0) return 'Strong'
  if (ife >= 2.0) return 'Average'
  return 'Weak'
}

/**
 * Get external position label from EFE score
 */
export function getExternalPositionLabel(efe: number): string {
  if (efe >= 3.0) return 'Favorable'
  if (efe >= 2.0) return 'Neutral'
  return 'Hostile'
}

/**
 * Get zone display name
 */
export function getZoneDisplayName(zone: string): string {
  const names: Record<string, string> = {
    'grow_build': 'Grow & Build',
    'hold_maintain': 'Hold & Maintain',
    'harvest_divest': 'Harvest or Divest'
  }
  return names[zone] || zone
}

/**
 * Get zone color for UI
 */
export function getZoneColor(zone: string): { bg: string; text: string; border: string } {
  const colors: Record<string, { bg: string; text: string; border: string }> = {
    'grow_build': { bg: 'bg-green-100', text: 'text-green-800', border: 'border-green-500' },
    'hold_maintain': { bg: 'bg-yellow-100', text: 'text-yellow-800', border: 'border-yellow-500' },
    'harvest_divest': { bg: 'bg-red-100', text: 'text-red-800', border: 'border-red-500' }
  }
  return colors[zone] || { bg: 'bg-gray-100', text: 'text-gray-800', border: 'border-gray-500' }
}

/**
 * Generate the final briefing text from template
 */
export function generateFinalBriefing(
  template: string,
  data: {
    zoneName: string
    variationName: string
    ifeScore: number
    efeScore: number
    strengthsAvg: number
    weaknessesAvg: number
    opportunitiesAvg: number
    threatsAvg: number
    strategicMindset: string
    actions: string
  }
): string {
  return template
    .replace('{zone_name}', data.zoneName)
    .replace('{variation_name}', data.variationName)
    .replace('{ife_score}', data.ifeScore.toFixed(2))
    .replace('{efe_score}', data.efeScore.toFixed(2))
    .replace('{internal_level}', getInternalPositionLabel(data.ifeScore))
    .replace('{external_level}', getExternalPositionLabel(data.efeScore))
    .replace('{strengths_avg}', data.strengthsAvg.toFixed(2))
    .replace('{weaknesses_avg}', data.weaknessesAvg.toFixed(2))
    .replace('{opportunities_avg}', data.opportunitiesAvg.toFixed(2))
    .replace('{threats_avg}', data.threatsAvg.toFixed(2))
    .replace('{strategic_mindset}', data.strategicMindset)
    .replace('{actions}', data.actions)
}
