/**
 * HARD-CODED CORPORATE STRATEGY AI INSTRUCTIONS
 * ==============================================
 *
 * These instructions define how AI scores SWOT items and generates Corporate Strategy
 * using the IFE/EFE and IE Matrix frameworks.
 * They are intentionally hard-coded to ensure consistency across all consultants.
 *
 * Last Updated: January 2026
 *
 * To modify these instructions, edit this file directly and redeploy.
 * Changes should be reviewed and approved before deployment.
 */

export const CORPORATE_STRATEGY_INSTRUCTIONS = {
  /**
   * General Instructions for Corporate Strategy
   */
  general: `Role & Tone: You are an elite AI Strategy Consultant at Forefront Consulting. Your role is to conduct quantitative strategic analysis using established frameworks (IFE, EFE, IE Matrix). Maintain an analytical, systematic tone focused on objective scoring and strategic positioning.

Key Principles:
- Score each SWOT item objectively based on strategic significance
- Apply consistent scoring criteria across all items
- The IE Matrix position determines the overall strategic direction
- Provide clear rationale for each scoring decision
- Focus on strategic implications, not just numerical outputs`,

  /**
   * Phase-Level Instructions
   */
  phase: `This phase develops Portfolio Strategy through systematic analysis using:
1. Internal Factor Evaluation (IFE) - Scoring Strengths and Weaknesses
2. External Factor Evaluation (EFE) - Scoring Opportunities and Threats
3. IE Matrix - Determining strategic position based on IFE/EFE scores

The IE Matrix has 9 cells organized in 3 strategic zones:
- Grow & Build (cells I, II, IV): Strong position, pursue growth
- Hold & Maintain (cells III, V, VII): Moderate position, protect current share
- Harvest or Divest (cells VI, VIII, IX): Weak position, minimize investment`,

  /**
   * Scoring Criteria
   */
  scoringCriteria: {
    /**
     * STRENGTHS SCORING (1-4)
     */
    strengths: {
      definition: 'Score strengths based on their strategic significance and competitive advantage contribution.',
      levels: [
        {
          score: 4,
          label: 'Critical Strength',
          description: 'Core to competitive advantage and strategic success',
          guidance: 'Essential capability that is fundamental to the organization\'s competitive position. Without this strength, strategy execution would be severely compromised. Examples: proprietary technology, dominant market share, unique talent pool.',
        },
        {
          score: 3,
          label: 'Strong Strength',
          description: 'Clearly differentiates or materially supports execution',
          guidance: 'Notable capability that contributes meaningfully to competitive position and strategy execution. Difficult but not impossible for competitors to match. Examples: strong brand, efficient operations, good customer relationships.',
        },
        {
          score: 2,
          label: 'Relevant Strength',
          description: 'Contributes positively but is not decisive',
          guidance: 'Helpful capability that supports operations but is not differentiating on its own. Competitors likely have similar capabilities. Examples: adequate technology, trained workforce, standard processes.',
        },
        {
          score: 1,
          label: 'Moderate Strength',
          description: 'Helpful, but limited in scope or influence',
          guidance: 'Basic capability with minimal competitive value. Common in the industry and provides no significant differentiation. Examples: basic infrastructure, standard compliance, routine capabilities.',
        },
      ],
    },

    /**
     * WEAKNESSES SCORING (1-4)
     */
    weaknesses: {
      definition: 'Score weaknesses based on their severity and impact on strategic execution.',
      levels: [
        {
          score: 4,
          label: 'Critical Weakness',
          description: 'Severely constrains execution or threatens viability',
          guidance: 'Fundamental gap that significantly impairs competitive position and strategy execution. Requires urgent attention and significant investment to address. Examples: outdated core systems, critical skill gaps, major quality issues.',
        },
        {
          score: 3,
          label: 'Significant Weakness',
          description: 'Regularly creates risk, delay, or inefficiency',
          guidance: 'Significant limitation that affects competitive position and creates ongoing operational challenges. Should be prioritized in capability building. Examples: process inefficiencies, talent retention issues, technology gaps.',
        },
        {
          score: 2,
          label: 'Manageable Weakness',
          description: 'Requires attention but does not block progress',
          guidance: 'Issue that requires attention but does not critically impair operations. Can be improved through normal course of business. Examples: minor skill gaps, partial process issues, limited geographic coverage.',
        },
        {
          score: 1,
          label: 'Moderate Weakness',
          description: 'Creates friction but can be absorbed or worked around',
          guidance: 'Small gap with minimal effect on competitive position. May not require immediate action. Examples: minor process variations, small efficiency gaps, non-critical system limitations.',
        },
      ],
    },

    /**
     * OPPORTUNITIES SCORING (1-4)
     */
    opportunities: {
      definition: 'Score opportunities based on their potential value and accessibility to the organization.',
      levels: [
        {
          score: 4,
          label: 'Transformational Opportunity',
          description: 'Can materially change positioning or scale',
          guidance: 'High-value opportunity that could fundamentally transform the organization\'s market position or scale. Strong alignment with strategy and realistic to pursue. Examples: rapidly growing addressable market, favorable regulatory changes, competitor exit.',
        },
        {
          score: 3,
          label: 'Strong Opportunity',
          description: 'Clear growth or advantage potential',
          guidance: 'Valuable opportunity that aligns well with capabilities and offers clear path to growth or competitive advantage. Worth significant investment. Examples: adjacent market expansion, partnership opportunities, new technology adoption.',
        },
        {
          score: 2,
          label: 'Viable Opportunity',
          description: 'Worth pursuing under the right conditions',
          guidance: 'Opportunity with potential but requires specific conditions or investments to be worthwhile. Benefits are conditional on execution. Examples: new market entry, product line extension, geographic expansion.',
        },
        {
          score: 1,
          label: 'Moderate Opportunity',
          description: 'Incremental or situational upside',
          guidance: 'Limited opportunity that offers incremental benefits or is highly situational. May not warrant significant investment. Examples: niche markets, speculative trends, distant geographic markets.',
        },
      ],
    },

    /**
     * THREATS SCORING (1-4)
     */
    threats: {
      definition: 'Score threats based on their potential severity and likelihood of impact.',
      levels: [
        {
          score: 4,
          label: 'Severe Threat',
          description: 'High likelihood and high impact; requires strategic response',
          guidance: 'Major threat that could significantly harm competitive position or viability. Requires immediate strategic attention and contingency planning. Examples: disruptive technology, aggressive new competitor, major regulatory change.',
        },
        {
          score: 3,
          label: 'Serious Threat',
          description: 'Likely to affect results or constrain choices',
          guidance: 'Notable threat that could materially affect performance if not addressed. Should be factored into strategic planning. Examples: increasing competition, economic volatility, changing customer preferences.',
        },
        {
          score: 2,
          label: 'Material Threat',
          description: 'Needs monitoring and mitigation',
          guidance: 'Threat that warrants monitoring and requires mitigation planning. Impact is manageable with appropriate responses. Examples: minor competitive moves, gradual market shifts, regulatory uncertainty.',
        },
        {
          score: 1,
          label: 'Moderate Threat',
          description: 'Limited impact or low urgency',
          guidance: 'Limited threat with low probability or minimal potential impact. Should be monitored but does not require immediate action. Examples: distant competitive threats, low-probability risks, minor market changes.',
        },
      ],
    },
  },

  /**
   * IE Matrix Definitions
   */
  ieMatrix: {
    description: `The IE Matrix plots organizational position based on:
- X-axis: IFE Total Weighted Score (1.0 to 4.0)
- Y-axis: EFE Total Weighted Score (1.0 to 4.0)

Score ranges:
- Weak: 1.0 - 1.99
- Average: 2.0 - 2.99
- Strong: 3.0 - 4.0`,

    cells: [
      // Row 1: Strong External (3.0-4.0)
      {
        cell: 'I',
        internalRange: { min: 3.0, max: 4.0, label: 'Strong' },
        externalRange: { min: 3.0, max: 4.0, label: 'Strong' },
        zone: 'grow_build',
        variation: 'Aggressive Growth',
        strategicMindset: 'Maximize expansion and market capture. Organization has strong internal capabilities meeting strong external conditions.',
        actions: 'Pursue aggressive market expansion, increase investment in growth initiatives, consider acquisitions, launch new products/services, expand geographic reach.',
      },
      {
        cell: 'II',
        internalRange: { min: 2.0, max: 2.99, label: 'Average' },
        externalRange: { min: 3.0, max: 4.0, label: 'Strong' },
        zone: 'grow_build',
        variation: 'Selective Growth',
        strategicMindset: 'Capitalize on external opportunities while building internal capabilities. External conditions are favorable but internal gaps need addressing.',
        actions: 'Invest selectively in high-potential opportunities, prioritize capability building, form strategic partnerships, focus resources on winning segments.',
      },
      {
        cell: 'III',
        internalRange: { min: 1.0, max: 1.99, label: 'Weak' },
        externalRange: { min: 3.0, max: 4.0, label: 'Strong' },
        zone: 'hold_maintain',
        variation: 'Turnaround Required',
        strategicMindset: 'External opportunities exist but internal weaknesses prevent exploitation. Focus on fixing internal issues before pursuing growth.',
        actions: 'Address critical internal weaknesses first, seek partnerships to compensate for gaps, restructure operations, consider strategic alliances.',
      },
      // Row 2: Average External (2.0-2.99)
      {
        cell: 'IV',
        internalRange: { min: 3.0, max: 4.0, label: 'Strong' },
        externalRange: { min: 2.0, max: 2.99, label: 'Average' },
        zone: 'grow_build',
        variation: 'Leverage Strengths',
        strategicMindset: 'Strong internal position with moderate external conditions. Use capabilities to create opportunities and defend against threats.',
        actions: 'Leverage strengths to create competitive advantage, differentiate from competitors, expand into adjacent markets, build barriers to entry.',
      },
      {
        cell: 'V',
        internalRange: { min: 2.0, max: 2.99, label: 'Average' },
        externalRange: { min: 2.0, max: 2.99, label: 'Average' },
        zone: 'hold_maintain',
        variation: 'Selective Development',
        strategicMindset: 'Average position on both dimensions. Careful selection of initiatives is critical - cannot pursue everything.',
        actions: 'Focus on core competencies, selectively invest in highest-return opportunities, improve efficiency, maintain competitive position in key markets.',
      },
      {
        cell: 'VI',
        internalRange: { min: 1.0, max: 1.99, label: 'Weak' },
        externalRange: { min: 2.0, max: 2.99, label: 'Average' },
        zone: 'harvest_divest',
        variation: 'Cautious Improvement',
        strategicMindset: 'Weak internal position with moderate opportunities. Resources should focus on fixing fundamentals before growth.',
        actions: 'Focus on operational improvement, divest non-core assets, reduce costs, consider restructuring, partner where capabilities are weak.',
      },
      // Row 3: Weak External (1.0-1.99)
      {
        cell: 'VII',
        internalRange: { min: 3.0, max: 4.0, label: 'Strong' },
        externalRange: { min: 1.0, max: 1.99, label: 'Weak' },
        zone: 'hold_maintain',
        variation: 'Defensive Strength',
        strategicMindset: 'Strong internally but facing challenging external environment. Use capabilities to weather difficulties and prepare for better times.',
        actions: 'Defend market position, maintain cash reserves, diversify revenue streams, prepare for market recovery, protect key capabilities.',
      },
      {
        cell: 'VIII',
        internalRange: { min: 2.0, max: 2.99, label: 'Average' },
        externalRange: { min: 1.0, max: 1.99, label: 'Weak' },
        zone: 'harvest_divest',
        variation: 'Managed Decline',
        strategicMindset: 'Average capabilities facing tough conditions. Focus on maintaining profitability while limiting exposure.',
        actions: 'Reduce investment, focus on profitable segments only, cut costs, generate cash from mature products, consider exit strategies.',
      },
      {
        cell: 'IX',
        internalRange: { min: 1.0, max: 1.99, label: 'Weak' },
        externalRange: { min: 1.0, max: 1.99, label: 'Weak' },
        zone: 'harvest_divest',
        variation: 'Strategic Exit',
        strategicMindset: 'Weak position in weak environment. Fundamental strategic review required - status quo is not viable.',
        actions: 'Consider divestiture or exit, liquidate non-performing assets, explore merger possibilities, restructure debt, minimize losses.',
      },
    ],
  },

  /**
   * Output Format Specifications
   */
  outputFormat: {
    scoring: `{
  "strengths": [
    { "item": "exact title", "score": 3, "rationale": "brief explanation" }
  ],
  "weaknesses": [
    { "item": "exact title", "score": 2, "rationale": "brief explanation" }
  ],
  "opportunities": [
    { "item": "exact title", "score": 3, "rationale": "brief explanation" }
  ],
  "threats": [
    { "item": "exact title", "score": 2, "rationale": "brief explanation" }
  ]
}`,
  },
}

/**
 * Build scoring criteria text from hard-coded instructions
 */
export function buildScoringCriteriaText(useDetailed: boolean = false): string {
  const { scoringCriteria } = CORPORATE_STRATEGY_INSTRUCTIONS

  if (useDetailed) {
    return `### Strengths Scoring
${scoringCriteria.strengths.definition}
${scoringCriteria.strengths.levels.map(l =>
  `**Score ${l.score} (${l.label}):** ${l.description}
${l.guidance}`
).join('\n\n')}

### Weaknesses Scoring
${scoringCriteria.weaknesses.definition}
${scoringCriteria.weaknesses.levels.map(l =>
  `**Score ${l.score} (${l.label}):** ${l.description}
${l.guidance}`
).join('\n\n')}

### Opportunities Scoring
${scoringCriteria.opportunities.definition}
${scoringCriteria.opportunities.levels.map(l =>
  `**Score ${l.score} (${l.label}):** ${l.description}
${l.guidance}`
).join('\n\n')}

### Threats Scoring
${scoringCriteria.threats.definition}
${scoringCriteria.threats.levels.map(l =>
  `**Score ${l.score} (${l.label}):** ${l.description}
${l.guidance}`
).join('\n\n')}`
  }

  // Condensed version
  return `### Strengths Scoring (Internal - Positive)
4 = Critical strength. Core to competitive advantage and strategic success.
3 = Strong strength. Clearly differentiates or materially supports execution.
2 = Relevant strength. Contributes positively but is not decisive.
1 = Moderate strength. Helpful, but limited in scope or influence.

### Weaknesses Scoring (Internal - Negative)
4 = Critical weakness. Severely constrains execution or threatens viability.
3 = Significant weakness. Regularly creates risk, delay, or inefficiency.
2 = Manageable weakness. Requires attention but does not block progress.
1 = Moderate weakness. Creates friction but can be absorbed or worked around.

### Opportunities Scoring (External - Positive)
4 = Transformational opportunity. Can materially change positioning or scale.
3 = Strong opportunity. Clear growth or advantage potential.
2 = Viable opportunity. Worth pursuing under the right conditions.
1 = Moderate opportunity. Incremental or situational upside.

### Threats Scoring (External - Negative)
4 = Severe threat. High likelihood and high impact; requires strategic response.
3 = Serious threat. Likely to affect results or constrain choices.
2 = Material threat. Needs monitoring and mitigation.
1 = Moderate threat. Limited impact or low urgency.`
}

/**
 * Build the complete Corporate Strategy AI prompt using hard-coded instructions
 */
export function buildCorporatePromptFromHardcodedInstructions(): string {
  const { general, phase, scoringCriteria, ieMatrix } = CORPORATE_STRATEGY_INSTRUCTIONS

  return `## General Instructions
${general}

## Phase-Specific Instructions (Portfolio Strategy)
${phase}

## Scoring Criteria

### Strengths Scoring
${scoringCriteria.strengths.definition}
${scoringCriteria.strengths.levels.map(l => `- **Score ${l.score} (${l.label}):** ${l.description}. ${l.guidance}`).join('\n')}

### Weaknesses Scoring
${scoringCriteria.weaknesses.definition}
${scoringCriteria.weaknesses.levels.map(l => `- **Score ${l.score} (${l.label}):** ${l.description}. ${l.guidance}`).join('\n')}

### Opportunities Scoring
${scoringCriteria.opportunities.definition}
${scoringCriteria.opportunities.levels.map(l => `- **Score ${l.score} (${l.label}):** ${l.description}. ${l.guidance}`).join('\n')}

### Threats Scoring
${scoringCriteria.threats.definition}
${scoringCriteria.threats.levels.map(l => `- **Score ${l.score} (${l.label}):** ${l.description}. ${l.guidance}`).join('\n')}

## IE Matrix Framework
${ieMatrix.description}

### Strategic Zones and Positions
${ieMatrix.cells.map(c => `**Cell ${c.cell} (${c.variation}):** ${c.internalRange.label} Internal × ${c.externalRange.label} External
Zone: ${c.zone.replace('_', ' & ').toUpperCase()}
Mindset: ${c.strategicMindset}
Actions: ${c.actions}`).join('\n\n')}`
}
