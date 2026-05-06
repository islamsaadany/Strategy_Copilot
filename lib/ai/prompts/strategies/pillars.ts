import {
  COMPETITIVE_RECOMMEND_INSTRUCTIONS,
  COMPETITIVE_VALUE_PROP_INSTRUCTIONS,
  PILLAR_GENERATION_INSTRUCTIONS,
  YEAR_ALLOCATION_INSTRUCTIONS,
  TACTICS_GENERATION_INSTRUCTIONS,
  PILLAR_COHERENCE_INSTRUCTIONS,
} from '../instructions/pillars'

// ============================================================================
// TYPES
// ============================================================================

export interface SwotData {
  strengths: { title: string; description: string }[]
  weaknesses: { title: string; description: string }[]
  opportunities: { title: string; description: string }[]
  threats: { title: string; description: string }[]
}

export interface FoundationData {
  mission?: string | null
  vision?: string | null
  values?: string[] | string | null
  winningAspiration?: string | null
}

export interface Pillar {
  id: string
  name: string
  scope: string
  shiftStatement: string
  swotEvidence: {
    strengths: string[]
    weaknesses: string[]
    opportunities: string[]
    threats: string[]
  }
}


// ============================================================================
// HELPERS
// ============================================================================

function formatSwotData(swot: SwotData): string {
  const sections: string[] = []

  if (swot.strengths?.length > 0) {
    sections.push(`### Strengths\n${swot.strengths.map((s, i) => `${i + 1}. **${s.title}:** ${s.description}`).join('\n')}`)
  } else {
    sections.push('### Strengths\nNo strengths identified.')
  }

  if (swot.weaknesses?.length > 0) {
    sections.push(`### Weaknesses\n${swot.weaknesses.map((w, i) => `${i + 1}. **${w.title}:** ${w.description}`).join('\n')}`)
  } else {
    sections.push('### Weaknesses\nNo weaknesses identified.')
  }

  if (swot.opportunities?.length > 0) {
    sections.push(`### Opportunities\n${swot.opportunities.map((o, i) => `${i + 1}. **${o.title}:** ${o.description}`).join('\n')}`)
  } else {
    sections.push('### Opportunities\nNo opportunities identified.')
  }

  if (swot.threats?.length > 0) {
    sections.push(`### Threats\n${swot.threats.map((t, i) => `${i + 1}. **${t.title}:** ${t.description}`).join('\n')}`)
  } else {
    sections.push('### Threats\nNo threats identified.')
  }

  return sections.join('\n\n')
}

function formatFoundationData(foundation: FoundationData): string {
  const parts: string[] = []

  if (foundation.mission) {
    parts.push(`**Mission:** ${foundation.mission}`)
  }
  if (foundation.vision) {
    parts.push(`**Vision:** ${foundation.vision}`)
  }
  if (foundation.values) {
    const valuesStr = Array.isArray(foundation.values)
      ? foundation.values.join(', ')
      : foundation.values
    parts.push(`**Values:** ${valuesStr}`)
  }
  if (foundation.winningAspiration) {
    parts.push(`**Winning Aspiration:** ${foundation.winningAspiration}`)
  }

  return parts.length > 0
    ? parts.join('\n')
    : 'No foundation data available.'
}

// ============================================================================
// STEP 1A: COMPETITIVE DISCIPLINE RECOMMENDATION PROMPT BUILDER
// ============================================================================

/**
 * Build prompt for competitive discipline recommendation (Step 1A).
 * Returns discipline + explanation + reasoning. No value proposition canvas yet.
 *
 * @param instructions - Optional DB-sourced instructions override. Falls back to hardcoded.
 */
export function buildCompetitiveRecommendPrompt(
  swot: SwotData,
  foundation: FoundationData,
  instructions?: string | null
): string {
  const instructionText = instructions || COMPETITIVE_RECOMMEND_INSTRUCTIONS

  return `${instructionText}

## Organization's SWOT Analysis

${formatSwotData(swot)}

## Organization's Foundation

${formatFoundationData(foundation)}

## Output Format

**CRITICAL: Respond ONLY with valid JSON in this exact format:**

{
  "discipline": "Best Product" | "Best Total Cost" | "Best Total Solution",
  "explanation": "Brief 1-2 sentence explanation of the discipline and what it means for this organization",
  "marketReasoning": [
    { "title": "Descriptive 3-5 word title for this market insight", "text": "1-2 sentences explaining why this market factor drives the discipline." },
    { "title": "Another descriptive market insight title", "text": "Explanation focused on customer demand, competition, or trends." }
  ],
  "internalEnablers": [
    { "title": "Descriptive 3-5 word title for this capability", "text": "1 sentence describing the internal capability that enables execution." }
  ]
}

IMPORTANT:
- marketReasoning: 2-3 points about WHY the market demands this discipline (customer needs, competitive dynamics, market trends)
- internalEnablers: 1-2 points about WHAT internal capabilities enable execution (strengths, assets, track record)
- Each title must be specific and descriptive (e.g., "Rising demand for customization", "Price-sensitive market environment") — not generic like "Market Insight 1"
- Each text must be 1-2 sentences max. No long paragraphs.

Do not include any text before or after the JSON.`
}

// ============================================================================
// STEP 1B: VALUE PROPOSITION CANVAS PROMPT BUILDER
// ============================================================================

/**
 * Build prompt for value proposition canvas (Step 1B).
 * Called AFTER user confirms the discipline.
 *
 * @param instructions - Optional DB-sourced instructions override. Falls back to hardcoded.
 */
export function buildCompetitiveValuePropPrompt(
  swot: SwotData,
  foundation: FoundationData,
  discipline: string,
  instructions?: string | null
): string {
  const instructionText = instructions || COMPETITIVE_VALUE_PROP_INSTRUCTIONS

  return `${instructionText}

## Confirmed Discipline

**${discipline}**

## Organization's SWOT Analysis

${formatSwotData(swot)}

## Organization's Foundation

${formatFoundationData(foundation)}

## Output Format

**CRITICAL: Respond ONLY with valid JSON in this exact format:**

{
  "targetCustomer": [
    "Who they are: short description of the customer profile (role, sector, or organization type)",
    "Context: their operating environment or situation",
    "Key priorities: what matters most to them strategically",
    "Pain points: the key challenges or gaps they face"
  ],
  "needs": [
    "Customer need 1",
    "Customer need 2",
    "Customer need 3"
  ],
  "uniqueValue": "The distinctive value the organization delivers",
  "keyDifferentiators": [
    {
      "name": "2-4 word title",
      "description": "1-2 sentence explanation of how value is delivered",
      "measures": ["Specific KPI 1", "Specific KPI 2"]
    },
    {
      "name": "Another 2-4 word title",
      "description": "How this differentiator delivers value",
      "measures": ["KPI 1", "KPI 2"]
    }
  ]
}

Provide 3-5 key differentiators. Each must have name (2-4 words), description (1-2 sentences), and measures (2-3 KPIs).
Do not include any text before or after the JSON.`
}

// ============================================================================
// STEP 2: PILLAR GENERATION PROMPT BUILDER
// ============================================================================

/**
 * Build prompt for generating strategic pillars from SWOT clustering.
 * Combines PILLAR_GENERATION_INSTRUCTIONS with SWOT, Foundation, and competitive discipline.
 *
 * Output format: JSON array of pillars
 */
export function buildPillarGenerationPrompt(
  swot: SwotData,
  foundation: FoundationData,
  competitiveDiscipline: string,
  instructions?: string | null
): string {
  const totalSwotItems =
    (swot.strengths?.length || 0) +
    (swot.weaknesses?.length || 0) +
    (swot.opportunities?.length || 0) +
    (swot.threats?.length || 0)

  const instructionText = instructions || PILLAR_GENERATION_INSTRUCTIONS

  return `${instructionText}

## Organization's SWOT Analysis

${formatSwotData(swot)}

**Total SWOT Items: ${totalSwotItems}**

## Organization's Foundation

${formatFoundationData(foundation)}

## Selected Competitive Discipline

**${competitiveDiscipline}**

This discipline should influence which pillars receive more emphasis and how SWOT items are prioritized during clustering.

## Output Format

**CRITICAL: Respond ONLY with valid JSON in this exact format:**

{
  "pillars": [
    {
      "id": "pillar_1",
      "name": "Verb + Domain Context (3-6 words)",
      "orientation": "external",
      "scope": "1-2 sentences describing what this pillar covers",
      "shiftStatement": "From [current state] to [desired state]",
      "swotEvidence": {
        "strengths": ["Exact SWOT strength text included in this pillar"],
        "weaknesses": ["Exact SWOT weakness text included in this pillar"],
        "opportunities": ["Exact SWOT opportunity text included in this pillar"],
        "threats": ["Exact SWOT threat text included in this pillar"]
      },
      "foundationConnection": "How this pillar connects to mission, vision, or values"
    }
  ]
}

IMPORTANT:
- "orientation" must be "external" for pillars covering Market, Customer, or Innovation domains
- "orientation" must be "internal" for pillars covering Operations, Technology, People, Finance, or Governance domains
- Output external pillars first, then internal pillars
Do not include any text before or after the JSON.`
}

// ============================================================================
// STEP 3: YEAR ALLOCATION PROMPT BUILDER
// ============================================================================

/**
 * Build prompt for generating 3-year directional themes per pillar.
 * All pillars are active across all 3 years — themes describe how each pillar evolves.
 * Each year's themes are returned as an array of 2-3 concise bullet strings.
 *
 * Output format: JSON with pillarAllocations (themes per year per pillar) + yearSummaries
 */
export function buildYearAllocationPrompt(
  pillars: Pillar[],
  foundation: FoundationData
): string {
  const pillarsFormatted = pillars.map((p, i) => {
    return `${i + 1}. **${p.name}** (${p.id})
   Scope: ${p.scope}
   Shift: ${p.shiftStatement}`
  }).join('\n\n')

  return `${YEAR_ALLOCATION_INSTRUCTIONS}

## Strategic Pillars

${pillarsFormatted}

## Organization's Foundation

${formatFoundationData(foundation)}

## Output Format

**CRITICAL: Respond ONLY with valid JSON in this exact format:**

{
  "pillarAllocations": [
    {
      "pillarId": "pillar_1",
      "pillarName": "Pillar Name",
      "themes": {
        "year1": ["Primary focus bullet for Year 1", "Second supporting action for Year 1"],
        "year2": ["Primary focus bullet for Year 2", "Second supporting action for Year 2"],
        "year3": ["Primary focus bullet for Year 3", "Second supporting action for Year 3"]
      }
    }
  ],
  "yearSummaries": {
    "year1": "One sentence capturing the overall Year 1 strategic theme across all pillars",
    "year2": "One sentence capturing the overall Year 2 strategic theme across all pillars",
    "year3": "One sentence capturing the overall Year 3 strategic theme across all pillars"
  }
}

Each "themes" year array must have 2-3 concise bullet strings (not full sentences, not numbered). Do not include any text before or after the JSON.`
}

// ============================================================================
// STEP 4: TACTICS PROMPT BUILDER
// ============================================================================

/**
 * Build prompt for generating Year 1 tactics with measures per pillar.
 * Each tactic includes a concrete action and a specific KPI measure.
 *
 * Output format: JSON array of pillar tactics (Year 1 only)
 */
export function buildTacticsPrompt(
  pillars: Pillar[]
): string {
  const pillarsFormatted = pillars.map(p => {
    return `**${p.name}** (${p.id})
   Scope: ${p.scope}
   Shift: ${p.shiftStatement}`
  }).join('\n\n')

  return `${TACTICS_GENERATION_INSTRUCTIONS}

## Strategic Pillars

${pillarsFormatted}

## Output Format

**CRITICAL: Respond ONLY with valid JSON in this exact format:**

{
  "pillarTactics": [
    {
      "pillarId": "pillar_1",
      "pillarName": "Pillar Name",
      "year1": [
        {
          "title": "Short tactic headline (3-5 words)",
          "tactic": "Full concrete Year 1 action starting with a verb",
          "measure": "Specific KPI that defines success for this tactic"
        },
        {
          "title": "Short tactic headline (3-5 words)",
          "tactic": "Another full concrete Year 1 action",
          "measure": "Another specific KPI"
        }
      ]
    }
  ]
}

**Important:**
- Generate 3-5 tactics per pillar
- "title": 3-5 word headline summarizing the tactic (e.g., "Launch Digital Onboarding", "Expand Partner Network")
- "tactic": Full sentence starting with an action verb
- "measure": Specific, quantifiable KPI

Do not include any text before or after the JSON.`
}

// ============================================================================
// STEP 5: PILLAR COHERENCE PROMPT BUILDER
// ============================================================================

/**
 * Build prompt for the simplified coherence check.
 * Combines PILLAR_COHERENCE_INSTRUCTIONS with all pillar data, SWOT, Foundation, and discipline.
 *
 * Output format: JSON with 3 checks (SWOT coverage, foundation alignment, discipline alignment),
 * overall score, and recommendations
 */
export function buildPillarCoherencePrompt(
  pillars: Pillar[],
  swot: SwotData,
  foundation: FoundationData,
  competitiveDiscipline?: string
): string {
  const pillarsFormatted = pillars.map((p, i) => {
    return `${i + 1}. **${p.name}** (${p.id})
   Scope: ${p.scope}
   Shift: ${p.shiftStatement}
   SWOT Evidence:
     - Strengths: ${p.swotEvidence.strengths.length > 0 ? p.swotEvidence.strengths.join('; ') : 'None'}
     - Weaknesses: ${p.swotEvidence.weaknesses.length > 0 ? p.swotEvidence.weaknesses.join('; ') : 'None'}
     - Opportunities: ${p.swotEvidence.opportunities.length > 0 ? p.swotEvidence.opportunities.join('; ') : 'None'}
     - Threats: ${p.swotEvidence.threats.length > 0 ? p.swotEvidence.threats.join('; ') : 'None'}`
  }).join('\n\n')

  const disciplineSection = competitiveDiscipline
    ? `\n## Selected Competitive Discipline\n\n**${competitiveDiscipline}**\n`
    : ''

  return `${PILLAR_COHERENCE_INSTRUCTIONS}

## Strategic Pillars

${pillarsFormatted}

## Complete SWOT Analysis (Source of Truth)

${formatSwotData(swot)}

## Organization's Foundation

${formatFoundationData(foundation)}
${disciplineSection}
## Output Format

**CRITICAL: Respond ONLY with valid JSON in this exact format:**

{
  "swotCoverage": {
    "score": 85,
    "covered": [
      "SWOT item text - covered by Pillar Name"
    ],
    "uncovered": [
      "SWOT item text that is not addressed by any pillar"
    ]
  },
  "foundationAlignment": {
    "score": 80,
    "aligned": [
      "Mission: supported by Pillar Name",
      "Winning Aspiration: supported by Pillar Name"
    ],
    "gaps": [
      "Foundation element not adequately addressed by any pillar"
    ]
  },
  "disciplineAlignment": {
    "score": 85,
    "aligned": [
      "Pillar Name directly supports the competitive discipline focus"
    ],
    "gaps": [
      "Pillar that does not clearly reinforce the competitive discipline"
    ]
  },
  "overallScore": 83,
  "recommendations": [
    "Specific actionable recommendation 1",
    "Specific actionable recommendation 2"
  ]
}

Check 1 (SWOT Coverage): What % of key SWOT items are addressed by at least one pillar?
Check 2 (Foundation Alignment): Do pillars connect back to Purpose (mission), Vision, and Winning Aspiration?
Check 3 (Discipline Alignment): Do the pillars reinforce and enable the selected competitive discipline?

Do not include any text before or after the JSON.`
}
