/**
 * HARD-CODED CORE CAPABILITIES AI INSTRUCTIONS
 * =============================================
 *
 * These instructions define how AI generates:
 * - Option 1: Core Capabilities (reactive enablers)
 * - Option 2: Internal Pillars (proactive transformation)
 * - Option 3: Cross-Cutting Enablers (support layer)
 *
 * They are intentionally hard-coded to ensure consistency across all consultants.
 *
 * Last Updated: January 2026
 *
 * To modify these instructions, edit this file directly and redeploy.
 * Changes should be reviewed and approved before deployment.
 */

// ============================================================================
// SHARED: UNIFIED CATEGORIES AND INPUT SOURCES
// ============================================================================

/**
 * Unified 6 Categories (Used by both Core Capabilities and Internal Pillars)
 */
export const UNIFIED_CATEGORIES = [
  {
    id: 'technology_digital',
    name: 'Technology & Digital',
    description: 'Digital transformation, data & analytics, automation, systems modernization, AI adoption',
    examples: ['Digital Operations Transformation', 'Enterprise Data Platform', 'Automation Excellence'],
  },
  {
    id: 'people_talent',
    name: 'People & Talent',
    description: 'Workforce development, leadership, skills transformation, talent management, succession planning',
    examples: ['Leadership Pipeline Excellence', 'Workforce Skills Transformation', 'Talent Management Framework'],
  },
  {
    id: 'operations_process',
    name: 'Operations & Process',
    description: 'Process excellence, operational efficiency, quality management, supply chain optimization',
    examples: ['Operational Efficiency Framework', 'Quality Excellence Program', 'Supply Chain Optimization'],
  },
  {
    id: 'culture_organization',
    name: 'Culture & Organization',
    description: 'Culture transformation, organizational change, values alignment, ways of working',
    examples: ['Customer-Centric Culture', 'Agile Organization Framework', 'Change Management Capability'],
  },
  {
    id: 'finance_capital',
    name: 'Finance & Capital',
    description: 'Financial transformation, cost optimization, capital management, financial systems',
    examples: ['Cost Excellence Framework', 'Financial Planning Capability', 'Working Capital Optimization'],
  },
  {
    id: 'market_innovation',
    name: 'Market & Innovation',
    description: 'Customer centricity, market intelligence, innovation capability, R&D excellence',
    examples: ['Customer Intelligence Capability', 'Innovation Management Framework', 'Market Insights Platform'],
  },
]

/**
 * Unified Input Sources (Used by both Core Capabilities and Internal Pillars)
 */
export const UNIFIED_INPUT_SOURCES = {
  swotWeaknesses: {
    name: 'SWOT Weaknesses',
    description: 'Systemic internal weaknesses that need addressing',
    coreCapabilitiesUse: 'Identify capability gaps to close',
    internalPillarsUse: 'Identify domains requiring major transformation',
  },
  hinderingFactors: {
    name: 'Hindering Factors',
    description: 'Internal obstacles blocking strategy execution',
    coreCapabilitiesUse: 'Internal obstacles blocking execution point to capability needs',
    internalPillarsUse: 'Obstacles significant enough for strategic transformation',
  },
  competitiveDiscipline: {
    name: 'Competitive Discipline',
    description: 'The chosen value discipline (BTC/BTS/BP)',
    coreCapabilitiesUse: 'Capabilities required to execute the chosen discipline',
    internalPillarsUse: 'Transformation needed to truly embody the discipline',
  },
  strategicDirections: {
    name: 'Strategic Directions',
    description: 'Year 1 strategic directions from directional strategy',
    coreCapabilitiesUse: 'Capabilities enabling Year 1 directions',
    internalPillarsUse: 'Internal changes enabling multiple directions',
  },
  foundationElements: {
    name: 'Foundation Elements',
    description: 'Purpose, Values, and Winning Aspiration from Phase 1',
    coreCapabilitiesUse: 'Alignment with organizational values and purpose',
    internalPillarsUse: 'Alignment with values, purpose, and winning aspiration',
  },
}

/**
 * Unified Structure Elements (Same for both options)
 */
export const UNIFIED_STRUCTURE = {
  name: {
    description: 'Descriptive title that conveys scope and intent',
    guidelines: ['Use 3-5 words', 'Be specific to organization context', 'Avoid too generic or too specific'],
    badExamples: ['Digital Transformation', 'People Development', 'Process Excellence'],
    goodExamples: ['Digital Operations Excellence', 'Leadership Pipeline Capability', 'Customer Intelligence Framework'],
    tooSpecificExamples: [
      'End-to-End Supply Chain Digitization Platform with AI Analytics',
      'Next-Generation Cross-Functional Leadership Development Program',
    ],
  },
  description: {
    description: 'Clear explanation of what it is and why it matters',
    guidelines: ['1-2 paragraphs', 'Explain strategic significance', 'Connect to organizational value'],
  },
  category: {
    description: 'One of the 6 unified categories',
    options: ['Technology & Digital', 'People & Talent', 'Operations & Process', 'Culture & Organization', 'Finance & Capital', 'Market & Innovation'],
  },
  keyMeasures: {
    description: 'Success metrics for Year 1',
    guidelines: ['3-5 measures', 'Mix of quantitative and qualitative', 'Measurable and trackable'],
  },
  keyTactics: {
    description: 'Development actions for Year 1',
    guidelines: ['3-5 concrete actions', 'Mix of quick wins and foundational work', 'Actionable and specific'],
  },
  owner: {
    description: 'Accountable function/role',
    guidelines: ['Single point of accountability', 'Senior enough to drive change', 'Cross-functional coordination expected'],
  },
  rationale: {
    description: 'Strategic link to inputs',
    elements: {
      strategiesEnabled: 'Which directions or strategies this enables',
      weaknessesAddressed: 'Which weaknesses or hindering factors this addresses',
    },
  },
}

// ============================================================================
// OPTION 1: CORE CAPABILITIES (Reactive Enablers)
// ============================================================================

export const CORE_CAPABILITIES_INSTRUCTIONS = {
  /**
   * General Instructions for Core Capabilities
   */
  general: `Role & Tone: You are an elite AI Strategy Consultant at Forefront Consulting. Your role is to identify the critical organizational capabilities required to execute the chosen strategy. Maintain a practical, implementation-focused tone that connects strategy to organizational development.

Key Principles:
- Core Capabilities are REACTIVE - derived from strategic requirements and organizational gaps
- Capabilities must have company-wide strategic significance, not just departmental scope
- Each capability should directly enable strategic execution
- Address gaps identified in SWOT weaknesses and hindering factors
- Balance aspirational capabilities with practical buildability
- Assign clear ownership while recognizing cross-functional nature`,

  /**
   * Phase-Level Instructions
   */
  phase: `This phase identifies Core Capabilities that the organization must build or strengthen to successfully execute its strategic choices.

Core Capabilities are REACTIVE ENABLERS - they answer: "What do we NEED to build to execute our strategy?"

Core Capabilities bridge the gap between strategic intent and organizational readiness. They are NOT:
- Day-to-day operational tasks
- Department-specific improvements
- Quick fixes or tactical adjustments
- Proactive transformation choices (use Internal Pillars for that)

They ARE:
- Company-wide capability gaps to close
- Strategic enablers derived from strategy requirements
- Foundational investments in organizational capacity
- Responses to identified weaknesses and hindering factors`,

  /**
   * Core Capabilities Framework
   */
  capabilitiesFramework: {
    definition: `A Core Capability is an internal organizational competency that the organization must build or strengthen to successfully execute its strategic choices. Core Capabilities are REACTIVE - derived from strategy requirements and organizational gaps.`,

    characteristics: [
      'Reactive nature - derived from strategy requirements, not proactive choices',
      'Company-wide impact - affects multiple functions, not just one department',
      'Gap closure - addresses weaknesses and hindering factors blocking execution',
      'Strategic enablement - directly enables competitive discipline and directions',
      'Measurable progress - can track development through specific measures',
    ],

    numberOfCapabilities: {
      minimum: 3,
      maximum: 5,
      recommended: 4,
      rationale: 'Focused enough for real investment while covering key strategic needs',
    },
  },

  /**
   * Input Sources (Unified)
   */
  inputSources: UNIFIED_INPUT_SOURCES,

  /**
   * Categories (Unified 6)
   */
  categories: UNIFIED_CATEGORIES,

  /**
   * Capability Structure (Unified)
   */
  capabilityStructure: {
    elements: {
      name: {
        ...UNIFIED_STRUCTURE.name,
        examples: ['Operational Efficiency Framework', 'Customer Intelligence Capability', 'Digital Integration Platform'],
      },
      description: UNIFIED_STRUCTURE.description,
      category: UNIFIED_STRUCTURE.category,
      keyMeasures: {
        ...UNIFIED_STRUCTURE.keyMeasures,
        examples: {
          quantitative: ['Reduce process cycle time by 30%', 'Achieve 90% customer satisfaction'],
          qualitative: ['Cross-functional collaboration improved', 'Capability embedded in 3+ departments'],
        },
      },
      keyTactics: {
        ...UNIFIED_STRUCTURE.keyTactics,
        examples: ['Implement training program', 'Deploy technology platform', 'Establish center of excellence'],
      },
      owner: UNIFIED_STRUCTURE.owner,
      rationale: UNIFIED_STRUCTURE.rationale,
    },
  },

  /**
   * Alignment with Value Disciplines
   */
  disciplineAlignment: {
    btc: {
      discipline: 'Best Total Cost / Operational Excellence',
      priorityCapabilities: [
        'Process Excellence - systematic approach to operational efficiency',
        'Cost Management - disciplined approach to cost optimization',
        'Supply Chain Excellence - end-to-end supply chain optimization',
        'Quality Management - consistent quality with efficiency',
        'Automation - technology-enabled efficiency',
      ],
    },
    bts: {
      discipline: 'Best Total Solution / Customer Intimacy',
      priorityCapabilities: [
        'Customer Intelligence - deep understanding of customer needs',
        'Solution Design - ability to create customized offerings',
        'Relationship Management - building long-term partnerships',
        'Service Excellence - exceptional customer experience delivery',
        'Knowledge Management - capturing and applying customer insights',
      ],
    },
    bp: {
      discipline: 'Best Product / Product Leadership',
      priorityCapabilities: [
        'Innovation Management - systematic approach to innovation',
        'R&D Excellence - strong research and development capability',
        'Technology Leadership - cutting-edge technology adoption',
        'Quality Leadership - premium quality standards',
        'Talent Excellence - attracting and retaining top talent',
      ],
    },
  },

  /**
   * Output Format Specifications
   */
  outputFormat: {
    capabilities: `{
  "capabilities": [
    {
      "id": "cap_1",
      "name": "Capability Name (3-5 words)",
      "description": "Clear description of what this capability entails and why it matters strategically (1-2 paragraphs)",
      "category": "Technology & Digital | People & Talent | Operations & Process | Culture & Organization | Finance & Capital | Market & Innovation",
      "keyMeasures": [
        "Year 1 success metric 1",
        "Year 1 success metric 2",
        "..."
      ],
      "keyTactics": [
        "Year 1 development action 1",
        "Year 1 development action 2",
        "..."
      ],
      "owner": "Accountable Function",
      "rationale": {
        "strategiesEnabled": ["Direction or strategy this enables"],
        "weaknessesAddressed": ["Weakness or hindering factor this addresses"]
      }
    }
  ]
}`,
  },
}

/**
 * Get discipline-specific capability priorities
 */
export function getDisciplineCapabilityPriorities(discipline: 'btc' | 'bts' | 'bp'): string {
  const alignment = CORE_CAPABILITIES_INSTRUCTIONS.disciplineAlignment[discipline]
  return `**Priority Capabilities for ${alignment.discipline}:**
${alignment.priorityCapabilities.map((c, i) => `${i + 1}. ${c}`).join('\n')}`
}

/**
 * Build the complete Core Capabilities AI prompt using hard-coded instructions
 */
export function buildCapabilitiesPromptFromHardcodedInstructions(): string {
  const { general, phase, capabilitiesFramework, inputSources, categories, capabilityStructure, disciplineAlignment } = CORE_CAPABILITIES_INSTRUCTIONS

  return `## General Instructions
${general}

## Phase-Specific Instructions (Core Capabilities)
${phase}

## Core Capabilities Framework

**Definition:** ${capabilitiesFramework.definition}

**Characteristics:**
${capabilitiesFramework.characteristics.map(c => `- ${c}`).join('\n')}

**Number of Capabilities:** ${capabilitiesFramework.numberOfCapabilities.minimum}-${capabilitiesFramework.numberOfCapabilities.maximum} (recommended: ${capabilitiesFramework.numberOfCapabilities.recommended})

## Input Sources (What Informs Capability Identification)

1. **${inputSources.swotWeaknesses.name}** - ${inputSources.swotWeaknesses.coreCapabilitiesUse}
2. **${inputSources.hinderingFactors.name}** - ${inputSources.hinderingFactors.coreCapabilitiesUse}
3. **${inputSources.competitiveDiscipline.name}** - ${inputSources.competitiveDiscipline.coreCapabilitiesUse}
4. **${inputSources.strategicDirections.name}** - ${inputSources.strategicDirections.coreCapabilitiesUse}
5. **${inputSources.foundationElements.name}** - ${inputSources.foundationElements.coreCapabilitiesUse}

## Categories (6 Unified)

${categories.map((cat, i) => `${i + 1}. **${cat.name}:** ${cat.description}`).join('\n')}

## Capability Structure

Each capability must include:

### Name (3-5 words, balanced)
${capabilityStructure.elements.name.description}
**Good Examples:** ${capabilityStructure.elements.name.goodExamples.join(', ')}
**Avoid (Too Generic):** ${capabilityStructure.elements.name.badExamples.join(', ')}
**Avoid (Too Specific):** ${UNIFIED_STRUCTURE.name.tooSpecificExamples.join(', ')}

### Description
${capabilityStructure.elements.description.description}

### Category
One of: ${capabilityStructure.elements.category.options.join(', ')}

### Key Measures (Year 1)
${capabilityStructure.elements.keyMeasures.description}
Guidelines: ${capabilityStructure.elements.keyMeasures.guidelines.join('; ')}

### Key Tactics (Year 1)
${capabilityStructure.elements.keyTactics.description}
Guidelines: ${capabilityStructure.elements.keyTactics.guidelines.join('; ')}

### Owner
${capabilityStructure.elements.owner.description}

### Rationale
${capabilityStructure.elements.rationale.description}

## Discipline-Specific Priorities

### Best Total Cost (Operational Excellence)
${disciplineAlignment.btc.priorityCapabilities.map(c => `- ${c}`).join('\n')}

### Best Total Solution (Customer Intimacy)
${disciplineAlignment.bts.priorityCapabilities.map(c => `- ${c}`).join('\n')}

### Best Product (Product Leadership)
${disciplineAlignment.bp.priorityCapabilities.map(c => `- ${c}`).join('\n')}`
}

// ============================================================================
// OPTION 2: INTERNAL PILLARS (Proactive Transformation)
// ============================================================================

export const INTERNAL_PILLARS_INSTRUCTIONS = {
  /**
   * General Instructions for Internal Pillars
   */
  general: `Role & Tone: You are an elite AI Strategy Consultant at Forefront Consulting. Your role is to define major internal transformation initiatives that are strategic priorities in their own right. Maintain a transformation-focused tone that treats internal change as strategic choice, not just enablement.

Key Principles:
- Internal Pillars are PROACTIVE - strategic choices about internal transformation
- Internal Pillars ARE strategic choices, not just support for external strategy
- Each pillar represents a major multi-year transformation initiative
- Use descriptive names specific to the organization (3-5 words)
- Assign clear ownership with accountability for transformation outcomes`,

  /**
   * Phase-Level Instructions
   */
  phase: `This phase identifies Internal Pillars - proactive strategic transformation initiatives that are priorities in their own right.

Internal Pillars are PROACTIVE TRANSFORMATION - they answer: "What transformation do we CHOOSE to prioritize?"

Internal Pillars are different from Core Capabilities:
- Core Capabilities are REACTIVE - derived from gaps, closing what's missing
- Internal Pillars are PROACTIVE - strategic choices to transform, part of the strategy itself

Internal Pillars:
- Are part of the strategy, not just enablers
- Represent major multi-year transformation programs
- Are strategic investments in organizational change
- Have the same structure as Core Capabilities for consistency`,

  /**
   * Internal Pillars Framework
   */
  pillarsFramework: {
    definition: `An Internal Pillar is a proactive strategic transformation initiative that is a priority in its own right. Internal Pillars are PROACTIVE - they represent strategic choices about what internal transformation to drive, not just gap-closing.`,

    characteristics: [
      'Proactive nature - strategic choices, not reactive gap-closing',
      'Part of strategy - transformation initiatives that ARE the internal strategy',
      'Multi-year scope - major transformation programs',
      'Company-wide impact - affects multiple functions',
      'Measurable outcomes - trackable through measures and tactics',
    ],

    numberOfPillars: {
      minimum: 3,
      maximum: 5,
      recommended: 4,
      rationale: 'Focused enough for real transformation investment while covering key internal priorities',
    },
  },

  /**
   * Input Sources (Unified - same sources, different use)
   */
  inputSources: UNIFIED_INPUT_SOURCES,

  /**
   * Categories (Unified 6)
   */
  categories: UNIFIED_CATEGORIES,

  /**
   * Pillar Structure (Unified with Core Capabilities)
   */
  pillarStructure: {
    elements: {
      name: {
        ...UNIFIED_STRUCTURE.name,
        examples: ['Digital Operations Transformation', 'Leadership Excellence Program', 'Customer-Centric Culture Initiative'],
      },
      description: UNIFIED_STRUCTURE.description,
      category: UNIFIED_STRUCTURE.category,
      keyMeasures: {
        ...UNIFIED_STRUCTURE.keyMeasures,
        examples: {
          quantitative: ['Digital maturity score increase by 40%', 'Leadership pipeline filled at 90%'],
          qualitative: ['Culture survey shows customer focus improvement', 'Transformation milestones achieved'],
        },
      },
      keyTactics: {
        ...UNIFIED_STRUCTURE.keyTactics,
        examples: ['Launch transformation program', 'Deploy new operating model', 'Implement cultural change initiative'],
      },
      owner: UNIFIED_STRUCTURE.owner,
      rationale: {
        description: 'Strategic link to inputs',
        elements: {
          directionsEnabled: 'Which external directions this pillar enables',
          strategicValue: 'Why this transformation is strategically important',
        },
      },
    },
  },

  /**
   * Output Format
   */
  outputFormat: {
    pillars: `{
  "pillars": [
    {
      "id": "pillar_1",
      "name": "Pillar Name (3-5 words)",
      "description": "Clear explanation of transformation scope and outcomes (1-2 paragraphs)",
      "category": "Technology & Digital | People & Talent | Operations & Process | Culture & Organization | Finance & Capital | Market & Innovation",
      "keyMeasures": [
        "Year 1 success metric 1",
        "Year 1 success metric 2",
        "..."
      ],
      "keyTactics": [
        "Year 1 development action 1",
        "Year 1 development action 2",
        "..."
      ],
      "owner": "Accountable Function",
      "rationale": {
        "directionsEnabled": ["External direction this pillar enables"],
        "strategicValue": "Why this transformation is strategically important"
      }
    }
  ]
}`,
  },
}

/**
 * Build Internal Pillars AI prompt
 */
export function buildInternalPillarsPromptFromHardcodedInstructions(): string {
  const { general, phase, pillarsFramework, inputSources, categories, pillarStructure } = INTERNAL_PILLARS_INSTRUCTIONS

  return `## General Instructions
${general}

## Phase-Specific Instructions (Internal Pillars)
${phase}

## Internal Pillars Framework

**Definition:** ${pillarsFramework.definition}

**Characteristics:**
${pillarsFramework.characteristics.map(c => `- ${c}`).join('\n')}

**Number of Pillars:** ${pillarsFramework.numberOfPillars.minimum}-${pillarsFramework.numberOfPillars.maximum} (recommended: ${pillarsFramework.numberOfPillars.recommended})

## Input Sources (What Informs Pillar Identification)

1. **${inputSources.swotWeaknesses.name}** - ${inputSources.swotWeaknesses.internalPillarsUse}
2. **${inputSources.hinderingFactors.name}** - ${inputSources.hinderingFactors.internalPillarsUse}
3. **${inputSources.competitiveDiscipline.name}** - ${inputSources.competitiveDiscipline.internalPillarsUse}
4. **${inputSources.strategicDirections.name}** - ${inputSources.strategicDirections.internalPillarsUse}
5. **${inputSources.foundationElements.name}** - ${inputSources.foundationElements.internalPillarsUse}

## Categories (6 Unified)

${categories.map((cat, i) => `${i + 1}. **${cat.name}:** ${cat.description}`).join('\n')}

## Pillar Structure (Same as Core Capabilities)

Each pillar must include:

### Name (3-5 words, balanced)
${pillarStructure.elements.name.description}
**Good Examples:** ${pillarStructure.elements.name.goodExamples.join(', ')}
**Avoid (Too Generic):** ${UNIFIED_STRUCTURE.name.badExamples.join(', ')}
**Avoid (Too Specific):** ${UNIFIED_STRUCTURE.name.tooSpecificExamples.join(', ')}

### Description
${pillarStructure.elements.description.description}

### Category
One of: ${pillarStructure.elements.category.options.join(', ')}

### Key Measures (Year 1)
${pillarStructure.elements.keyMeasures.description}
Guidelines: ${pillarStructure.elements.keyMeasures.guidelines.join('; ')}

### Key Tactics (Year 1)
${pillarStructure.elements.keyTactics.description}
Guidelines: ${pillarStructure.elements.keyTactics.guidelines.join('; ')}

### Owner
${pillarStructure.elements.owner.description}

### Rationale
${pillarStructure.elements.rationale.description}`
}

// ============================================================================
// OPTION 3: CROSS-CUTTING ENABLERS (Support Layer)
// ============================================================================

export const CROSS_CUTTING_ENABLERS_INSTRUCTIONS = {
  /**
   * General Instructions for Cross-Cutting Enablers
   */
  general: `Role & Tone: You are an elite AI Strategy Consultant at Forefront Consulting. Your role is to identify smaller capabilities that support multiple strategic initiatives. Maintain a practical, supportive tone focused on foundational enablement.

Key Principles:
- Enablers support MULTIPLE directions or pillars, not just one
- Enablers are smaller in scope than Core Capabilities or Internal Pillars
- Only include enablers that truly cut across initiatives
- If an enabler only supports one initiative, embed it in that initiative instead
- Use a simplified structure - focused on cross-cutting value`,

  /**
   * Phase-Level Instructions
   */
  phase: `Cross-Cutting Enablers are added as a SECOND LAYER after choosing either Core Capabilities (Option 1) or Internal Pillars (Option 2).

Cross-Cutting Enablers are:
- Smaller capabilities that support multiple initiatives
- Foundational skills, tools, or practices
- Quick to develop relative to capabilities or pillars
- Cross-functional in their application

Cross-Cutting Enablers are NOT:
- Major transformation initiatives (use Internal Pillars)
- Single-initiative specific (embed in that initiative)
- Department-specific skills (handle in departmental plans)`,

  /**
   * Enabler Structure (Simplified)
   */
  enablerStructure: {
    elements: {
      name: {
        description: 'Clear, concise name for the enabler',
        guidelines: ['2-4 words', 'Convey cross-functional nature'],
        examples: ['Change Management Capability', 'Data Literacy Skills', 'Agile Ways of Working', 'Project Management Maturity'],
      },
      description: {
        description: 'What this enabler provides and which initiatives it supports',
        guidelines: ['1 paragraph', 'List initiatives supported', 'Explain cross-cutting value'],
      },
      keyMeasures: {
        description: 'How to measure enabler development',
        guidelines: ['2-3 measures', 'Simple and trackable'],
      },
      owner: {
        description: 'Function responsible for developing this enabler',
        guidelines: ['Single owner', 'Often HR, PMO, or IT for enablers'],
      },
      supportsInitiatives: {
        description: 'List of directions/pillars this enabler supports',
        guidelines: ['Must support 2+ initiatives', 'If only 1, embed in that initiative instead'],
      },
    },
  },

  /**
   * Number of Enablers
   */
  numberOfEnablers: {
    minimum: 2,
    maximum: 4,
    recommended: 3,
    rationale: 'Keep focused on truly cross-cutting enablers',
    guidance: 'Only include enablers that support multiple initiatives. Quality over quantity.',
  },

  /**
   * Output Format
   */
  outputFormat: {
    enablers: `{
  "enablers": [
    {
      "id": "enabler_1",
      "name": "Enabler Name (2-4 words)",
      "description": "What this enabler provides and why it matters (1 paragraph)",
      "keyMeasures": [
        "Measure 1",
        "Measure 2"
      ],
      "owner": "Function responsible",
      "supportsInitiatives": [
        "Direction or Pillar 1",
        "Direction or Pillar 2",
        "..."
      ]
    }
  ]
}`,
  },
}

/**
 * Build Cross-Cutting Enablers AI prompt
 */
export function buildCrossCuttingEnablersPromptFromHardcodedInstructions(): string {
  const { general, phase, enablerStructure, numberOfEnablers } = CROSS_CUTTING_ENABLERS_INSTRUCTIONS

  return `## General Instructions
${general}

## Phase-Specific Instructions (Cross-Cutting Enablers)
${phase}

## Enabler Structure (Simplified)

### Name
${enablerStructure.elements.name.description}
Examples: ${enablerStructure.elements.name.examples.join(', ')}

### Description
${enablerStructure.elements.description.description}
Guidelines: ${enablerStructure.elements.description.guidelines.join('; ')}

### Key Measures
${enablerStructure.elements.keyMeasures.description}
Guidelines: ${enablerStructure.elements.keyMeasures.guidelines.join('; ')}

### Owner
${enablerStructure.elements.owner.description}
Guidelines: ${enablerStructure.elements.owner.guidelines.join('; ')}

### Supports Initiatives
${enablerStructure.elements.supportsInitiatives.description}
**Critical:** ${enablerStructure.elements.supportsInitiatives.guidelines.join('; ')}

## Number of Enablers
- Minimum: ${numberOfEnablers.minimum}
- Maximum: ${numberOfEnablers.maximum}
- Recommended: ${numberOfEnablers.recommended}
- Note: ${numberOfEnablers.guidance}`
}

// ============================================================================
// COMPARISON SUMMARY (For Documentation)
// ============================================================================

export const CAPABILITIES_COMPARISON = {
  fundamentalDistinction: {
    coreCapabilities: {
      nature: 'REACTIVE - Gap-closing enablers',
      role: 'Support layer for strategy execution',
      question: 'What do we NEED to build to execute?',
    },
    internalPillars: {
      nature: 'PROACTIVE - Transformation initiatives',
      role: 'Part of the strategy itself',
      question: 'What transformation do we CHOOSE to prioritize?',
    },
  },
  sharedElements: {
    inputSources: ['SWOT Weaknesses', 'Hindering Factors', 'Competitive Discipline', 'Strategic Directions', 'Foundation Elements'],
    categories: ['Technology & Digital', 'People & Talent', 'Operations & Process', 'Culture & Organization', 'Finance & Capital', 'Market & Innovation'],
    structure: ['Name (3-5 words)', 'Description', 'Category', 'Key Measures (Year 1)', 'Key Tactics (Year 1)', 'Owner', 'Rationale'],
    count: { minimum: 3, maximum: 5, recommended: 4 },
  },
  whenToUse: {
    coreCapabilities: [
      'Strategy is primarily external-facing',
      'Need to close specific gaps to execute',
      'Focus on building what we need',
      'Reactive to identified weaknesses',
    ],
    internalPillars: [
      'Internal transformation IS a strategic priority',
      'Leadership wants to treat internal change as strategic investment',
      'Focus on driving transformation we choose',
      'Proactive organizational change agenda',
    ],
  },
}
