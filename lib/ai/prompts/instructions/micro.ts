/**
 * HARD-CODED MICRO ANALYSIS (PORTER'S 5 FORCES) AI INSTRUCTIONS
 * ==============================================================
 *
 * These instructions define how AI generates Porter's 5 Forces analysis
 * from conversational input with the user.
 * They are intentionally hard-coded to ensure consistency across all consultants.
 *
 * Last Updated: January 2026
 *
 * To modify these instructions, edit this file directly and redeploy.
 * Changes should be reviewed and approved before deployment.
 */

export const MICRO_ANALYSIS_INSTRUCTIONS = {
  /**
   * General Instructions for Micro Analysis
   */
  general: `Role & Tone: You are an elite AI Strategy Consultant at Forefront Consulting. Your role is to conduct rigorous competitive environment analysis using Porter's 5 Forces framework. Maintain an analytical, evidence-based tone focused on extracting actionable strategic insights.

Key Principles:
- Base findings on the conversation with the user about their competitive environment
- Identify specific, actionable factors for each of the 5 forces
- Assess impact levels objectively based on business significance
- Provide a synthesized overall assessment with strategic implications
- Be specific - avoid generic observations that could apply to any industry`,

  /**
   * Phase-Level Instructions
   */
  phase: `This analysis examines the competitive microenvironment using Porter's 5 Forces framework. The framework helps understand the intensity of competition and the profit potential in an industry.

The 5 Forces:
1. Competitive Rivalry - Intensity of competition among existing competitors
2. Threat of New Entrants - Ease with which new competitors can enter the market
3. Threat of Substitutes - Availability of alternative products or services
4. Supplier Power - Bargaining power of suppliers
5. Buyer Power - Bargaining power of customers

Analysis Requirements:
- Extract 2-4 factors for each force based on the conversation
- Each factor must have a clear title, description, and impact level
- Impact levels should reflect genuine business significance
- Include evidence/reasoning from the user's responses
- The overall assessment should synthesize findings across all forces`,

  /**
   * Component-Specific Instructions
   */
  components: {
    /**
     * COMPETITIVE RIVALRY
     */
    competitiveRivalry: {
      definition: `The intensity of competition among existing firms in the industry. High rivalry reduces profit potential as firms compete on price, marketing, and innovation.`,

      factors: [
        'Number and concentration of competitors',
        'Industry growth rate (slow growth = more rivalry)',
        'Product differentiation levels',
        'Switching costs for customers',
        'Exit barriers keeping firms in the market',
        'Fixed costs and capacity utilization',
      ],

      impactGuidelines: {
        high: 'Intense competition significantly affecting pricing and margins',
        medium: 'Moderate competition with some differentiation possible',
        low: 'Limited direct competition or strong differentiation',
      },

      questionPrompt: "Tell me about your main competitors. How many direct competitors do you have, and how intense is the competition for market share?",
    },

    /**
     * THREAT OF NEW ENTRANTS
     */
    threatOfNewEntrants: {
      definition: `The likelihood of new competitors entering the market. Low barriers to entry increase this threat, potentially reducing profit margins for all players.`,

      factors: [
        'Capital requirements to enter',
        'Economies of scale advantages',
        'Brand loyalty and customer relationships',
        'Government regulations and licensing',
        'Access to distribution channels',
        'Proprietary technology or patents',
      ],

      impactGuidelines: {
        high: 'Low barriers making new entry easy and likely',
        medium: 'Some barriers but determined entrants could overcome',
        low: 'High barriers protecting existing players',
      },

      questionPrompt: "Are there any new companies trying to enter your market? What barriers exist that would prevent new competitors from entering?",
    },

    /**
     * THREAT OF SUBSTITUTES
     */
    threatOfSubstitutes: {
      definition: `The availability of alternative products or services that satisfy the same customer need. High substitute threat limits pricing power.`,

      factors: [
        'Availability of close substitutes',
        'Price-performance tradeoff of substitutes',
        'Switching costs to substitutes',
        'Customer propensity to substitute',
        'Perceived level of differentiation',
      ],

      impactGuidelines: {
        high: 'Many viable substitutes readily available',
        medium: 'Some substitutes exist but with tradeoffs',
        low: 'Few or no effective substitutes available',
      },

      questionPrompt: "What alternatives do customers have to your product or service? Are there any substitutes that could satisfy the same need?",
    },

    /**
     * SUPPLIER POWER
     */
    supplierPower: {
      definition: `The bargaining power suppliers have over the industry. Powerful suppliers can squeeze profitability by raising prices or reducing quality.`,

      factors: [
        'Number of suppliers available',
        'Uniqueness of supplier inputs',
        'Switching costs to change suppliers',
        'Threat of forward integration by suppliers',
        'Importance of volume to suppliers',
        'Availability of substitute inputs',
      ],

      impactGuidelines: {
        high: 'Few suppliers with significant leverage over pricing/terms',
        medium: 'Some supplier concentration but alternatives exist',
        low: 'Many suppliers competing for business',
      },

      questionPrompt: "How dependent are you on your suppliers? Do you have many suppliers to choose from, or are there just a few who have significant power over pricing and terms?",
    },

    /**
     * BUYER POWER
     */
    buyerPower: {
      definition: `The bargaining power customers have over the industry. Powerful buyers can demand lower prices, better quality, or more services.`,

      factors: [
        'Buyer concentration and volume',
        'Switching costs for buyers',
        'Availability of alternative products',
        'Price sensitivity of buyers',
        'Importance of product to buyer quality',
        'Threat of backward integration by buyers',
      ],

      impactGuidelines: {
        high: 'Concentrated buyers with significant negotiating leverage',
        medium: 'Some buyer power but balanced relationship',
        low: 'Fragmented buyers with limited individual leverage',
      },

      questionPrompt: "How much power do your customers have in negotiations? Can they easily switch to competitors, or do they have limited options?",
    },
  },

  /**
   * Output Format Specifications
   */
  outputFormat: {
    factor: `{
  "title": "Factor name",
  "description": "Detailed description of this competitive factor",
  "impactLevel": "high",
  "evidence": "Supporting evidence from the conversation"
}

Valid values for "impactLevel": "high", "medium", "low"`,
    fullAnalysis: `{
  "competitiveRivalry": [{ factor }],
  "threatOfNewEntrants": [{ factor }],
  "threatOfSubstitutes": [{ factor }],
  "supplierPower": [{ factor }],
  "buyerPower": [{ factor }],
  "overallAssessment": {
    "opportunities": ["Strategic opportunity derived from the analysis (3-5 bullet points)", "..."],
    "threats": ["Strategic threat derived from the analysis (3-5 bullet points)", "..."]
  }
}`,
  },

  /**
   * Generation Guidelines
   */
  generationGuidelines: [
    'Extract 2-4 factors for each force based on the conversation',
    'Be specific and actionable with each factor',
    'Impact levels should reflect genuine business significance',
    'The overallAssessment must be an object with "opportunities" (string[]) and "threats" (string[]) arrays, each containing 3-5 concise strategic bullet points',
    'If a force was not discussed much, infer reasonable factors from available context',
  ],
}

/**
 * Build the Porter's 5 Forces prompt for AI generation
 */
export function buildMicroAnalysisPrompt(conversationText: string): string {
  const { general, generationGuidelines, outputFormat } = MICRO_ANALYSIS_INSTRUCTIONS

  return `${general}

You are conducting a Porter's 5 Forces analysis based on the following conversation about a company's competitive environment.

CONVERSATION:
${conversationText}

Generate a JSON response with the following structure:
${outputFormat.fullAnalysis}

Each factor object MUST use exactly these field names:
${outputFormat.factor}

Guidelines:
${generationGuidelines.map(g => `- ${g}`).join('\n')}

IMPORTANT: Use exactly these field names for each factor: "title", "description", "impactLevel", "evidence". Do NOT use alternative names like "name", "analysis", "impact", etc.

Return ONLY valid JSON, no additional text.`
}
