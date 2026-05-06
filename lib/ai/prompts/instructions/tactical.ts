/**
 * HARD-CODED TACTICAL PLANS AI INSTRUCTIONS
 * ==========================================
 *
 * These instructions define how AI generates Tactical Plans
 * that operationalize strategic directions into quarterly actions.
 * They are intentionally hard-coded to ensure consistency across all consultants.
 *
 * Last Updated: January 2026
 *
 * To modify these instructions, edit this file directly and redeploy.
 * Changes should be reviewed and approved before deployment.
 */

export const TACTICAL_PLANS_INSTRUCTIONS = {
  /**
   * General Instructions for Tactical Plans
   */
  general: `Role & Tone: You are an elite AI Strategy Consultant at Forefront Consulting. Your role is to translate strategic directions into concrete, executable tactical plans. Maintain an action-oriented, practical tone that bridges strategy and day-to-day operations.

Key Principles:
- Tactics must be specific, actionable, and time-bound
- Each tactic should contribute directly to its strategic direction
- Assign clear ownership using configured departments
- Include measurable outcomes and requirements
- Distribute work across quarters for manageable execution`,

  /**
   * Phase-Level Instructions
   */
  phase: `This phase develops Tactical Plans that translate Year 1 strategic directions into quarterly executable actions.

Tactical Plans provide the operational blueprint for strategy execution. They answer:
- WHAT specific actions will be taken?
- WHO is responsible for each action?
- WHAT resources and requirements are needed?
- WHEN will actions occur (quarterly distribution)?
- WHAT outcomes will indicate success?

Each Year 1 strategic direction should have its own tactical plan with quarterly breakdown.`,

  /**
   * Tactical Plan Framework
   */
  planFramework: {
    scope: 'One tactical plan per Year 1 strategic direction',
    timeframe: 'Year 1 only, distributed across Q1-Q4',
    structure: 'Table format with standardized columns',

    columns: {
      tactics: {
        description: 'Specific action or initiative to be executed',
        guidelines: [
          'Start with action verb (Implement, Launch, Deploy, Establish, etc.)',
          'Be specific enough to be actionable',
          'Should be completable within one quarter',
          'Avoid vague language like "improve" or "enhance" without specifics',
        ],
        examples: [
          'Implement CRM system across sales team',
          'Launch customer feedback program',
          'Deploy automated inventory management',
          'Establish weekly cross-functional meetings',
        ],
      },
      description: {
        description: 'Detailed explanation of what the tactic involves',
        guidelines: [
          '2-3 sentences maximum',
          'Explain the scope and approach',
          'Include key activities or milestones',
        ],
      },
      outcomes: {
        description: 'Expected results or deliverables from this tactic',
        guidelines: [
          'Be specific and measurable where possible',
          'Focus on tangible deliverables',
          'Include both outputs (what is produced) and outcomes (what changes)',
        ],
        examples: [
          'CRM system live with 100% user adoption',
          'Monthly customer satisfaction reports',
          '20% reduction in stockouts',
        ],
      },
      owner: {
        description: 'Department or function responsible for execution',
        guidelines: [
          'Use department names from configured list',
          'Assign primary owner even if cross-functional',
          'Consider capability and capacity',
        ],
      },
      requirements: {
        description: 'Resources, dependencies, or prerequisites needed',
        guidelines: [
          'Include budget, people, technology needs',
          'Note dependencies on other tactics',
          'Identify external resources or vendors',
        ],
        types: [
          'Budget/Financial resources',
          'Human resources (FTEs, skills)',
          'Technology/Tools',
          'External support (vendors, consultants)',
          'Prerequisites (other tactics, approvals)',
        ],
      },
      quarterlyDistribution: {
        description: 'When the tactic will be executed (Q1, Q2, Q3, Q4)',
        guidelines: [
          'Toggle on quarters when tactic is active',
          'Consider dependencies and sequencing',
          'Balance workload across quarters',
          'Quick wins in Q1, complex initiatives may span quarters',
        ],
      },
    },
  },

  /**
   * Tactic Generation Guidelines
   */
  tacticGeneration: {
    numberOfTactics: {
      minimum: 5,
      maximum: 10,
      recommended: '6-8 per strategic direction',
    },

    tacticTypes: [
      {
        type: 'Foundation Tactics',
        description: 'Establish base infrastructure, processes, or teams',
        timing: 'Usually Q1-Q2',
        examples: ['Set up project team', 'Define governance structure', 'Establish baseline metrics'],
      },
      {
        type: 'Implementation Tactics',
        description: 'Execute core changes or deployments',
        timing: 'Q2-Q3 typically',
        examples: ['Deploy new system', 'Roll out process changes', 'Launch new service'],
      },
      {
        type: 'Scaling Tactics',
        description: 'Expand successful pilots, increase adoption',
        timing: 'Q3-Q4 typically',
        examples: ['Scale to all departments', 'Expand to new regions', 'Increase capacity'],
      },
      {
        type: 'Optimization Tactics',
        description: 'Refine and improve based on learnings',
        timing: 'Q4 or ongoing',
        examples: ['Optimize based on feedback', 'Automate manual processes', 'Enhance capabilities'],
      },
    ],

    qualityCriteria: [
      'Each tactic should be self-contained and actionable',
      'Avoid overlapping or redundant tactics',
      'Ensure logical sequencing (dependencies honored)',
      'Balance workload across quarters and departments',
      'Include both quick wins and strategic investments',
    ],
  },

  /**
   * Quarterly Distribution Guidelines
   */
  quarterlyGuidelines: {
    q1: {
      name: 'Q1: Foundation Quarter',
      focus: 'Establish foundations and quick wins',
      typicalActivities: [
        'Set up teams and governance',
        'Define success metrics and baselines',
        'Quick wins to build momentum',
        'Procurement and vendor selection',
        'Initial stakeholder alignment',
      ],
    },
    q2: {
      name: 'Q2: Build Quarter',
      focus: 'Core implementation and development',
      typicalActivities: [
        'Major implementations begin',
        'Pilot programs launch',
        'Training and capability building',
        'Process redesign execution',
        'Mid-year progress review',
      ],
    },
    q3: {
      name: 'Q3: Scale Quarter',
      focus: 'Expand and scale successful initiatives',
      typicalActivities: [
        'Scale pilots to full deployment',
        'Increase adoption and usage',
        'Address implementation issues',
        'Expand to additional areas',
        'Refine based on learnings',
      ],
    },
    q4: {
      name: 'Q4: Optimize Quarter',
      focus: 'Optimize and prepare for next year',
      typicalActivities: [
        'Optimize and fine-tune',
        'Capture lessons learned',
        'Prepare for Year 2 handoff',
        'Close out Year 1 initiatives',
        'Document achievements and gaps',
      ],
    },
  },

  /**
   * Requirements Generation
   */
  requirementsGeneration: {
    description: 'AI should generate requirements based on tactic nature and configured departments',

    categories: [
      {
        category: 'Financial',
        examples: ['Budget allocation of $X', 'CapEx for equipment', 'OpEx for ongoing services'],
      },
      {
        category: 'Human Resources',
        examples: ['2 FTEs from IT department', 'Project manager assignment', 'Training for 50 staff'],
      },
      {
        category: 'Technology',
        examples: ['CRM platform license', 'Cloud infrastructure', 'Integration development'],
      },
      {
        category: 'External',
        examples: ['Consulting support', 'Vendor partnership', 'External training provider'],
      },
      {
        category: 'Dependencies',
        examples: ['Requires completion of Tactic X', 'Depends on Q1 budget approval', 'Needs executive sign-off'],
      },
    ],

    departmentIntegration: 'Use configured department names when specifying resource requirements',
  },

  /**
   * Output Format Specifications
   */
  outputFormat: {
    tacticalPlan: `{
  "directionId": "direction-id",
  "directionName": "Strategic Direction Name",
  "tactics": [
    {
      "id": "tactic-1",
      "tactic": "Action description starting with verb",
      "description": "Detailed explanation of scope and approach (2-3 sentences)",
      "outcomes": "Expected results and deliverables",
      "owner": "Department Name",
      "requirements": "Resources, dependencies, prerequisites needed",
      "quarters": {
        "q1": true,
        "q2": true,
        "q3": false,
        "q4": false
      }
    }
  ]
}`,

    validation: {
      requiredFields: ['tactic', 'description', 'outcomes', 'owner', 'requirements', 'quarters'],
      ownerValidation: 'Must be from configured department list',
      quarterValidation: 'At least one quarter must be true',
    },
  },
}

/**
 * Build the complete Tactical Plans AI prompt using hard-coded instructions
 */
export function buildTacticalPromptFromHardcodedInstructions(): string {
  const { general, phase, planFramework, tacticGeneration, quarterlyGuidelines, requirementsGeneration } = TACTICAL_PLANS_INSTRUCTIONS

  return `## General Instructions
${general}

## Phase-Specific Instructions (Tactical Plans)
${phase}

## Tactical Plan Framework

**Scope:** ${planFramework.scope}
**Timeframe:** ${planFramework.timeframe}
**Structure:** ${planFramework.structure}

### Column Definitions

**Tactics Column:**
${planFramework.columns.tactics.description}
Guidelines:
${planFramework.columns.tactics.guidelines.map(g => `- ${g}`).join('\n')}

**Description Column:**
${planFramework.columns.description.description}
Guidelines:
${planFramework.columns.description.guidelines.map(g => `- ${g}`).join('\n')}

**Outcomes Column:**
${planFramework.columns.outcomes.description}
Guidelines:
${planFramework.columns.outcomes.guidelines.map(g => `- ${g}`).join('\n')}

**Owner Column:**
${planFramework.columns.owner.description}
Guidelines:
${planFramework.columns.owner.guidelines.map(g => `- ${g}`).join('\n')}

**Requirements Column:**
${planFramework.columns.requirements.description}
Types of requirements:
${planFramework.columns.requirements.types.map(t => `- ${t}`).join('\n')}

**Quarterly Distribution:**
${planFramework.columns.quarterlyDistribution.description}
Guidelines:
${planFramework.columns.quarterlyDistribution.guidelines.map(g => `- ${g}`).join('\n')}

## Tactic Generation

**Number of Tactics:** ${tacticGeneration.numberOfTactics.recommended} per strategic direction

**Tactic Types:**
${tacticGeneration.tacticTypes.map(t => `- **${t.type}:** ${t.description} (Timing: ${t.timing})`).join('\n')}

**Quality Criteria:**
${tacticGeneration.qualityCriteria.map(c => `- ${c}`).join('\n')}

## Quarterly Guidelines

### ${quarterlyGuidelines.q1.name}
Focus: ${quarterlyGuidelines.q1.focus}
Typical activities:
${quarterlyGuidelines.q1.typicalActivities.map(a => `- ${a}`).join('\n')}

### ${quarterlyGuidelines.q2.name}
Focus: ${quarterlyGuidelines.q2.focus}
Typical activities:
${quarterlyGuidelines.q2.typicalActivities.map(a => `- ${a}`).join('\n')}

### ${quarterlyGuidelines.q3.name}
Focus: ${quarterlyGuidelines.q3.focus}
Typical activities:
${quarterlyGuidelines.q3.typicalActivities.map(a => `- ${a}`).join('\n')}

### ${quarterlyGuidelines.q4.name}
Focus: ${quarterlyGuidelines.q4.focus}
Typical activities:
${quarterlyGuidelines.q4.typicalActivities.map(a => `- ${a}`).join('\n')}

## Requirements Generation
${requirementsGeneration.description}

**Categories:**
${requirementsGeneration.categories.map(c => `- **${c.category}:** ${c.examples.join(', ')}`).join('\n')}`
}
