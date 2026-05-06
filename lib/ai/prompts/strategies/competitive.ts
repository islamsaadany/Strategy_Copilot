import { COMPETITIVE_STRATEGY_INSTRUCTIONS, buildCompetitivePromptFromHardcodedInstructions } from '../instructions/competitive'

export interface StrategySettings {
  generalInstructions?: string | null
  phaseSettings?: any
}

/**
 * Build prompt for generating Competitive Strategy
 * Uses hard-coded instructions for consistency
 */
export function buildCompetitiveStrategyPrompt(
  swot: any,
  corporateStrategy: any,
  _settings?: StrategySettings // kept for backward compatibility but unused
): string {
  // Use hard-coded instructions
  const { general, phase } = COMPETITIVE_STRATEGY_INSTRUCTIONS

  return `## General Instructions
${general}

## Phase-Specific Instructions (Competitive Strategy)
${phase}

## SWOT Analysis
${JSON.stringify(swot, null, 2)}

## Portfolio Strategy
${JSON.stringify(corporateStrategy, null, 2)}

## Task

Generate competitive strategy based on the analysis and instructions provided above.

**CRITICAL: Respond ONLY with valid JSON in this exact format:**

{
  "disciplineTitle": "discipline name",
  "disciplineReasoning": "reasoning for selection...",
  "valueProposition": [
    {
      "element": "element name",
      "description": "element description",
      "kpis": ["kpi1", "kpi2", "kpi3"]
    }
  ]
}

Do not include any text before or after the JSON.`
}
