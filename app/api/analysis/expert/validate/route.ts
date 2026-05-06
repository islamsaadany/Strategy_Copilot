import { NextRequest, NextResponse } from 'next/server'
import { generateWithGemini, parseAIJsonResponse, GeminiRateLimitError } from '@/lib/ai/gemini'

/**
 * POST /api/analysis/expert/validate
 *
 * AI-powered validation of expert mode uploaded data.
 * Checks 5 coverage areas and returns a structured validation report.
 *
 * Input: { internalData, microData, macroData, interviewees, departments }
 * Output: Validation report with coverage levels, quality, and gaps
 */

interface CoverageArea {
  area: string
  coverageLevel: 'full' | 'partial' | 'missing'
  dataQuality: 'rich' | 'adequate' | 'thin' | 'none'
  gaps: string[]
  details: string
}

interface ValidationReport {
  overallScore: number // 1-10
  summary: string
  areas: CoverageArea[]
  respondentDiversity: {
    score: 'strong' | 'adequate' | 'weak'
    details: string
    uniqueDepartments: number
    uniqueRoles: number
  }
  dataQualityChecks: {
    specificity: { score: 'strong' | 'adequate' | 'weak'; details: string }
    consistency: { score: 'strong' | 'adequate' | 'weak'; details: string }
    recency: { score: 'strong' | 'adequate' | 'weak'; details: string }
    quantitativeData: { score: 'strong' | 'adequate' | 'weak'; details: string }
  }
  recommendation: 'full_coverage' | 'partial_gaps' | 'minimal_data'
  recommendationMessage: string
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      internalData,     // Parsed interview template data
      microData,        // Porter's data (files/template/deep search flag)
      macroData,        // DESTEP data (files/template/deep search flag)
      interviewees,     // List of interviewees {name, department, title}
      departments,      // Project departments
      deepSearchMicro,  // Whether Deep Search is enabled for micro
      deepSearchMacro,  // Whether Deep Search is enabled for macro
    } = body

    // Build context summary for AI
    const contextParts: string[] = []

    // Internal data context
    if (internalData) {
      contextParts.push('=== INTERNAL DATA (Interview Template) ===')
      if (internalData.stats) {
        contextParts.push(`Respondents: ${internalData.stats.totalRespondents}`)
        contextParts.push(`Fill rate: ${internalData.stats.fillRate}%`)
        contextParts.push(`Foundation coverage: ${internalData.stats.foundationCoverage}/6 questions`)
        contextParts.push(`SWOT coverage: ${internalData.stats.swotCoverage}/4 categories`)
        contextParts.push(`Department coverage: ${internalData.stats.departmentCoverage} questions answered`)
      }
      if (internalData.swotAnswers) {
        contextParts.push('\nSWOT Answers:')
        for (const q of internalData.swotAnswers) {
          const filledAnswers = q.answers?.filter((a: { answer: string }) => a.answer) || []
          contextParts.push(`Q${q.questionNumber} (${q.questionText}): ${filledAnswers.length} responses`)
          for (const a of filledAnswers.slice(0, 3)) {
            contextParts.push(`  - ${a.respondent}: "${a.answer.substring(0, 200)}"`)
          }
        }
      }
      if (internalData.departmentAnswers) {
        contextParts.push('\nDepartment Answers:')
        for (const q of internalData.departmentAnswers) {
          const filledAnswers = q.answers?.filter((a: { answer: string }) => a.answer) || []
          contextParts.push(`${q.questionText}: ${filledAnswers.length} responses`)
        }
      }
    }

    // Interviewees
    if (interviewees && interviewees.length > 0) {
      contextParts.push('\n=== INTERVIEWEES ===')
      for (const i of interviewees) {
        contextParts.push(`- ${i.name} | ${i.department} | ${i.title}`)
      }
    }

    // Micro data context
    contextParts.push('\n=== MICRO ANALYSIS DATA (Porter\'s 5 Forces) ===')
    if (microData?.forces) {
      for (const f of microData.forces) {
        const filledAnswers = f.answers?.filter((a: { answer: string }) => a.answer) || []
        contextParts.push(`${f.force}: ${filledAnswers.length} sources`)
        for (const a of filledAnswers.slice(0, 2)) {
          contextParts.push(`  - "${a.answer.substring(0, 200)}"`)
        }
      }
    } else if (deepSearchMicro) {
      contextParts.push('Deep Search will be used to gather micro analysis data automatically.')
    } else {
      contextParts.push('No micro analysis data provided.')
    }

    // Macro data context
    contextParts.push('\n=== MACRO ANALYSIS DATA (DESTEP) ===')
    if (macroData?.dimensions) {
      for (const d of macroData.dimensions) {
        const filledAnswers = d.answers?.filter((a: { answer: string }) => a.answer) || []
        contextParts.push(`${d.dimension}: ${filledAnswers.length} sources`)
        for (const a of filledAnswers.slice(0, 2)) {
          contextParts.push(`  - "${a.answer.substring(0, 200)}"`)
        }
      }
    } else if (deepSearchMacro) {
      contextParts.push('Deep Search will be used to gather macro analysis data automatically.')
    } else {
      contextParts.push('No macro analysis data provided.')
    }

    // Departments
    if (departments && departments.length > 0) {
      contextParts.push(`\n=== PROJECT DEPARTMENTS (${departments.length}) ===`)
      for (const d of departments) {
        contextParts.push(`- ${d.name}`)
      }
    }

    const dataContext = contextParts.join('\n')

    // Build validation prompt
    const prompt = buildValidationPrompt(dataContext, deepSearchMicro, deepSearchMacro)

    // Call AI
    const aiResponse = await generateWithGemini(prompt, {
      model: 'gemini-2.5-flash',
      temperature: 0.3,
      maxOutputTokens: 4096,
      jsonMode: true,
    })

    const report = parseAIJsonResponse(aiResponse) as ValidationReport

    return NextResponse.json({ success: true, data: report })

  } catch (error) {
    if (error instanceof GeminiRateLimitError) {
      return NextResponse.json(
        { success: false, error: `Rate limited. Please try again in ${error.retryAfterSeconds || 30} seconds.` },
        { status: 429 }
      )
    }
    console.error('Validation error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to validate data. Please try again.' },
      { status: 500 }
    )
  }
}

function buildValidationPrompt(dataContext: string, deepSearchMicro: boolean, deepSearchMacro: boolean): string {
  return `You are an expert strategy consultant validating data completeness for a Situational Analysis.

The user has provided data through an Expert Mode upload flow. Analyze the provided data and produce a comprehensive validation report.

DATA PROVIDED:
${dataContext}

VALIDATION INSTRUCTIONS:

1. **Coverage Areas** — Assess each of these 5 areas:
   - Internal Analysis (Strengths & Weaknesses from Q7-Q8 of interview)
   - External Analysis (Opportunities & Threats from Q9-Q10 of interview)
   - Micro Analysis (Porter's 5 Forces — ${deepSearchMicro ? 'Deep Search enabled, count as partial coverage' : 'from uploaded data'})
   - Macro Analysis (DESTEP factors — ${deepSearchMacro ? 'Deep Search enabled, count as partial coverage' : 'from uploaded data'})
   - Department-Specific Insights (Q11 own dept + Q12 other depts)

2. **For each area**, determine:
   - coverageLevel: "full" (all aspects covered with data), "partial" (some aspects covered), "missing" (no data)
   - dataQuality: "rich" (detailed, specific answers), "adequate" (basic but usable), "thin" (very brief/vague), "none" (no data)
   - gaps: specific missing elements (e.g., "No data for Supplier Power force")
   - details: brief explanation of what was found

3. **Respondent Diversity** — Evaluate:
   - Are there respondents from different departments?
   - Are there different seniority levels (C-suite, directors, managers)?
   - Give a score: "strong", "adequate", or "weak"

4. **Data Quality Checks**:
   - Specificity: Do answers include specific examples, numbers, metrics?
   - Consistency: Are answers internally consistent or contradictory?
   - Recency: Do answers reference current/recent situations?
   - Quantitative Data: Are there measurable metrics mentioned?

5. **Overall Recommendation**:
   - "full_coverage" — Sufficient data for comprehensive analysis (score >= 7)
   - "partial_gaps" — Usable but with notable gaps (score 4-6)
   - "minimal_data" — Insufficient for meaningful analysis (score < 4)

Respond with ONLY valid JSON in this exact structure:
{
  "overallScore": <number 1-10>,
  "summary": "<2-3 sentence overall assessment>",
  "areas": [
    {
      "area": "Internal Analysis",
      "coverageLevel": "full|partial|missing",
      "dataQuality": "rich|adequate|thin|none",
      "gaps": ["<specific gap>"],
      "details": "<brief details>"
    }
  ],
  "respondentDiversity": {
    "score": "strong|adequate|weak",
    "details": "<explanation>",
    "uniqueDepartments": <number>,
    "uniqueRoles": <number>
  },
  "dataQualityChecks": {
    "specificity": { "score": "strong|adequate|weak", "details": "<explanation>" },
    "consistency": { "score": "strong|adequate|weak", "details": "<explanation>" },
    "recency": { "score": "strong|adequate|weak", "details": "<explanation>" },
    "quantitativeData": { "score": "strong|adequate|weak", "details": "<explanation>" }
  },
  "recommendation": "full_coverage|partial_gaps|minimal_data",
  "recommendationMessage": "<human-readable recommendation>"
}`
}
