import { DIRECTIONAL_STRATEGY_INSTRUCTIONS, buildDirectionalPromptFromHardcodedInstructions } from '../instructions/directional'

export interface StrategySettings {
  generalInstructions?: string | null
  phaseSettings?: any
}

/**
 * Build prompt for generating Directional Strategy
 * Uses hard-coded instructions for consistency
 */
export function buildDirectionalStrategyPrompt(
  swot: any,
  corporateStrategy: any,
  competitiveStrategy: any,
  _settings?: StrategySettings // kept for backward compatibility but unused
): string {
  // Use hard-coded instructions
  const { general, phase, scoringFramework, yearDistribution } = DIRECTIONAL_STRATEGY_INSTRUCTIONS

  return `## General Instructions
${general}

## Phase-Specific Instructions (Directional Strategy)
${phase}

## SWOT Analysis
${JSON.stringify(swot, null, 2)}

## Portfolio Strategy
${JSON.stringify(corporateStrategy, null, 2)}

## Competitive Strategy
${JSON.stringify(competitiveStrategy, null, 2)}

## Scoring Framework

**Urgency (1-5):** ${scoringFramework.dimensions.urgency.definition}
${Object.entries(scoringFramework.dimensions.urgency.scoringGuide).map(([score, desc]) => `- ${score}: ${desc}`).join('\n')}

**Importance (1-5):** ${scoringFramework.dimensions.importance.definition}
${Object.entries(scoringFramework.dimensions.importance.scoringGuide).map(([score, desc]) => `- ${score}: ${desc}`).join('\n')}

**Ease (1-5):** ${scoringFramework.dimensions.ease.definition}
${Object.entries(scoringFramework.dimensions.ease.scoringGuide).map(([score, desc]) => `- ${score}: ${desc}`).join('\n')}

## Year Distribution Guidelines
- Year 1: ${yearDistribution.yearGuidelines.year1.description}
- Year 2: ${yearDistribution.yearGuidelines.year2.description}
- Year 3: ${yearDistribution.yearGuidelines.year3.description}

## Task

Generate directional strategy based on all previous analysis and instructions provided above.

**SCORING: totalScore = Urgency × Importance × Ease (multiplicative, NOT average). Example: 5 × 5 × 3 = 75**

**CRITICAL: Respond ONLY with valid JSON in this exact format:**

{
  "directionCases": [
    {
      "name": "direction name",
      "caseDescription": "detailed description",
      "urgency": 5,
      "importance": 5,
      "ease": 3,
      "totalScore": 75,
      "rank": 1
    }
  ],
  "scoringTable": {
    "headers": ["Direction", "Urgency", "Importance", "Ease", "Score", "Rank"],
    "rows": []
  },
  "yearDistribution": {
    "year1": ["direction1", "direction2"],
    "year2": ["direction3"],
    "year3": ["direction4"]
  },
  "year1Summary": "summary text",
  "year1Targets": [
    {
      "direction": "direction name",
      "target": "target description",
      "metric": "success metric"
    }
  ]
}

Do not include any text before or after the JSON.`
}
