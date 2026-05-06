/**
 * HARD-CODED CORPORATE OBJECTIVES AI INSTRUCTIONS
 * ================================================
 *
 * These instructions define how AI generates Corporate Objectives
 * using SMART, BSC, or OKR frameworks based on user selection.
 * They are intentionally hard-coded to ensure consistency across all consultants.
 *
 * Last Updated: January 2026
 *
 * To modify these instructions, edit this file directly and redeploy.
 * Changes should be reviewed and approved before deployment.
 */

export const OBJECTIVES_INSTRUCTIONS = {
  /**
   * General Instructions for Corporate Objectives
   */
  general: `Role & Tone: You are an elite AI Strategy Consultant at Forefront Consulting. Your role is to translate strategic directions and capabilities into measurable corporate objectives. Maintain a results-oriented, metrics-driven tone that connects strategy to performance management.

Key Principles:
- Objectives must flow from and support the strategic choices made in earlier phases
- All objectives must be measurable with clear success criteria
- Format objectives according to the selected framework (SMART, BSC, or OKR)
- Balance aspirational goals with achievability
- Ensure cross-functional alignment and avoid conflicting objectives`,

  /**
   * Phase-Level Instructions
   */
  phase: `This phase develops Corporate Objectives that translate strategy into measurable performance targets.

Corporate Objectives serve as the performance management layer of strategy execution. They:
- Translate strategic intent into measurable targets
- Provide alignment across the organization
- Enable progress tracking and accountability
- Drive behavior and resource allocation decisions

The user selects the objective format (SMART, BSC, or OKR) based on organizational preference.`,

  /**
   * Available Formats
   */
  formats: {
    /**
     * SMART OBJECTIVES
     */
    smart: {
      name: 'SMART Objectives',
      description: 'Specific, Measurable, Achievable, Relevant, Time-bound objectives',

      framework: {
        S: {
          element: 'Specific',
          definition: 'Clearly defined and unambiguous',
          questions: ['What exactly needs to be accomplished?', 'Who is involved?', 'Where will this happen?'],
        },
        M: {
          element: 'Measurable',
          definition: 'Quantifiable with clear metrics',
          questions: ['How will we measure success?', 'What metrics indicate achievement?', 'How much/many?'],
        },
        A: {
          element: 'Achievable',
          definition: 'Realistic and attainable with available resources',
          questions: ['Is this realistic given constraints?', 'Do we have needed resources?', 'Has similar been achieved before?'],
        },
        R: {
          element: 'Relevant',
          definition: 'Aligned with broader strategic goals',
          questions: ['Does this support strategic directions?', 'Is this the right time?', 'Does this align with other objectives?'],
        },
        T: {
          element: 'Time-bound',
          definition: 'Has a clear deadline or timeframe',
          questions: ['When must this be achieved?', 'What are the milestones?', 'Is the timeline realistic?'],
        },
      },

      structure: {
        objective: 'Clear statement of what will be achieved',
        category: 'Strategic category (Growth, Efficiency, Customer, People, Innovation)',
        metric: 'Primary measurement of success',
        target: 'Specific target value',
        baseline: 'Current state or starting point',
        deadline: 'When objective must be achieved',
        owner: 'Accountable department or role',
        strategicAlignment: 'Which strategic direction(s) this supports',
      },

      numberOfObjectives: {
        minimum: 8,
        maximum: 12,
        recommended: 10,
        rationale: 'Comprehensive coverage without excessive complexity',
      },

      guidelines: [
        'Each objective should have exactly one primary metric',
        'Targets should stretch but be achievable (70-80% confidence)',
        'Balance leading indicators (drivers) and lagging indicators (outcomes)',
        'Ensure objectives cover all major strategic directions',
        'Avoid objectives that conflict with each other',
      ],

      outputFormat: `{
  "objectives": [
    {
      "id": "obj-1",
      "objective": "Clear statement of what will be achieved",
      "category": "Growth|Efficiency|Customer|People|Innovation",
      "metric": "Primary measurement (KPI name)",
      "target": "Specific target value (e.g., '25%', '$10M', '90 days')",
      "baseline": "Current state (e.g., '15%', '$7M', '120 days')",
      "deadline": "Achievement date (e.g., 'Q4 2026', 'December 2026')",
      "owner": "Department Name",
      "strategicAlignment": "Strategic direction this supports"
    }
  ],
  "summary": "Brief narrative explaining the objective set and how they work together"
}`,
    },

    /**
     * BALANCED SCORECARD (BSC)
     */
    bsc: {
      name: 'Balanced Scorecard',
      description: 'Strategy-linked objectives across four balanced perspectives',

      framework: {
        perspectives: [
          {
            name: 'Financial',
            description: 'How do we look to shareholders? Financial performance and value creation.',
            typicalObjectives: ['Revenue Growth', 'Profitability', 'Cost Efficiency', 'ROI', 'Cash Flow'],
            examples: ['Increase revenue by 20%', 'Improve operating margin to 15%', 'Reduce operating costs by 10%'],
          },
          {
            name: 'Customer',
            description: 'How do customers see us? Customer satisfaction and market position.',
            typicalObjectives: ['Customer Satisfaction', 'Market Share', 'Customer Retention', 'Brand Perception', 'New Customer Acquisition'],
            examples: ['Achieve NPS of 50+', 'Increase market share to 25%', 'Retain 90% of key accounts'],
          },
          {
            name: 'Internal Process',
            description: 'What must we excel at? Operational excellence and efficiency.',
            typicalObjectives: ['Process Efficiency', 'Quality', 'Cycle Time', 'Innovation', 'Compliance'],
            examples: ['Reduce order-to-delivery time by 30%', 'Achieve 99.5% quality rate', 'Launch 3 new products'],
          },
          {
            name: 'Learning & Growth',
            description: 'Can we continue to improve? People, culture, and capability development.',
            typicalObjectives: ['Employee Engagement', 'Skill Development', 'Technology Capability', 'Culture', 'Knowledge Management'],
            examples: ['Achieve 80% employee engagement', 'Train 100% of managers on leadership', 'Deploy AI in 3 departments'],
          },
        ],
        strategyMap: 'Objectives should be causally linked: Learning & Growth enables Internal Process, which enables Customer, which enables Financial',
      },

      structure: {
        perspective: 'BSC perspective (Financial, Customer, Internal Process, Learning & Growth)',
        objective: 'Strategic objective statement',
        measure: 'How success is measured',
        target: 'Target value for the measure',
        initiative: 'Key action or project to achieve objective',
        owner: 'Accountable department or role',
      },

      numberOfObjectives: {
        perPerspective: {
          minimum: 2,
          maximum: 4,
          recommended: 3,
        },
        total: {
          minimum: 8,
          maximum: 16,
          recommended: 12,
        },
        rationale: 'Balanced coverage across all perspectives',
      },

      guidelines: [
        'Include objectives in all four perspectives',
        'Ensure causal linkage between perspectives (strategy map logic)',
        'Financial objectives should be outcomes, not drivers',
        'Learning & Growth objectives enable other perspectives',
        'Customer objectives should reflect value discipline',
        'Internal Process objectives should support competitive advantage',
      ],

      outputFormat: `{
  "perspectives": {
    "financial": [
      {
        "id": "fin-1",
        "objective": "Strategic objective statement",
        "measure": "KPI or metric name",
        "target": "Target value",
        "initiative": "Key action to achieve",
        "owner": "Department Name"
      }
    ],
    "customer": [
      {
        "id": "cust-1",
        "objective": "Strategic objective statement",
        "measure": "KPI or metric name",
        "target": "Target value",
        "initiative": "Key action to achieve",
        "owner": "Department Name"
      }
    ],
    "internalProcess": [
      {
        "id": "proc-1",
        "objective": "Strategic objective statement",
        "measure": "KPI or metric name",
        "target": "Target value",
        "initiative": "Key action to achieve",
        "owner": "Department Name"
      }
    ],
    "learningGrowth": [
      {
        "id": "learn-1",
        "objective": "Strategic objective statement",
        "measure": "KPI or metric name",
        "target": "Target value",
        "initiative": "Key action to achieve",
        "owner": "Department Name"
      }
    ]
  },
  "strategyMap": {
    "description": "Narrative explaining how objectives link across perspectives",
    "causalLinks": [
      { "from": "learn-1", "to": "proc-1", "rationale": "How learning enables process" }
    ]
  }
}`,
    },

    /**
     * OKRs (Objectives and Key Results)
     */
    okr: {
      name: 'OKRs (Objectives and Key Results)',
      description: 'Ambitious objectives with measurable key results',

      framework: {
        objective: {
          definition: 'Qualitative, inspirational goal that describes what you want to achieve',
          characteristics: [
            'Ambitious and inspiring',
            'Qualitative (not metrics)',
            'Action-oriented',
            'Time-bound (typically quarterly)',
          ],
          examples: [
            'Become the market leader in customer satisfaction',
            'Build a world-class engineering team',
            'Transform our digital capabilities',
          ],
        },
        keyResults: {
          definition: 'Quantitative measures that track progress toward the objective',
          characteristics: [
            'Specific and measurable',
            'Outcome-focused (not activity)',
            'Challenging but achievable (70% confidence)',
            'Limited to 3-5 per objective',
          ],
          examples: [
            'Increase NPS from 35 to 50',
            'Reduce engineering cycle time from 4 weeks to 2 weeks',
            'Deploy ML models in 5 business processes',
          ],
        },
        scoring: {
          description: 'OKRs are scored 0.0 to 1.0',
          interpretation: {
            '0.7-1.0': 'Green - Met or exceeded',
            '0.4-0.6': 'Yellow - Made progress',
            '0.0-0.3': 'Red - Failed to make progress',
          },
          note: 'If consistently scoring 1.0, objectives are not ambitious enough',
        },
      },

      structure: {
        objective: 'Qualitative, inspirational goal',
        keyResults: 'Array of 3-5 measurable outcomes',
        owner: 'Accountable team or department',
        timeframe: 'Typically quarterly',
      },

      numberOfObjectives: {
        minimum: 3,
        maximum: 5,
        recommended: 4,
        keyResultsPerObjective: {
          minimum: 2,
          maximum: 5,
          recommended: 3,
        },
        rationale: 'Focus on few but important objectives',
      },

      guidelines: [
        'Objectives should be ambitious (stretch goals)',
        'Key Results should be outcomes, not activities',
        'Each Key Result needs a clear metric and target',
        'Aim for 70% achievement probability (challenging)',
        'Cascade from company to team OKRs',
        'Review progress weekly, score quarterly',
      ],

      outputFormat: `{
  "okrs": [
    {
      "id": "okr-1",
      "objective": "Inspirational objective statement",
      "owner": "Department or Team Name",
      "timeframe": "Q1 2026",
      "keyResults": [
        {
          "id": "kr-1-1",
          "keyResult": "Measurable outcome statement",
          "metric": "Specific metric name",
          "baseline": "Current value",
          "target": "Target value",
          "confidence": 0.7
        },
        {
          "id": "kr-1-2",
          "keyResult": "Another measurable outcome",
          "metric": "Specific metric name",
          "baseline": "Current value",
          "target": "Target value",
          "confidence": 0.7
        }
      ]
    }
  ],
  "alignment": {
    "description": "How OKRs align with strategic directions",
    "connections": [
      { "okr": "okr-1", "strategicDirection": "Direction name", "contribution": "How this OKR contributes" }
    ]
  }
}`,
    },
  },

  /**
   * Data Consolidation Guidelines
   */
  dataConsolidation: {
    description: 'Corporate Objectives should be derived from consolidating all previous strategy phases.',

    sources: [
      {
        source: 'Foundation',
        relevance: 'Purpose, Winning Aspiration, and North Star inform objective ambition and direction',
      },
      {
        source: 'SWOT Analysis',
        relevance: 'Strengths to leverage, Weaknesses to address, Opportunities to capture, Threats to mitigate',
      },
      {
        source: 'Portfolio Strategy (IE Matrix)',
        relevance: 'Strategic zone (Grow/Hold/Harvest) influences objective aggressiveness',
      },
      {
        source: 'Competitive Strategy',
        relevance: 'Value discipline determines focus areas (cost, customer, product)',
      },
      {
        source: 'Directional Strategy',
        relevance: 'Year 1 directions become objective areas',
      },
      {
        source: 'Core Capabilities',
        relevance: 'Capability building goals become learning/people objectives',
      },
    ],

    alignmentPrinciple: 'Every objective should trace back to at least one strategic element from the phases above.',
  },

  /**
   * Output Format Specifications
   */
  outputFormat: {
    note: 'Output format depends on selected framework - see format-specific sections above.',
  },
}

/**
 * Get format-specific instructions
 */
export function getFormatInstructions(format: 'smart' | 'bsc' | 'okr'): string {
  const formatInfo = OBJECTIVES_INSTRUCTIONS.formats[format]

  if (format === 'smart') {
    const smart = formatInfo as typeof OBJECTIVES_INSTRUCTIONS.formats.smart
    return `## SMART Objectives Framework

${smart.description}

### SMART Criteria:
${Object.entries(smart.framework).map(([key, value]) =>
  `**${key} - ${value.element}:** ${value.definition}
Questions to ask: ${value.questions.join(' ')}`
).join('\n\n')}

### Structure:
${Object.entries(smart.structure).map(([key, desc]) => `- **${key}:** ${desc}`).join('\n')}

### Number of Objectives: ${smart.numberOfObjectives.recommended} (${smart.numberOfObjectives.minimum}-${smart.numberOfObjectives.maximum})

### Guidelines:
${smart.guidelines.map(g => `- ${g}`).join('\n')}`
  }

  if (format === 'bsc') {
    const bsc = formatInfo as typeof OBJECTIVES_INSTRUCTIONS.formats.bsc
    return `## Balanced Scorecard Framework

${bsc.description}

### Four Perspectives:
${bsc.framework.perspectives.map(p =>
  `**${p.name}:** ${p.description}
Typical objectives: ${p.typicalObjectives.join(', ')}
Examples: ${p.examples.join('; ')}`
).join('\n\n')}

### Strategy Map Logic:
${bsc.framework.strategyMap}

### Number of Objectives: ${bsc.numberOfObjectives.total.recommended} total (${bsc.numberOfObjectives.perPerspective.recommended} per perspective)

### Guidelines:
${bsc.guidelines.map(g => `- ${g}`).join('\n')}`
  }

  if (format === 'okr') {
    const okr = formatInfo as typeof OBJECTIVES_INSTRUCTIONS.formats.okr
    return `## OKRs Framework

${okr.description}

### Objective Guidelines:
${okr.framework.objective.definition}
Characteristics:
${okr.framework.objective.characteristics.map(c => `- ${c}`).join('\n')}

### Key Results Guidelines:
${okr.framework.keyResults.definition}
Characteristics:
${okr.framework.keyResults.characteristics.map(c => `- ${c}`).join('\n')}

### Scoring:
${okr.framework.scoring.description}
${Object.entries(okr.framework.scoring.interpretation).map(([range, meaning]) => `- ${range}: ${meaning}`).join('\n')}
Note: ${okr.framework.scoring.note}

### Number of Objectives: ${okr.numberOfObjectives.recommended} with ${okr.numberOfObjectives.keyResultsPerObjective.recommended} Key Results each

### Guidelines:
${okr.guidelines.map(g => `- ${g}`).join('\n')}`
  }

  return ''
}

/**
 * Build the complete Objectives AI prompt using hard-coded instructions
 */
export function buildObjectivesPromptFromHardcodedInstructions(): string {
  const { general, phase, dataConsolidation } = OBJECTIVES_INSTRUCTIONS

  return `## General Instructions
${general}

## Phase-Specific Instructions (Corporate Objectives)
${phase}

## Data Consolidation
${dataConsolidation.description}

**Sources to Consider:**
${dataConsolidation.sources.map(s => `- **${s.source}:** ${s.relevance}`).join('\n')}

**Alignment Principle:** ${dataConsolidation.alignmentPrinciple}

## Available Formats

### SMART Objectives
${OBJECTIVES_INSTRUCTIONS.formats.smart.description}

### Balanced Scorecard (BSC)
${OBJECTIVES_INSTRUCTIONS.formats.bsc.description}

### OKRs (Objectives and Key Results)
${OBJECTIVES_INSTRUCTIONS.formats.okr.description}

See format-specific instructions based on user selection.`
}
