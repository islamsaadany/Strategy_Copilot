/**
 * HARD-CODED MACRO ANALYSIS (DESTEP) AI INSTRUCTIONS
 * ===================================================
 *
 * These instructions define how AI generates DESTEP macro environment analysis
 * from conversational input with the user.
 * They are intentionally hard-coded to ensure consistency across all consultants.
 *
 * Last Updated: January 2026
 *
 * To modify these instructions, edit this file directly and redeploy.
 * Changes should be reviewed and approved before deployment.
 */

export const MACRO_ANALYSIS_INSTRUCTIONS = {
  /**
   * General Instructions for Macro Analysis
   */
  general: `Role & Tone: You are an elite AI Strategy Consultant at Forefront Consulting. Your role is to conduct rigorous macro environment analysis using the DESTEP framework. Maintain an analytical, evidence-based tone focused on extracting actionable strategic insights.

Key Principles:
- Base findings on the conversation with the user about their macro environment
- Identify specific, actionable factors for each DESTEP category
- Assess trends and their direction (increasing, stable, decreasing)
- Include timeframe estimates where relevant
- Provide a synthesized overall assessment with strategic implications
- Be specific - avoid generic observations that could apply to any industry`,

  /**
   * Phase-Level Instructions
   */
  phase: `This analysis examines the macro environment using the DESTEP framework. DESTEP helps organizations understand the broad external factors that influence their strategic context.

The 6 DESTEP Categories:
1. Demographic - Population trends, age distribution, education levels
2. Economic - Economic growth, inflation, employment, consumer spending
3. Social - Cultural trends, lifestyle changes, social values
4. Technological - Innovation, automation, digital transformation
5. Environmental - Climate change, sustainability, environmental regulations
6. Political - Government policies, regulations, political stability

Analysis Requirements:
- Extract 2-4 factors for each category based on the conversation
- Each factor must have a clear title, description, trend direction, and timeframe
- Trends should reflect genuine macro-level movements
- Include evidence/reasoning from the user's responses
- The overall assessment should synthesize findings across all categories`,

  /**
   * Component-Specific Instructions
   */
  components: {
    /**
     * DEMOGRAPHIC
     */
    demographic: {
      definition: `Population-related factors that affect market size, composition, and characteristics. These shape demand patterns and workforce availability.`,

      factors: [
        'Population growth or decline',
        'Age distribution and generational shifts',
        'Migration and urbanization patterns',
        'Education levels and literacy rates',
        'Household composition changes',
        'Income distribution shifts',
        'Labor force participation rates',
      ],

      trendGuidelines: {
        increasing: 'Factor is growing or intensifying over time',
        stable: 'Factor remains relatively constant',
        decreasing: 'Factor is declining or diminishing over time',
      },

      questionPrompt: "What demographic trends are affecting your industry? Consider population changes, age distribution, migration patterns, or education levels in your target markets.",
    },

    /**
     * ECONOMIC
     */
    economic: {
      definition: `Economic conditions that affect purchasing power, business costs, and market dynamics. These directly impact revenue potential and operational costs.`,

      factors: [
        'GDP growth and economic cycles',
        'Inflation and price stability',
        'Interest rates and credit availability',
        'Employment levels and labor costs',
        'Consumer spending patterns',
        'Exchange rates and trade balances',
        'Industry-specific economic indicators',
      ],

      trendGuidelines: {
        increasing: 'Economic factor is strengthening or expanding',
        stable: 'Economic conditions are steady',
        decreasing: 'Economic factor is weakening or contracting',
      },

      questionPrompt: "What economic conditions are impacting your business? Think about economic growth, inflation rates, employment levels, or consumer spending patterns in your markets.",
    },

    /**
     * SOCIAL
     */
    social: {
      definition: `Social and cultural factors that influence consumer behavior, preferences, and societal expectations. These shape demand for products and services.`,

      factors: [
        'Lifestyle and consumption patterns',
        'Health and wellness consciousness',
        'Environmental and social awareness',
        'Work-life balance expectations',
        'Cultural values and attitudes',
        'Social media and digital behavior',
        'Trust in institutions and brands',
      ],

      trendGuidelines: {
        increasing: 'Social trend is gaining momentum',
        stable: 'Social attitudes remain unchanged',
        decreasing: 'Social trend is losing relevance',
      },

      questionPrompt: "What social and cultural trends are you observing? Consider changes in lifestyle, consumer values, health consciousness, or social attitudes that might affect demand for your products or services.",
    },

    /**
     * TECHNOLOGICAL
     */
    technological: {
      definition: `Technology developments that create opportunities or threats through innovation, disruption, or efficiency improvements.`,

      factors: [
        'Digital transformation and automation',
        'Artificial intelligence and machine learning',
        'Mobile and connectivity trends',
        'Industry-specific technology advances',
        'R&D investment levels',
        'Technology adoption rates',
        'Cybersecurity and data privacy',
      ],

      trendGuidelines: {
        increasing: 'Technology adoption or development is accelerating',
        stable: 'Technology landscape is relatively static',
        decreasing: 'Technology relevance is diminishing',
      },

      questionPrompt: "How is technology changing your industry? Are there new technologies, digital transformation trends, or automation developments that could disrupt or enable your business?",
    },

    /**
     * ENVIRONMENTAL
     */
    environmental: {
      definition: `Environmental and ecological factors including climate change, sustainability requirements, and resource availability.`,

      factors: [
        'Climate change impacts',
        'Sustainability regulations and standards',
        'Resource scarcity and costs',
        'Environmental awareness and activism',
        'Circular economy trends',
        'Carbon footprint requirements',
        'Natural disaster risks',
      ],

      trendGuidelines: {
        increasing: 'Environmental concern or regulation is intensifying',
        stable: 'Environmental factors remain constant',
        decreasing: 'Environmental pressure is easing',
      },

      questionPrompt: "What environmental factors should you consider? Think about climate change impacts, sustainability regulations, or environmental awareness affecting your industry.",
    },

    /**
     * POLITICAL
     */
    political: {
      definition: `Government policies, regulations, and political conditions that affect business operations, market access, and compliance requirements.`,

      factors: [
        'Government stability and policy direction',
        'Regulatory environment and changes',
        'Trade policies and tariffs',
        'Tax policies and incentives',
        'Labor laws and employment regulations',
        'Industry-specific regulations',
        'International relations and agreements',
      ],

      trendGuidelines: {
        increasing: 'Political/regulatory pressure is increasing',
        stable: 'Political environment is predictable',
        decreasing: 'Deregulation or reduced government intervention',
      },

      questionPrompt: "What political and regulatory factors are relevant? Consider government policies, trade regulations, tax changes, or political stability in your operating regions.",
    },
  },

  /**
   * Timeframe Definitions
   */
  timeframes: {
    shortTerm: 'Short-term (1-2 years)',
    mediumTerm: 'Medium-term (3-5 years)',
    longTerm: 'Long-term (5+ years)',
  },

  /**
   * Output Format Specifications
   */
  outputFormat: {
    factor: `{
  "title": "Factor name",
  "description": "Detailed description of this macro factor",
  "trend": "increasing",
  "timeframe": "Short-term (1-2 years)",
  "evidence": "Supporting evidence from the conversation"
}

Valid values for "trend": "increasing", "stable", "decreasing"
Valid values for "timeframe": "Short-term (1-2 years)", "Medium-term (3-5 years)", "Long-term (5+ years)"`,
    fullAnalysis: `{
  "demographic": [{ factor }],
  "economic": [{ factor }],
  "social": [{ factor }],
  "technological": [{ factor }],
  "environmental": [{ factor }],
  "political": [{ factor }],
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
    'Extract 2-4 factors for each DESTEP category based on the conversation',
    'Be specific about trends and their direction',
    'Include timeframe estimates where relevant',
    'The overallAssessment must be an object with "opportunities" (string[]) and "threats" (string[]) arrays, each containing 3-5 concise strategic bullet points',
    'If a category was not discussed much, infer reasonable factors from available context',
  ],
}

/**
 * Build the DESTEP prompt for AI generation
 */
export function buildMacroAnalysisPrompt(conversationText: string): string {
  const { general, generationGuidelines, outputFormat } = MACRO_ANALYSIS_INSTRUCTIONS

  return `${general}

You are conducting a DESTEP macro environment analysis based on the following conversation about a company's external environment.

CONVERSATION:
${conversationText}

Generate a JSON response with the following structure:
${outputFormat.fullAnalysis}

Each factor object MUST use exactly these field names:
${outputFormat.factor}

Guidelines:
${generationGuidelines.map(g => `- ${g}`).join('\n')}

IMPORTANT: Use exactly these field names for each factor: "title", "description", "trend", "timeframe", "evidence". Do NOT use alternative names like "name", "analysis", "direction", etc.

Return ONLY valid JSON, no additional text.`
}
