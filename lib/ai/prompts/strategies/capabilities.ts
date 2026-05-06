import { CORE_CAPABILITIES_INSTRUCTIONS, getDisciplineCapabilityPriorities, buildCapabilitiesPromptFromHardcodedInstructions, UNIFIED_CATEGORIES } from '../instructions/capabilities'

export interface StrategySettings {
  generalInstructions?: string | null
  phaseSettings?: any
}

export interface Department {
  id: string
  name: string
  description?: string
}

export interface SwotItem {
  title: string
  description: string
  evidence?: string
}

export interface HinderingFactor {
  id: string
  description: string
  type: 'external' | 'internal'
}

export interface DirectionCase {
  directionId: string
  directionName: string
  hinderingFactors: HinderingFactor[]
}

export interface CoreCapabilitiesInput {
  // Competitive discipline
  competitiveDiscipline: {
    discipline: 'btc' | 'bts' | 'bp' | null
    disciplineName: string | null
  }

  // Directional strategies (selected for Year 1)
  selectedDirections: {
    id: string
    name: string
    description: string
    year: number
  }[]

  // Hindering factors from direction cases (especially Year 1)
  hinderingFactors: {
    directionName: string
    factors: HinderingFactor[]
  }[]

  // SWOT weaknesses
  generalWeaknesses: SwotItem[]
  departmentWeaknesses: {
    departmentName: string
    weaknesses: SwotItem[]
  }[]

  // Available departments for responsible function
  departments: Department[]
}

/**
 * Build prompt for generating Core Capabilities
 *
 * Core Capabilities are internal focus areas the company should build based on:
 * - Selected competitive discipline
 * - Selected directional strategies
 * - Weaknesses and hindering factors that could block strategy execution
 *
 * They must have company-wide strategic significance (not just functional)
 * Uses hard-coded instructions for consistency
 */
export function buildCoreCapabilitiesPrompt(
  input: CoreCapabilitiesInput,
  _settings?: StrategySettings // kept for backward compatibility but unused
): string {
  // Use hard-coded instructions
  const { general, phase, capabilitiesFramework } = CORE_CAPABILITIES_INSTRUCTIONS

  // Format competitive discipline
  const disciplineSection = input.competitiveDiscipline.discipline
    ? `**Selected Competitive Discipline:** ${input.competitiveDiscipline.disciplineName} (${getDisciplineFullName(input.competitiveDiscipline.discipline)})`
    : 'No competitive discipline selected yet.'

  // Format selected directions
  const directionsSection = input.selectedDirections.length > 0
    ? input.selectedDirections.map(d => `- **${d.name}** (Year ${d.year}): ${d.description}`).join('\n')
    : 'No directional strategies selected yet.'

  // Format hindering factors (focus on internal ones as they point to capability gaps)
  const hinderingSection = input.hinderingFactors.length > 0
    ? input.hinderingFactors.map(hf => {
        const internalFactors = hf.factors.filter(f => f.type === 'internal')
        if (internalFactors.length === 0) return null
        return `**${hf.directionName}:**\n${internalFactors.map(f => `  - ${f.description}`).join('\n')}`
      }).filter(Boolean).join('\n\n')
    : 'No hindering factors identified.'

  // Format general weaknesses
  const generalWeaknessesSection = input.generalWeaknesses.length > 0
    ? input.generalWeaknesses.map(w => `- **${w.title}:** ${w.description}`).join('\n')
    : 'No general weaknesses identified.'

  // Format department weaknesses
  const deptWeaknessesSection = input.departmentWeaknesses.length > 0
    ? input.departmentWeaknesses.map(dw => {
        if (dw.weaknesses.length === 0) return null
        return `**${dw.departmentName}:**\n${dw.weaknesses.map(w => `  - ${w.title}: ${w.description}`).join('\n')}`
      }).filter(Boolean).join('\n\n')
    : 'No department-level weaknesses identified.'

  // Format available departments
  const departmentsSection = input.departments.length > 0
    ? input.departments.map(d => `- ${d.name}${d.description ? `: ${d.description}` : ''}`).join('\n')
    : 'No departments configured. Suggest appropriate functional areas.'

  // Get discipline-specific capability priorities
  const disciplinePriorities = input.competitiveDiscipline.discipline
    ? getDisciplineCapabilityPriorities(input.competitiveDiscipline.discipline)
    : ''

  return `## General Instructions
${general}

## Phase-Specific Instructions (Core Capabilities)
${phase}

## What are Core Capabilities?

${capabilitiesFramework.definition}

**Characteristics:**
${capabilitiesFramework.characteristics.map(c => `- ${c}`).join('\n')}

**Categories (6 Unified):**
${UNIFIED_CATEGORIES.map(c => `- **${c.name}:** ${c.description}`).join('\n')}

## Strategic Context

### Competitive Discipline
${disciplineSection}

${disciplinePriorities}

### Selected Directional Strategies
${directionsSection}

### Internal Hindering Factors (Organizational Gaps)
These internal factors are blocking strategy execution and point to capability needs:
${hinderingSection}

### Organization-Wide Weaknesses (from SWOT)
${generalWeaknessesSection}

### Department-Level Weaknesses (from SWOT)
${deptWeaknessesSection}

## Available Departments for Responsible Function Assignment
${departmentsSection}

## Task

Analyze the strategic context above and recommend **3 to 5 Core Capabilities** that the organization should build. Each capability must:

1. Have strategic significance beyond a single function
2. Directly enable one or more selected strategies
3. Address specific weaknesses or hindering factors
4. Include a mix of quantitative and qualitative measures
5. Assign a responsible function from the available departments (if the best fit is not in the list, note this as a recommendation)

**CRITICAL: Respond ONLY with valid JSON in this exact format:**

{
  "capabilities": [
    {
      "id": "cap_1",
      "name": "Capability Name",
      "description": "Clear description of what this capability entails and why it matters strategically",
      "keyMeasures": [
        "Quantitative measure (e.g., 'Reduce process cycle time by 30%')",
        "Qualitative measure (e.g., 'AI practice established in 3+ departments')",
        "Another measure..."
      ],
      "keyTactics": [
        "Specific action to build this capability",
        "Another action...",
        "Training or hiring initiative..."
      ],
      "responsibleFunction": "Department Name",
      "responsibleFunctionNote": "Optional: note if suggesting a function not in the configured list",
      "rationale": {
        "strategiesEnabled": ["Strategy or direction this enables"],
        "weaknessesAddressed": ["Specific weakness or hindering factor this addresses"]
      }
    }
  ]
}

Generate 3-5 capabilities. Do not include any text before or after the JSON.`
}

function getDisciplineFullName(discipline: 'btc' | 'bts' | 'bp'): string {
  switch (discipline) {
    case 'btc': return 'Best Total Cost / Operational Excellence'
    case 'bts': return 'Best Total Solution / Customer Intimacy'
    case 'bp': return 'Best Product / Product Leadership'
  }
}
