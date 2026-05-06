import { TACTICAL_PLANS_INSTRUCTIONS, buildTacticalPromptFromHardcodedInstructions } from '../instructions/tactical'

interface TacticalPlansSettings {
  generalInstructions?: string | null
  phaseSettings?: any
}

/**
 * Build prompt for generating Tactical Plans from strategies
 * Uses hard-coded instructions for consistency
 */
export function buildTacticalPlansPrompt(
  corporateStrategy: any,
  competitiveStrategy: any,
  directionalStrategy: any,
  capabilities: any,
  _settings?: TacticalPlansSettings // kept for backward compatibility but unused
): string {
  // Use hard-coded instructions
  const { general, phase, planFramework, quarterlyGuidelines } = TACTICAL_PLANS_INSTRUCTIONS

  // Format corporate strategy
  const corporateSection = `**Portfolio Strategy (IE Matrix):**
- IFE Score: ${corporateStrategy.internalFactors?.rating || 'N/A'}
- EFE Score: ${corporateStrategy.externalFactors?.rating || 'N/A'}
- IE Matrix Position: ${corporateStrategy.ieMatrixPosition || 'N/A'}
- Description: ${corporateStrategy.ieMatrixDescription || 'N/A'}
`

  // Format competitive strategy
  const competitiveSection = `**Competitive Strategy (SWOT Matrix):**
- SO Strategies: ${competitiveStrategy.soStrategies?.length || 0} identified
- WO Strategies: ${competitiveStrategy.woStrategies?.length || 0} identified
- ST Strategies: ${competitiveStrategy.stStrategies?.length || 0} identified
- WT Strategies: ${competitiveStrategy.wtStrategies?.length || 0} identified
${JSON.stringify(competitiveStrategy, null, 2)}
`

  // Format directional strategy
  const directionalSection = `**Directional Strategy:**
- Strategic Directions: ${directionalStrategy.directionCases?.length || 0} identified
- Year 1 Focus: ${directionalStrategy.yearDistribution?.year1?.focus || 'N/A'}
- Year 1 Summary: ${directionalStrategy.year1Summary || 'N/A'}
${JSON.stringify(directionalStrategy.directionCases, null, 2)}
${JSON.stringify(directionalStrategy.year1Targets, null, 2)}
`

  // Format capabilities
  const capabilitiesSection = `**Core Capabilities:**
- Total Capabilities: ${capabilities.capabilities?.length || 0} identified
- High Priority: ${capabilities.capabilities?.filter((c: any) => c.priority === 'High').length || 0}
${JSON.stringify(capabilities.capabilities, null, 2)}
${JSON.stringify(capabilities.developmentPlan, null, 2)}
`

  return `## General Instructions
${general}

## Phase-Specific Instructions (Tactical Plans)
${phase}

## Tactical Plan Framework

**Scope:** ${planFramework.scope}
**Timeframe:** ${planFramework.timeframe}

### Column Definitions
- **Tactics:** ${planFramework.columns.tactics.description}
- **Description:** ${planFramework.columns.description.description}
- **Outcomes:** ${planFramework.columns.outcomes.description}
- **Owner:** ${planFramework.columns.owner.description}
- **Requirements:** ${planFramework.columns.requirements.description}
- **Quarters:** ${planFramework.columns.quarterlyDistribution.description}

## Quarterly Focus Areas
- **${quarterlyGuidelines.q1.name}:** ${quarterlyGuidelines.q1.focus}
- **${quarterlyGuidelines.q2.name}:** ${quarterlyGuidelines.q2.focus}
- **${quarterlyGuidelines.q3.name}:** ${quarterlyGuidelines.q3.focus}
- **${quarterlyGuidelines.q4.name}:** ${quarterlyGuidelines.q4.focus}

## Strategic Context

${corporateSection}

${competitiveSection}

${directionalSection}

${capabilitiesSection}

## Task

Generate tactical plans based on all strategies and instructions provided above.

**CRITICAL: Respond ONLY with valid JSON in this exact format:**

{
  "plans": [
    {
      "name": "plan name",
      "description": "detailed description",
      "objectives": ["objective 1", "objective 2"],
      "initiatives": [
        {
          "initiative": "initiative name",
          "description": "initiative description",
          "timeline": "Q1 2026",
          "owner": "responsible party",
          "resources": "required resources",
          "kpis": ["KPI 1", "KPI 2"]
        }
      ],
      "dependencies": ["dependency 1"],
      "risks": ["risk 1"],
      "priority": "High"
    }
  ],
  "reasoning": "comprehensive explanation of tactical plans selection and prioritization..."
}

Do not include any text before or after the JSON.`
}
