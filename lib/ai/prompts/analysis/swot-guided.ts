/**
 * AI Prompts for Guided SWOT Generation
 *
 * These prompts are used when generating SWOT analysis from guided session answers,
 * either alone or combined with document uploads (hybrid generation).
 */

export interface GuidedSessionData {
  category: string
  questions: {
    id: string
    question: string
    answer: string | null
    answeredAt: string | null
    followUps: { question: string; answer: string; answeredAt: string }[]
  }[]
}

export interface FoundationContext {
  whoWeAre?: string | null
  purpose?: string | null
  winningAspiration?: string | null
  northStar?: string | null
  coreValues?: string | null
}

/**
 * Build the guided session context for the AI prompt
 */
export function buildGuidedSessionContext(sessions: GuidedSessionData[]): string {
  if (!sessions || sessions.length === 0) return ''

  const categoryLabels: Record<string, string> = {
    strengths: 'Strengths Discovery',
    weaknesses: 'Weaknesses Discovery',
    opportunities: 'Opportunities Discovery',
    threats: 'Threats Discovery',
  }

  let context = '## FROM USER\'S GUIDED SESSIONS:\n\n'

  for (const session of sessions) {
    const label = categoryLabels[session.category] || session.category
    const answeredQuestions = session.questions.filter((q) => q.answer && q.answer.trim() !== '')

    if (answeredQuestions.length === 0) continue

    context += `### ${label}:\n`
    for (const q of answeredQuestions) {
      context += `Q: ${q.question}\n`
      context += `A: ${q.answer}\n`

      // Include follow-ups if any
      if (q.followUps && q.followUps.length > 0) {
        for (const followUp of q.followUps) {
          context += `  Follow-up Q: ${followUp.question}\n`
          context += `  Follow-up A: ${followUp.answer}\n`
        }
      }
      context += '\n'
    }
    context += '\n'
  }

  return context
}

/**
 * Build Foundation context for AI personalization
 */
export function buildFoundationContext(foundation: FoundationContext | null): string {
  if (!foundation) return ''

  let context = '## ORGANIZATION CONTEXT (from Strategic Foundation):\n\n'

  if (foundation.whoWeAre) {
    context += `**Who We Are:** ${foundation.whoWeAre}\n\n`
  }
  if (foundation.purpose) {
    context += `**Purpose:** ${foundation.purpose}\n\n`
  }
  if (foundation.winningAspiration) {
    context += `**Winning Aspiration:** ${foundation.winningAspiration}\n\n`
  }
  if (foundation.northStar) {
    context += `**North Star Metric:** ${foundation.northStar}\n\n`
  }
  if (foundation.coreValues) {
    context += `**Core Values:** ${foundation.coreValues}\n\n`
  }

  return context
}

/**
 * Generate SWOT from guided sessions only
 */
export function buildGuidedOnlyPrompt(
  sessions: GuidedSessionData[],
  foundation: FoundationContext | null
): string {
  const guidedContext = buildGuidedSessionContext(sessions)
  const foundationContext = buildFoundationContext(foundation)

  return `You are a strategic planning expert helping to create a comprehensive SWOT analysis.

${foundationContext}
${guidedContext}

## INSTRUCTIONS:

Based on the user's answers from the guided discovery sessions above, generate a complete SWOT analysis.

For each category (Strengths, Weaknesses, Opportunities, Threats), generate 5-7 items.

Each SWOT item must include:
- **title**: A concise 3-5 word label
- **description**: A detailed explanation (2-3 sentences)
- **evidence**: Reference to the user's answer that supports this item

## OUTPUT FORMAT:

Return a valid JSON object with this structure:
{
  "strengths": [
    { "title": "...", "description": "...", "evidence": "Based on user's response about..." }
  ],
  "weaknesses": [
    { "title": "...", "description": "...", "evidence": "Based on user's response about..." }
  ],
  "opportunities": [
    { "title": "...", "description": "...", "evidence": "Based on user's response about..." }
  ],
  "threats": [
    { "title": "...", "description": "...", "evidence": "Based on user's response about..." }
  ]
}

## RULES:
- Generate items ONLY for categories where the user provided answers
- Do NOT make up information - base everything on what the user actually said
- Be specific and actionable in descriptions
- Reference the user's actual words in the evidence field
- Return ONLY valid JSON, no markdown code blocks or explanations

Generate the SWOT analysis now:`
}

/**
 * Generate SWOT from hybrid inputs (documents + guided sessions)
 */
export function buildHybridPrompt(
  documentText: string,
  sessions: GuidedSessionData[],
  foundation: FoundationContext | null
): string {
  const guidedContext = buildGuidedSessionContext(sessions)
  const foundationContext = buildFoundationContext(foundation)

  return `You are a strategic planning expert helping to create a comprehensive SWOT analysis.

${foundationContext}

## FROM UPLOADED DOCUMENTS:

${documentText}

${guidedContext}

## INSTRUCTIONS:

Generate a comprehensive SWOT analysis by synthesizing insights from BOTH sources:
1. The uploaded documents (organizational data, reports, analysis)
2. The user's direct answers from guided discovery sessions

**Priority Rules:**
- Prioritize the user's direct answers (more recent, specific knowledge)
- Use documents to supplement, validate, and add depth
- When sources conflict, favor the user's guided session answers
- Cross-reference both sources for stronger evidence

For each category (Strengths, Weaknesses, Opportunities, Threats), generate 5-7 items.

Each SWOT item must include:
- **title**: A concise 3-5 word label
- **description**: A detailed explanation (2-3 sentences)
- **evidence**: Cite the source - either "From documents: ..." or "From user response: ..." or "Both sources confirm: ..."

## OUTPUT FORMAT:

Return a valid JSON object with this structure:
{
  "strengths": [
    { "title": "...", "description": "...", "evidence": "From [source]: ..." }
  ],
  "weaknesses": [
    { "title": "...", "description": "...", "evidence": "From [source]: ..." }
  ],
  "opportunities": [
    { "title": "...", "description": "...", "evidence": "From [source]: ..." }
  ],
  "threats": [
    { "title": "...", "description": "...", "evidence": "From [source]: ..." }
  ]
}

## RULES:
- Generate 5-7 items per category
- Always cite the source in evidence field
- Be specific and actionable in descriptions
- Return ONLY valid JSON, no markdown code blocks or explanations

Generate the SWOT analysis now:`
}

// ─── Enriched Context Types ────────────────────────────────────────────────

export interface MicroAnalysisContext {
  competitiveRivalry: { title: string; description: string; impactLevel: string }[]
  threatOfNewEntrants: { title: string; description: string; impactLevel: string }[]
  threatOfSubstitutes: { title: string; description: string; impactLevel: string }[]
  supplierPower: { title: string; description: string; impactLevel: string }[]
  buyerPower: { title: string; description: string; impactLevel: string }[]
  overallAssessment?: string
}

export interface MacroAnalysisContext {
  demographic: { title: string; description: string; trend: string }[]
  economic: { title: string; description: string; trend: string }[]
  social: { title: string; description: string; trend: string }[]
  technological: { title: string; description: string; trend: string }[]
  environmental: { title: string; description: string; trend: string }[]
  political: { title: string; description: string; trend: string }[]
  overallAssessment?: string
}

export interface DepartmentContext {
  [departmentName: string]: {
    strengths: { title: string; description: string }[]
    weaknesses: { title: string; description: string }[]
  }
}

// ─── Enriched Context Builders ─────────────────────────────────────────────

/**
 * Build Micro Analysis (Porter's 5 Forces) context for the prompt
 */
export function buildMicroAnalysisContext(micro: MicroAnalysisContext | null): string {
  if (!micro) return ''

  const forces: { key: keyof Omit<MicroAnalysisContext, 'overallAssessment'>; label: string }[] = [
    { key: 'competitiveRivalry', label: 'Competitive Rivalry' },
    { key: 'threatOfNewEntrants', label: 'Threat of New Entrants' },
    { key: 'threatOfSubstitutes', label: 'Threat of Substitutes' },
    { key: 'supplierPower', label: 'Supplier Power' },
    { key: 'buyerPower', label: 'Buyer Power' },
  ]

  let context = '## MICRO ANALYSIS (Porter\'s 5 Forces):\n\n'
  let hasContent = false

  for (const force of forces) {
    const items = micro[force.key]
    if (items && items.length > 0) {
      hasContent = true
      context += `### ${force.label}:\n`
      for (const item of items) {
        context += `- **${item.title}** (${item.impactLevel} impact): ${item.description}\n`
      }
      context += '\n'
    }
  }

  if (micro.overallAssessment) {
    context += `### Overall Micro Assessment:\n${micro.overallAssessment}\n\n`
  }

  return hasContent ? context : ''
}

/**
 * Build Macro Analysis (DESTEP) context for the prompt
 */
export function buildMacroAnalysisContext(macro: MacroAnalysisContext | null): string {
  if (!macro) return ''

  const dimensions: { key: keyof Omit<MacroAnalysisContext, 'overallAssessment'>; label: string }[] = [
    { key: 'demographic', label: 'Demographic' },
    { key: 'economic', label: 'Economic' },
    { key: 'social', label: 'Social/Cultural' },
    { key: 'technological', label: 'Technological' },
    { key: 'environmental', label: 'Environmental' },
    { key: 'political', label: 'Political/Legal' },
  ]

  let context = '## MACRO ANALYSIS (DESTEP):\n\n'
  let hasContent = false

  for (const dim of dimensions) {
    const items = macro[dim.key]
    if (items && items.length > 0) {
      hasContent = true
      context += `### ${dim.label}:\n`
      for (const item of items) {
        context += `- **${item.title}** (trend: ${item.trend}): ${item.description}\n`
      }
      context += '\n'
    }
  }

  if (macro.overallAssessment) {
    context += `### Overall Macro Assessment:\n${macro.overallAssessment}\n\n`
  }

  return hasContent ? context : ''
}

/**
 * Build Department Analysis context for the prompt
 */
export function buildDepartmentContext(departments: DepartmentContext | null): string {
  if (!departments) return ''

  const deptNames = Object.keys(departments)
  if (deptNames.length === 0) return ''

  let context = '## FUNCTIONAL/DEPARTMENT ANALYSIS:\n\n'

  for (const deptName of deptNames) {
    const dept = departments[deptName]
    context += `### ${deptName}:\n`
    if (dept.strengths && dept.strengths.length > 0) {
      context += '**Department Strengths:**\n'
      for (const s of dept.strengths) {
        context += `- **${s.title}**: ${s.description}\n`
      }
    }
    if (dept.weaknesses && dept.weaknesses.length > 0) {
      context += '**Department Weaknesses:**\n'
      for (const w of dept.weaknesses) {
        context += `- **${w.title}**: ${w.description}\n`
      }
    }
    context += '\n'
  }

  return context
}

// ─── Enriched Prompt Builders ──────────────────────────────────────────────

/**
 * Generate SWOT from guided sessions + Micro/Macro/Dept context (enriched)
 */
export function buildEnrichedGuidedPrompt(
  sessions: GuidedSessionData[],
  foundation: FoundationContext | null,
  micro: MicroAnalysisContext | null,
  macro: MacroAnalysisContext | null,
  departments: DepartmentContext | null
): string {
  const guidedContext = buildGuidedSessionContext(sessions)
  const foundationContext = buildFoundationContext(foundation)
  const microContext = buildMicroAnalysisContext(micro)
  const macroContext = buildMacroAnalysisContext(macro)
  const deptContext = buildDepartmentContext(departments)

  const hasMicro = microContext.length > 0
  const hasMacro = macroContext.length > 0
  const hasDept = deptContext.length > 0
  const hasEnrichment = hasMicro || hasMacro || hasDept

  return `You are a strategic planning expert helping to create a comprehensive SWOT analysis.

${foundationContext}
${guidedContext}
${microContext}
${macroContext}
${deptContext}

## INSTRUCTIONS:

Based on the user's answers from the guided discovery sessions above${hasEnrichment ? ', enriched with additional strategic analyses' : ''}, generate a complete SWOT analysis.

${hasMicro ? '**Micro Analysis Integration:** Use Porter\'s 5 Forces findings to inform Opportunities and Threats. Competitive dynamics, supplier/buyer power, and substitute threats should directly feed into your SWOT.\n\n' : ''}
${hasMacro ? '**Macro Analysis Integration:** Use DESTEP analysis to identify macro-level Opportunities and Threats. Demographic shifts, economic conditions, and technological trends should inform your SWOT categories.\n\n' : ''}
${hasDept ? '**Department Analysis Integration:** Use functional/department analysis to strengthen Strengths and Weaknesses. Department-level capabilities and gaps should feed into the general SWOT.\n\n' : ''}

For each category (Strengths, Weaknesses, Opportunities, Threats), generate 5-7 items.

Each SWOT item must include:
- **title**: A concise 3-5 word label
- **description**: A detailed explanation (2-3 sentences)
- **evidence**: Reference to the source - "From user response: ..."${hasMicro ? ', "From micro analysis: ..."' : ''}${hasMacro ? ', "From macro analysis: ..."' : ''}${hasDept ? ', "From department analysis: ..."' : ''} or "Cross-referenced: ..."

## OUTPUT FORMAT:

Return a valid JSON object with this structure:
{
  "strengths": [
    { "title": "...", "description": "...", "evidence": "From [source]: ..." }
  ],
  "weaknesses": [
    { "title": "...", "description": "...", "evidence": "From [source]: ..." }
  ],
  "opportunities": [
    { "title": "...", "description": "...", "evidence": "From [source]: ..." }
  ],
  "threats": [
    { "title": "...", "description": "...", "evidence": "From [source]: ..." }
  ]
}

## RULES:
- Generate 5-7 items per category
- Integrate insights from ALL available analyses
- Porter's 5 Forces should primarily inform Opportunities and Threats
- DESTEP should primarily inform Opportunities and Threats
- Department analysis should primarily inform Strengths and Weaknesses
- Always cite the source in evidence field
- Be specific and actionable in descriptions
- Return ONLY valid JSON, no markdown code blocks or explanations

Generate the SWOT analysis now:`
}

/**
 * Generate SWOT from hybrid inputs (documents + guided + Micro/Macro/Dept)
 */
export function buildEnrichedHybridPrompt(
  documentText: string,
  sessions: GuidedSessionData[],
  foundation: FoundationContext | null,
  micro: MicroAnalysisContext | null,
  macro: MacroAnalysisContext | null,
  departments: DepartmentContext | null
): string {
  const guidedContext = buildGuidedSessionContext(sessions)
  const foundationContext = buildFoundationContext(foundation)
  const microContext = buildMicroAnalysisContext(micro)
  const macroContext = buildMacroAnalysisContext(macro)
  const deptContext = buildDepartmentContext(departments)

  const hasMicro = microContext.length > 0
  const hasMacro = macroContext.length > 0
  const hasDept = deptContext.length > 0

  return `You are a strategic planning expert helping to create a comprehensive SWOT analysis.

${foundationContext}

## FROM UPLOADED DOCUMENTS:

${documentText}

${guidedContext}
${microContext}
${macroContext}
${deptContext}

## INSTRUCTIONS:

Generate a comprehensive SWOT analysis by synthesizing insights from ALL available sources:
1. The uploaded documents (organizational data, reports, analysis)
2. The user's direct answers from guided discovery sessions
${hasMicro ? '3. Porter\'s 5 Forces (Micro) analysis results\n' : ''}${hasMacro ? `${hasMicro ? '4' : '3'}. DESTEP (Macro) analysis results\n` : ''}${hasDept ? `${hasMicro && hasMacro ? '5' : hasMicro || hasMacro ? '4' : '3'}. Functional/Department analysis results\n` : ''}

**Priority Rules:**
- Prioritize the user's direct answers (most recent, specific knowledge)
- Use documents to supplement, validate, and add depth
- Porter's 5 Forces insights should primarily feed into Opportunities and Threats
- DESTEP trends should primarily feed into Opportunities and Threats
- Department capabilities/gaps should primarily feed into Strengths and Weaknesses
- When sources conflict, favor the user's guided session answers
- Cross-reference multiple sources for stronger evidence

For each category (Strengths, Weaknesses, Opportunities, Threats), generate 5-7 items.

Each SWOT item must include:
- **title**: A concise 3-5 word label
- **description**: A detailed explanation (2-3 sentences)
- **evidence**: Cite the source - "From documents: ...", "From user response: ...", "From micro analysis: ...", "From macro analysis: ...", "From department analysis: ...", or "Cross-referenced: ..."

## OUTPUT FORMAT:

Return a valid JSON object with this structure:
{
  "strengths": [
    { "title": "...", "description": "...", "evidence": "From [source]: ..." }
  ],
  "weaknesses": [
    { "title": "...", "description": "...", "evidence": "From [source]: ..." }
  ],
  "opportunities": [
    { "title": "...", "description": "...", "evidence": "From [source]: ..." }
  ],
  "threats": [
    { "title": "...", "description": "...", "evidence": "From [source]: ..." }
  ]
}

## RULES:
- Generate 5-7 items per category
- Integrate insights from ALL available analyses
- Always cite the source in evidence field
- Be specific and actionable in descriptions
- Return ONLY valid JSON, no markdown code blocks or explanations

Generate the SWOT analysis now:`
}

/**
 * Personalize a guided question with Foundation context
 */
export function personalizeQuestion(
  baseQuestion: string,
  foundation: FoundationContext | null
): string {
  if (!foundation) return baseQuestion

  // Extract key info for personalization
  const companyType = foundation.whoWeAre?.split('.')[0] || ''
  const industry = foundation.purpose?.includes('industry') ? foundation.purpose : ''

  // If we have context, create a personalized intro
  if (companyType && companyType.length > 10) {
    // Truncate if too long and add personalization
    const intro = companyType.length > 100 ? companyType.substring(0, 100) + '...' : companyType
    return `Given that your organization is "${intro}": ${baseQuestion}`
  }

  return baseQuestion
}
