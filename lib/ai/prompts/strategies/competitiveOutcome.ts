/**
 * AI Prompt for Competitive Strategy Outcome Generation
 *
 * Generates:
 * 1. Reasoning for the recommended discipline
 * 2. Value proposition pillars (3-5) with name, description, measures
 */

import { DisciplineKey, disciplineInfo } from '@/lib/strategy/competitiveStrategyConfig'
import { COMPETITIVE_STRATEGY_INSTRUCTIONS, getDisciplineGuidelines as getHardcodedDisciplineGuidelines } from '../instructions/competitive'

export interface SwotData {
  strengths: Array<{ title: string; description: string }>
  weaknesses: Array<{ title: string; description: string }>
  opportunities: Array<{ title: string; description: string }>
  threats: Array<{ title: string; description: string }>
}

export interface CompetitiveResults {
  externalTotals: { btc: number; bts: number; bp: number }
  internalTotals: { btc: number; bts: number; bp: number }
  externalDirection: string[]
  internalDirection: string[]
}

export interface ValuePropositionPillar {
  id: string
  name: string
  description: string
  measures: string[]
  reasoning: string
}

export interface CompetitiveOutcomeData {
  recommendedDiscipline: DisciplineKey
  disciplineName: string
  disciplineSubtitle: string
  reasoning: string[]
  valueProposition: ValuePropositionPillar[]
}

/**
 * Build prompt for generating competitive strategy outcome
 * Uses hard-coded instructions for consistency
 */
export function buildCompetitiveOutcomePrompt(
  recommendedDiscipline: DisciplineKey,
  competitiveResults: CompetitiveResults,
  swotData?: SwotData,
  _settings?: { generalInstructions?: string; phaseSettings?: any } // kept for backward compatibility but unused
): string {
  const discipline = disciplineInfo[recommendedDiscipline]

  // Use hard-coded instructions
  const { general, phase, valuePropositionGuidelines } = COMPETITIVE_STRATEGY_INSTRUCTIONS

  // Format SWOT for context
  const swotContext = swotData ? `
## SWOT Analysis Context

**Strengths:**
${swotData.strengths.map(s => `- ${s.title}: ${s.description}`).join('\n') || '(none provided)'}

**Weaknesses:**
${swotData.weaknesses.map(w => `- ${w.title}: ${w.description}`).join('\n') || '(none provided)'}

**Opportunities:**
${swotData.opportunities.map(o => `- ${o.title}: ${o.description}`).join('\n') || '(none provided)'}

**Threats:**
${swotData.threats.map(t => `- ${t.title}: ${t.description}`).join('\n') || '(none provided)'}
` : ''

  // Format competitive results
  const resultsContext = `
## Competitive Assessment Results

**Market Demands (External):**
- Best Total Cost: ${competitiveResults.externalTotals.btc.toFixed(1)}%
- Best Total Solution: ${competitiveResults.externalTotals.bts.toFixed(1)}%
- Best Product: ${competitiveResults.externalTotals.bp.toFixed(1)}%
- Market Direction: ${competitiveResults.externalDirection.join(', ')}

**Organizational Capabilities (Internal):**
- Best Total Cost: ${competitiveResults.internalTotals.btc.toFixed(1)}%
- Best Total Solution: ${competitiveResults.internalTotals.bts.toFixed(1)}%
- Best Product: ${competitiveResults.internalTotals.bp.toFixed(1)}%
- Organization Direction: ${competitiveResults.internalDirection.join(', ')}
`

  // Get hard-coded discipline guidelines
  const disciplineKey = recommendedDiscipline as 'btc' | 'bts' | 'bp'
  const disciplineGuidelines = getHardcodedDisciplineGuidelines(disciplineKey)

  return `## General Instructions
${general}

## Phase-Specific Instructions (Competitive Strategy)
${phase}

## Recommended Value Discipline

The organization should pursue: **${discipline.fullName} (${discipline.subtitle})**

${resultsContext}
${swotContext}

## Value Proposition Development Guidelines

**Number of Pillars:** ${valuePropositionGuidelines.numberOfPillars}

**Pillar Structure:**
- Name: ${valuePropositionGuidelines.pillarStructure.name}
- Description: ${valuePropositionGuidelines.pillarStructure.description}
- Measures: ${valuePropositionGuidelines.pillarStructure.measures}
- Reasoning: ${valuePropositionGuidelines.pillarStructure.reasoning}

**Quality Criteria:**
${valuePropositionGuidelines.qualityCriteria.map(c => `- ${c}`).join('\n')}

## Task

Based on the competitive assessment results and SWOT analysis, generate:

1. **Reasoning** (3-4 bullet points): Why this value discipline is the right choice for this organization. Reference specific market demands and organizational capabilities.

2. **Value Proposition Pillars** (4-5 pillars): Each pillar should represent a key element of how the organization will deliver value under the ${discipline.fullName} discipline.

For each pillar, provide:
- **name**: Short, memorable title (2-4 words)
- **description**: How the organization delivers this value (1-2 sentences)
- **measures**: 2-3 specific KPIs or metrics to track success
- **reasoning**: Brief explanation of why this pillar is important (references SWOT or competitive factors)

**IMPORTANT Guidelines for ${discipline.fullName}:**
${disciplineGuidelines}

**CRITICAL: Respond ONLY with valid JSON in this exact format:**

{
  "reasoning": [
    "First reason explaining why this discipline fits the market demands",
    "Second reason about organizational capabilities alignment",
    "Third reason about competitive advantage"
  ],
  "valueProposition": [
    {
      "id": "pillar-1",
      "name": "Example Pillar Name",
      "description": "How we deliver this value to customers",
      "measures": ["KPI 1", "KPI 2"],
      "reasoning": "Why this pillar matters based on SWOT/competitive analysis"
    }
  ],
  "explanation": "A conversational 3-5 sentence paragraph explaining the discipline recommendation and value proposition in plain language. Explain why this discipline fits, what the pillars mean in practice, and how they connect to the organization's strengths and market position. Write as a strategy advisor briefing a CEO."
}

Do not include any text before or after the JSON.`
}
