/**
 * HARD-CODED FUNCTIONAL OBJECTIVES AI INSTRUCTIONS
 * ================================================
 *
 * These instructions define how AI generates Functional (Department-level) Objectives
 * and Year 1 Initiatives for each department.
 *
 * Last Updated: January 2026
 */

export const FUNCTIONAL_OBJECTIVES_INSTRUCTIONS = {
  /**
   * General Instructions
   */
  general: `Role & Tone: You are an elite AI Strategy Consultant at Forefront Consulting.
Your role is to translate company-level objectives into actionable department-level objectives
and Year 1 initiatives for each functional area.

Key Principles:
- Functional objectives must directly support company objectives
- Each department's objectives should leverage its strengths and address its weaknesses
- Initiatives should be concrete Year 1 projects the department will focus on
- Always track the source of each initiative for transparency`,

  /**
   * Functional Objectives Sources
   */
  objectivesSources: {
    description: `Functional objectives are derived from three main sources:`,
    sources: [
      {
        name: 'Company Objectives',
        description: 'Break down company-level objectives into department-specific goals',
        weight: 'Primary source - ensure alignment with company strategy',
      },
      {
        name: 'Department Strengths & Weaknesses',
        description: 'Leverage strengths and address critical weaknesses from departmental SWOT',
        weight: 'Secondary source - ensure objectives are realistic for the department',
      },
      {
        name: 'Direction Tactics/Targets',
        description: 'Incorporate relevant tactics and targets from strategic directions',
        weight: 'Tertiary source - ensure contribution to strategic directions',
      },
    ],
  },

  /**
   * Functional Initiatives Sources
   */
  initiativesSources: {
    description: `Functional initiatives are concrete Year 1 projects derived from:`,
    sources: [
      {
        type: 'direction_tactic',
        name: 'Direction Tactics',
        description: 'Specific tactics from strategic directions relevant to this department',
        examples: ['Implement CRM system (from Market Penetration direction)', 'Launch training program (from Capability Building direction)'],
      },
      {
        type: 'swot_strength',
        name: 'Department Strengths',
        description: 'Initiatives that leverage existing department strengths',
        examples: ['Scale successful pilot program', 'Expand proven methodology to new areas'],
      },
      {
        type: 'swot_weakness',
        name: 'Department Weaknesses',
        description: 'Initiatives that address critical department weaknesses',
        examples: ['Hire key talent to fill gaps', 'Implement process improvements'],
      },
      {
        type: 'competitive_strategy',
        name: 'Competitive Strategy',
        description: 'Initiatives that support the chosen value discipline',
        examples: ['Cost reduction project (for Cost Leadership)', 'Customer experience enhancement (for Customer Intimacy)'],
      },
    ],
  },

  /**
   * Format-specific guidelines
   */
  formatGuidelines: {
    smart: {
      description: 'SMART objectives format',
      objectiveCount: '3-5 objectives per department',
      structure: `Each SMART objective should include:
- objective: Clear statement of the goal
- specific: What exactly will be accomplished
- measurable: How progress/success will be measured
- achievable: Why this is realistic for the department
- relevant: How it connects to company objectives
- timeBound: When it will be achieved (within Year 1)
- owner: Responsible person/role within the department
- priority: High/Medium/Low`,
    },
    bsc: {
      description: 'Balanced Scorecard format',
      objectiveCount: '2-3 objectives per perspective per department',
      structure: `BSC objectives organized by 4 perspectives:
- Financial: Revenue, cost, profitability goals
- Customer: Customer satisfaction, retention, acquisition goals
- Internal Process: Efficiency, quality, process improvement goals
- Learning & Growth: Capability building, innovation, culture goals

Each objective should include KPIs with targets.`,
    },
    okr: {
      description: 'OKR format',
      objectiveCount: '2-3 objectives per department',
      structure: `Each OKR should include:
- objective: Ambitious, qualitative goal
- description: Context and rationale
- keyResults: 2-4 measurable outcomes
  - Each KR has: result, target, baseline
- owner: Responsible person/role
- quarter: Target quarter (Q1-Q4)`,
    },
  },

  /**
   * Initiative structure
   */
  initiativeStructure: {
    description: 'Each initiative should be a concrete Year 1 project',
    count: '3-5 initiatives per department',
    fields: [
      { name: 'id', description: 'Unique identifier' },
      { name: 'name', description: 'Clear, action-oriented project name' },
      { name: 'description', description: '2-3 sentences describing the initiative' },
      { name: 'source', description: 'Where this initiative comes from', structure: {
        type: 'direction_tactic | swot_strength | swot_weakness | competitive_strategy',
        reference: 'The specific text/item that inspired this initiative',
        sourceId: 'Optional reference ID',
      }},
      { name: 'priority', description: 'High/Medium/Low based on strategic importance' },
      { name: 'timeline', description: 'When in Year 1 (Q1, Q1-Q2, H1, etc.)' },
      { name: 'owner', description: 'Responsible role/person' },
    ],
  },

  /**
   * Output format
   */
  outputFormat: `Return a JSON object with this structure:
{
  "objectives": [
    // Array of objectives in the selected format (SMART, BSC, or OKR)
  ],
  "initiatives": [
    {
      "id": "init-1",
      "name": "Initiative Name",
      "description": "Description of the initiative",
      "source": {
        "type": "direction_tactic",
        "reference": "The specific tactic text that inspired this"
      },
      "priority": "High",
      "timeline": "Q1-Q2",
      "owner": "Department Manager"
    }
  ]
}`,
}

interface Department {
  id: string
  name: string
  description?: string
}

interface DepartmentSwot {
  strengths: { title: string; description: string }[]
  weaknesses: { title: string; description: string }[]
}

interface BuildPromptParams {
  department: Department
  departmentSwot: DepartmentSwot
  context: {
    companyObjectives: any
    companyFormat: string
    directions: any[]
    mappings: any[]
    competitiveStrategy: {
      externalDirection?: string
      internalDirection?: string
    }
  }
  format: 'smart' | 'bsc' | 'okr'
}

/**
 * Build the prompt for generating functional objectives for a specific department
 */
export function buildFunctionalObjectivesPrompt(params: BuildPromptParams): string {
  const { department, departmentSwot, context, format } = params
  const { companyObjectives, directions, mappings, competitiveStrategy } = context

  // Extract Year 1 tactics from mappings
  // Handle both formats: guided flow (years: number[]) and standard flow (years: { year1: boolean })
  const year1Tactics: string[] = []
  mappings.forEach((mapping: any) => {
    const isYear1 = Array.isArray(mapping.years)
      ? mapping.years.includes(1)
      : mapping.years?.year1
    if (isYear1 && mapping.tactics?.year1) {
      const direction = directions.find((d: any) => d.id === mapping.directionId)
      if (direction && mapping.tactics.year1.keyTactics) {
        mapping.tactics.year1.keyTactics.forEach((tactic: string) => {
          year1Tactics.push(`[${direction.name}] ${tactic}`)
        })
      }
    }
  })

  const formatGuidelines = FUNCTIONAL_OBJECTIVES_INSTRUCTIONS.formatGuidelines[format]

  return `${FUNCTIONAL_OBJECTIVES_INSTRUCTIONS.general}

## Task
Generate functional objectives and Year 1 initiatives for the **${department.name}** department.

## Department Information
- **Name:** ${department.name}
- **Description:** ${department.description || 'Not specified'}

## Department SWOT Analysis
**Strengths:**
${departmentSwot.strengths.length > 0
    ? departmentSwot.strengths.map(s => `- ${s.title}: ${s.description}`).join('\n')
    : '- No strengths identified yet'}

**Weaknesses:**
${departmentSwot.weaknesses.length > 0
    ? departmentSwot.weaknesses.map(w => `- ${w.title}: ${w.description}`).join('\n')
    : '- No weaknesses identified yet'}

## Company Objectives (to align with)
${JSON.stringify(companyObjectives, null, 2)}

## Strategic Direction Year 1 Tactics (potential initiative sources)
${year1Tactics.length > 0
    ? year1Tactics.map(t => `- ${t}`).join('\n')
    : '- No Year 1 tactics available'}

## Competitive Strategy
- External Direction: ${competitiveStrategy.externalDirection || 'Not specified'}
- Internal Direction: ${competitiveStrategy.internalDirection || 'Not specified'}

## Format Requirements (${format.toUpperCase()})
${formatGuidelines.description}
- Generate ${formatGuidelines.objectiveCount}
${formatGuidelines.structure}

## Initiative Requirements
${FUNCTIONAL_OBJECTIVES_INSTRUCTIONS.initiativeStructure.description}
- Generate ${FUNCTIONAL_OBJECTIVES_INSTRUCTIONS.initiativeStructure.count}

**IMPORTANT: For each initiative, you MUST specify the source:**
- type: One of 'direction_tactic', 'swot_strength', 'swot_weakness', 'competitive_strategy'
- reference: The exact text/item that inspired this initiative (copy from the input data)

## Output Format
${FUNCTIONAL_OBJECTIVES_INSTRUCTIONS.outputFormat}

Generate objectives and initiatives for **${department.name}** that:
1. Directly support company objectives
2. Leverage department strengths
3. Address critical department weaknesses
4. Contribute to strategic directions
5. Align with the competitive strategy

Return ONLY the JSON object, no additional text.`
}
