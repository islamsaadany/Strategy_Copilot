import { OBJECTIVES_INSTRUCTIONS, getFormatInstructions, buildObjectivesPromptFromHardcodedInstructions } from '../instructions/objectives'

interface CorporateObjectivesSettings {
  generalInstructions?: string | null
  phaseSettings?: any
}

/**
 * Build prompt for generating Corporate Objectives from strategies
 * Uses hard-coded instructions for consistency
 */
export function buildCorporateObjectivesPrompt(
  corporateStrategy: any,
  competitiveStrategy: any,
  directionalStrategy: any,
  capabilities: any,
  _settings?: CorporateObjectivesSettings, // kept for backward compatibility but unused
  format: 'smart' | 'bsc' | 'okr' = 'smart'
): string {
  // Use hard-coded instructions
  const { general, phase, dataConsolidation, formats } = OBJECTIVES_INSTRUCTIONS
  const formatInstructions = getFormatInstructions(format)

  // Format corporate strategy
  const corporateSection = `**Portfolio Strategy (IE Matrix):**
- IFE Score: ${corporateStrategy.internalFactors?.rating || 'N/A'}
- EFE Score: ${corporateStrategy.externalFactors?.rating || 'N/A'}
- IE Matrix Position: ${corporateStrategy.ieMatrixPosition || 'N/A'}
- Description: ${corporateStrategy.ieMatrixDescription || 'N/A'}
`

  // Format competitive strategy
  const competitiveSection = `**Competitive Strategy (SWOT Matrix):**
${JSON.stringify(competitiveStrategy, null, 2)}
`

  // Format directional strategy
  const directionalSection = `**Directional Strategy:**
- Year 1 Focus: ${directionalStrategy.yearDistribution?.year1?.focus || 'N/A'}
- Year 1 Summary: ${directionalStrategy.year1Summary || 'N/A'}
${JSON.stringify(directionalStrategy.year1Targets, null, 2)}
`

  // Format capabilities
  const capabilitiesSection = `**Core Capabilities:**
${JSON.stringify(capabilities.capabilities, null, 2)}
`

  // Get format-specific output format
  const outputFormat = formats[format].outputFormat

  return `## General Instructions
${general}

## Phase-Specific Instructions (Corporate Objectives)
${phase}

## Data Consolidation Approach
${dataConsolidation.description}

**Sources to Consider:**
${dataConsolidation.sources.map(s => `- **${s.source}:** ${s.relevance}`).join('\n')}

${formatInstructions}

## Strategic Context

${corporateSection}

${competitiveSection}

${directionalSection}

${capabilitiesSection}

## Task

Generate corporate objectives in ${formats[format].name} format based on all strategies above.

**CRITICAL: Respond ONLY with valid JSON in this exact format:**

${outputFormat}

Do not include any text before or after the JSON.`
}
