import {
  CORPORATE_STRATEGY_INSTRUCTIONS,
  buildScoringCriteriaText,
  buildCorporatePromptFromHardcodedInstructions,
} from '../instructions/corporate'

export interface StrategySettings {
  generalInstructions?: string | null
  phaseSettings?: any
}

export interface SwotItems {
  strengths: Array<{ title: string; description: string; evidence?: string }>
  weaknesses: Array<{ title: string; description: string; evidence?: string }>
  opportunities: Array<{ title: string; description: string; evidence?: string }>
  threats: Array<{ title: string; description: string; evidence?: string }>
}

/**
 * Build prompt for scoring SWOT items for Corporate Strategy
 * Uses hard-coded scoring criteria for consistency
 */
export function buildCorporateScoringPrompt(
  swot: SwotItems,
  _settings?: StrategySettings, // kept for backward compatibility but unused
  useDetailedCriteria: boolean = false
): string {
  // Use hard-coded instructions and criteria
  const { general, phase } = CORPORATE_STRATEGY_INSTRUCTIONS
  const criteriaText = buildScoringCriteriaText(useDetailedCriteria)

  // Format SWOT items for scoring
  const formatItems = (items: Array<{ title: string; description: string }>, label: string) => {
    if (!items || items.length === 0) return `${label}: (none)`
    return `${label}:\n${items.map((item, i) => `  ${i + 1}. ${item.title}: ${item.description}`).join('\n')}`
  }

  return `## General Instructions
${general}

## Phase-Specific Instructions (Corporate Strategy)
${phase}

## Scoring Criteria

${criteriaText}

## SWOT Items to Score

${formatItems(swot.strengths || [], 'STRENGTHS')}

${formatItems(swot.weaknesses || [], 'WEAKNESSES')}

${formatItems(swot.opportunities || [], 'OPPORTUNITIES')}

${formatItems(swot.threats || [], 'THREATS')}

## Task

Score each SWOT item on a scale of 1-4 based on the scoring criteria above.
Provide a brief rationale (1-2 sentences) explaining why you assigned each score.

**CRITICAL: Respond ONLY with valid JSON in this exact format:**

{
  "strengths": [
    {"item": "exact item title", "score": 3, "rationale": "brief explanation of score"}
  ],
  "weaknesses": [
    {"item": "exact item title", "score": 2, "rationale": "brief explanation of score"}
  ],
  "opportunities": [
    {"item": "exact item title", "score": 3, "rationale": "brief explanation of score"}
  ],
  "threats": [
    {"item": "exact item title", "score": 2, "rationale": "brief explanation of score"}
  ]
}

Important:
- Use the exact item titles from the SWOT above
- Scores must be integers from 1 to 4
- Be objective and consistent
- Rationales should reference why this score level applies

Do not include any text before or after the JSON.`
}

/**
 * Legacy prompt builder for backward compatibility
 */
export function buildCorporateStrategyPrompt(
  swot: any,
  settings?: StrategySettings
): string {
  return buildCorporateScoringPrompt(swot, settings, true)
}
