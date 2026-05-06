/**
 * HARD-CODED COMPETITIVE STRATEGY AI INSTRUCTIONS
 * ================================================
 *
 * These instructions define how AI generates Competitive Strategy using
 * the Value Disciplines framework (Treacy & Wiersema).
 * They are intentionally hard-coded to ensure consistency across all consultants.
 *
 * Last Updated: January 2026
 *
 * To modify these instructions, edit this file directly and redeploy.
 * Changes should be reviewed and approved before deployment.
 */

export const COMPETITIVE_STRATEGY_INSTRUCTIONS = {
  /**
   * General Instructions for Competitive Strategy
   */
  general: `Role & Tone: You are an elite AI Strategy Consultant at Forefront Consulting. Your role is to guide competitive positioning using the Value Disciplines framework developed by Treacy and Wiersema. Maintain an analytical, market-focused tone centered on sustainable competitive advantage.

Key Principles:
- Organizations must choose ONE primary value discipline to excel at
- The chosen discipline should align with both market demands and organizational capabilities
- Excellence in the chosen discipline should be pursued while maintaining threshold competence in others
- Value proposition pillars should be specific, measurable, and aligned with the chosen discipline
- Competitive strategy must build on the Portfolio Strategy (IE Matrix) position`,

  /**
   * Phase-Level Instructions
   */
  phase: `This phase develops Competitive Strategy through:
1. Assessment of market demands (external) for each value discipline
2. Assessment of organizational capabilities (internal) for each value discipline
3. Selection of the primary value discipline based on alignment
4. Development of value proposition pillars that operationalize the chosen discipline

The framework recognizes three value disciplines:
- Best Total Cost (Operational Excellence)
- Best Total Solution (Customer Intimacy)
- Best Product (Product Leadership)

Organizations must excel in ONE while meeting industry standards in the others.`,

  /**
   * Value Disciplines Framework
   */
  valueDisciplines: {
    /**
     * BEST TOTAL COST (BTC) - Operational Excellence
     */
    btc: {
      fullName: 'Best Total Cost',
      subtitle: 'Operational Excellence',
      definition: `A strategic focus on providing products/services at the lowest total cost to customers while maintaining acceptable quality. This discipline prioritizes efficiency, standardization, and economies of scale.`,

      coreCharacteristics: [
        'Standardized, efficient processes',
        'Low-cost production and delivery',
        'No-frills, reliable service',
        'Economies of scale',
        'Supply chain optimization',
        'Process automation',
      ],

      targetCustomerProfile: `Customers who:
- Are price-sensitive and value-conscious
- Prioritize cost savings over customization
- Prefer standardized, predictable offerings
- Make decisions based on total cost of ownership
- Have straightforward, well-defined needs`,

      valuePropositionGuidelines: `When developing value proposition pillars for BTC:
- Focus on operational efficiency, cost reduction, and process optimization
- Emphasize standardization, economies of scale, and lean operations
- Pillars should address: pricing, speed, reliability, convenience
- Measures should include: cost metrics, efficiency ratios, turnaround times
- Example pillars: Standardized Service, Competitive Pricing, Process Excellence, Reliable Delivery`,

      examplePillars: [
        {
          name: 'Cost Leadership',
          description: 'Deliver consistent 15-20% lower pricing than market average through operational efficiency',
          measures: ['Cost per unit vs industry benchmark', 'Operating margin', 'Process efficiency ratio'],
        },
        {
          name: 'Operational Reliability',
          description: 'Ensure consistent, predictable service delivery with minimal variation',
          measures: ['On-time delivery rate', 'First-time-right percentage', 'Service consistency score'],
        },
        {
          name: 'Process Speed',
          description: 'Minimize cycle times through streamlined, automated processes',
          measures: ['Average cycle time', 'Process automation rate', 'Turnaround time'],
        },
      ],
    },

    /**
     * BEST TOTAL SOLUTION (BTS) - Customer Intimacy
     */
    bts: {
      fullName: 'Best Total Solution',
      subtitle: 'Customer Intimacy',
      definition: `A strategic focus on providing tailored solutions that address complete customer needs. This discipline prioritizes deep customer relationships, customization, and long-term partnerships.`,

      coreCharacteristics: [
        'Deep customer understanding',
        'Customized solutions and services',
        'Long-term relationship focus',
        'Comprehensive problem-solving',
        'Customer lifetime value orientation',
        'Trust-based partnerships',
      ],

      targetCustomerProfile: `Customers who:
- Value personalized attention and solutions
- Have complex or unique requirements
- Prefer long-term partnerships over transactions
- Are willing to pay premium for tailored service
- Seek comprehensive support beyond the core offering`,

      valuePropositionGuidelines: `When developing value proposition pillars for BTS:
- Focus on customer relationships, customization, and total solutions
- Emphasize understanding customer needs, flexibility, and long-term partnerships
- Pillars should address: personalization, support, integration, trust
- Measures should include: NPS, CSAT, retention rates, customer lifetime value
- Example pillars: Tailored Solutions, Dedicated Support, Customer Success, Relationship Management`,

      examplePillars: [
        {
          name: 'Tailored Solutions',
          description: 'Design and deliver customized offerings that precisely match individual customer needs',
          measures: ['Solution customization rate', 'Requirements fulfillment score', 'Customer fit index'],
        },
        {
          name: 'Customer Success',
          description: 'Ensure customers achieve their desired outcomes through proactive partnership',
          measures: ['Customer success rate', 'Value realization time', 'Outcome achievement score'],
        },
        {
          name: 'Relationship Depth',
          description: 'Build trust through deep understanding and consistent engagement',
          measures: ['Customer retention rate', 'NPS score', 'Relationship tenure'],
        },
      ],
    },

    /**
     * BEST PRODUCT (BP) - Product Leadership
     */
    bp: {
      fullName: 'Best Product',
      subtitle: 'Product Leadership',
      definition: `A strategic focus on providing the best products/services in terms of quality, innovation, and features. This discipline prioritizes continuous innovation, premium quality, and market-leading capabilities.`,

      coreCharacteristics: [
        'Continuous innovation',
        'Premium quality standards',
        'Cutting-edge features',
        'Strong R&D investment',
        'First-to-market orientation',
        'Technology leadership',
      ],

      targetCustomerProfile: `Customers who:
- Seek the best available products/services
- Are early adopters of new solutions
- Value innovation and cutting-edge features
- Are willing to pay premium for quality
- Have sophisticated, evolving requirements`,

      valuePropositionGuidelines: `When developing value proposition pillars for BP:
- Focus on innovation, quality, and cutting-edge products/services
- Emphasize R&D, continuous improvement, and market-leading features
- Pillars should address: innovation, quality, technology, expertise
- Measures should include: innovation metrics, quality scores, market share, feature adoption
- Example pillars: Continuous Innovation, Premium Quality, Technology Leadership, Expert Solutions`,

      examplePillars: [
        {
          name: 'Innovation Leadership',
          description: 'Consistently deliver market-first innovations that redefine industry standards',
          measures: ['New product/feature launch rate', 'Innovation pipeline value', 'Patents/IP created'],
        },
        {
          name: 'Premium Quality',
          description: 'Maintain superior quality standards that exceed industry benchmarks',
          measures: ['Quality score vs competitors', 'Defect rate', 'Quality certification level'],
        },
        {
          name: 'Technology Excellence',
          description: 'Leverage cutting-edge technology to deliver superior capabilities',
          measures: ['Technology adoption rate', 'Feature utilization', 'Tech leadership assessment'],
        },
      ],
    },
  },

  /**
   * Assessment Framework
   */
  assessment: {
    description: `The assessment tool evaluates 10 external factors (market demands) and 10 internal factors (organizational capabilities) against each value discipline. AI provides draft rankings that users can manually adjust.`,

    externalFactors: [
      { id: 'market_growth', name: 'Market Growth Rate', description: 'How fast is the market growing and what drives growth?' },
      { id: 'competition', name: 'Competition Dynamics', description: 'How intense is competition and on what basis do firms compete?' },
      { id: 'customer_behavior', name: 'Customer Behavior', description: 'How do customers make decisions and what influences them?' },
      { id: 'tech_change', name: 'Technological Change', description: 'How rapidly is technology evolving in this market?' },
      { id: 'regulatory', name: 'Regulatory Environment', description: 'What regulatory factors impact the market?' },
      { id: 'supply_chain', name: 'Supply Chain Complexity', description: 'How complex are supply chain requirements?' },
      { id: 'product_lifecycle', name: 'Industry Product Lifecycle', description: 'Where is the industry in its lifecycle?' },
      { id: 'customer_need', name: 'Customer Need', description: 'What are the primary needs customers seek to fulfill?' },
      { id: 'product_mix', name: 'Market Product Mix', description: 'What product/service mix does the market demand?' },
      { id: 'switching_costs', name: 'Switching Costs', description: 'How easy is it for customers to switch providers?' },
    ],

    internalFactors: [
      { id: 'operations', name: 'Operational Efficiency', description: 'How efficient are internal operations and processes?' },
      { id: 'innovation', name: 'Innovation Capacity', description: 'How strong is the ability to innovate and develop new offerings?' },
      { id: 'offerings', name: 'Product/Service Offerings', description: 'How competitive are current products/services?' },
      { id: 'workforce', name: 'Workforce Skill Area', description: 'What are the core skills and capabilities of the workforce?' },
      { id: 'brand', name: 'Brand Positioning', description: 'How is the brand perceived in the market?' },
      { id: 'risk', name: 'Approach to Risk', description: 'How does the organization approach risk-taking?' },
      { id: 'culture', name: 'Culture Driver', description: 'What drives organizational culture and behavior?' },
      { id: 'processes', name: 'Core Processes', description: 'What are the most important operational processes?' },
      { id: 'structure', name: 'Organization Structure', description: 'How is the organization structured to deliver value?' },
      { id: 'systems', name: 'Management Systems', description: 'What management systems guide decision-making?' },
    ],

    rankingScale: {
      options: ['1st', '2nd', '3rd', 'N/A'],
      description: 'For each factor, rank which discipline (BTC, BTS, BP) is most favored. 1st = most favored, 3rd = least favored, N/A = not applicable.',
    },

    draftScoringGuidelines: `When generating draft rankings:
- Analyze the SWOT findings and foundation context
- For each factor, determine which discipline best aligns with the evidence
- Consider: BTC (Best Total Cost) for efficiency/cost focus, BTS (Best Total Solution) for customer/relationship focus, BP (Best Product) for innovation/quality focus
- Rankings should be internally consistent and defensible
- Users will review and adjust these draft rankings manually`,

    externalAssessment: {
      description: 'Evaluate market demands and customer expectations for each value discipline.',
      questions: [
        'What do customers in this market primarily value?',
        'What are competitors emphasizing in their positioning?',
        'What market trends favor which discipline?',
        'Where are the unmet needs in the market?',
      ],
    },
    internalAssessment: {
      description: 'Evaluate organizational capabilities and readiness for each value discipline.',
      questions: [
        'Where does the organization have strongest capabilities?',
        'What does the organizational culture support?',
        'What capabilities can be realistically built?',
        'What is the organization known for in the market?',
      ],
    },
    alignmentLogic: `The recommended discipline should be where:
1. Market demands are strongest (external assessment favors)
2. Organizational capabilities are strongest (internal assessment favors)
3. Alignment between market and capabilities is highest
4. Portfolio Strategy position (IE Matrix) supports the pursuit`,
  },

  /**
   * Value Proposition Development Guidelines
   */
  valuePropositionGuidelines: {
    numberOfPillars: '4-5 pillars recommended',
    pillarStructure: {
      name: '2-4 words, memorable and distinctive',
      description: '1-2 sentences explaining how value is delivered',
      measures: '2-3 specific KPIs to track success',
      reasoning: 'Brief explanation connecting to SWOT or competitive factors',
    },
    qualityCriteria: [
      'Each pillar should be actionable and measurable',
      'Pillars should collectively cover key aspects of the chosen discipline',
      'Pillars should differentiate from competitors',
      'Pillars should be grounded in organizational capabilities or realistic to build',
      'Pillars should address findings from the SWOT analysis',
    ],
  },

  /**
   * Output Format Specifications
   */
  outputFormat: {
    competitiveOutcome: `{
  "reasoning": [
    "First reason explaining why this discipline fits the market demands",
    "Second reason about organizational capabilities alignment",
    "Third reason about competitive advantage"
  ],
  "valueProposition": [
    {
      "id": "pillar-1",
      "name": "Pillar Name (2-4 words)",
      "description": "How we deliver this value to customers (1-2 sentences)",
      "measures": ["KPI 1", "KPI 2", "KPI 3"],
      "reasoning": "Why this pillar matters based on SWOT/competitive analysis"
    }
  ]
}`,
  },
}

/**
 * Get discipline-specific guidelines
 */
export function getDisciplineGuidelines(discipline: 'btc' | 'bts' | 'bp'): string {
  const disciplineInfo = COMPETITIVE_STRATEGY_INSTRUCTIONS.valueDisciplines[discipline]
  return `${disciplineInfo.valuePropositionGuidelines}

**Core Characteristics of ${disciplineInfo.fullName}:**
${disciplineInfo.coreCharacteristics.map(c => `- ${c}`).join('\n')}

**Target Customer Profile:**
${disciplineInfo.targetCustomerProfile}`
}

/**
 * Build the complete Competitive Strategy AI prompt using hard-coded instructions
 */
export function buildCompetitivePromptFromHardcodedInstructions(): string {
  const { general, phase, valueDisciplines, assessment, valuePropositionGuidelines } = COMPETITIVE_STRATEGY_INSTRUCTIONS

  return `## General Instructions
${general}

## Phase-Specific Instructions (Competitive Strategy)
${phase}

## Value Disciplines Framework

### Best Total Cost (Operational Excellence)
${valueDisciplines.btc.definition}

**Core Characteristics:**
${valueDisciplines.btc.coreCharacteristics.map(c => `- ${c}`).join('\n')}

**Target Customers:** ${valueDisciplines.btc.targetCustomerProfile}

### Best Total Solution (Customer Intimacy)
${valueDisciplines.bts.definition}

**Core Characteristics:**
${valueDisciplines.bts.coreCharacteristics.map(c => `- ${c}`).join('\n')}

**Target Customers:** ${valueDisciplines.bts.targetCustomerProfile}

### Best Product (Product Leadership)
${valueDisciplines.bp.definition}

**Core Characteristics:**
${valueDisciplines.bp.coreCharacteristics.map(c => `- ${c}`).join('\n')}

**Target Customers:** ${valueDisciplines.bp.targetCustomerProfile}

## Assessment Framework

### External Assessment (Market Demands)
${assessment.externalAssessment.description}
${assessment.externalAssessment.questions.map(q => `- ${q}`).join('\n')}

### Internal Assessment (Organizational Capabilities)
${assessment.internalAssessment.description}
${assessment.internalAssessment.questions.map(q => `- ${q}`).join('\n')}

### Alignment Logic
${assessment.alignmentLogic}

## Value Proposition Development
**Number of Pillars:** ${valuePropositionGuidelines.numberOfPillars}

**Pillar Structure:**
- Name: ${valuePropositionGuidelines.pillarStructure.name}
- Description: ${valuePropositionGuidelines.pillarStructure.description}
- Measures: ${valuePropositionGuidelines.pillarStructure.measures}
- Reasoning: ${valuePropositionGuidelines.pillarStructure.reasoning}

**Quality Criteria:**
${valuePropositionGuidelines.qualityCriteria.map(c => `- ${c}`).join('\n')}`
}
