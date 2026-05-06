import { NextRequest } from 'next/server'
import prisma from '@/lib/db/client'
import { generateWithGemini, parseAIJsonResponse, GeminiRateLimitError, GeminiServiceOverloadedError } from '@/lib/ai/gemini'
import { createProgressEvent, createErrorEvent, createSuccessEvent } from '@/lib/utils/copilotMessages'
import { auth } from '@/lib/auth/auth'
import { logActivity } from '@/lib/activity/logActivity'

/**
 * POST /api/analysis/expert/generate
 *
 * Multi-output generation from expert mode uploaded data.
 * Generates: General SWOT + Department SWOT + Micro Analysis + Macro Analysis
 * Uses streaming progress events (SSE).
 */
export async function POST(request: NextRequest) {
  const encoder = new TextEncoder()

  const stream = new ReadableStream({
    async start(controller) {
      try {
        const session = await auth()
        const userId = session?.user?.id

        const body = await request.json()
        const {
          projectId,
          internalData,
          microData,
          macroData,
          deepSearchMicro,
          deepSearchMacro,
          validationReport,
        } = body

        if (!projectId) {
          controller.enqueue(encoder.encode(createErrorEvent('Project ID is required')))
          controller.close()
          return
        }

        // Step 1: Initialize
        controller.enqueue(encoder.encode(createProgressEvent('init', 'Starting expert mode generation...', 5)))

        // Step 2: Fetch foundation data
        controller.enqueue(encoder.encode(createProgressEvent('foundation', 'Loading foundation context...', 10)))

        const foundationActive = await prisma.foundationActive.findUnique({ where: { projectId } })
        let foundationContext = ''
        if (foundationActive) {
          const iterations = await prisma.foundationIteration.findMany({ where: { projectId } })
          const components = [
            { key: 'whoWeAre', version: foundationActive.whoWeAreVersion, label: 'Who We Are' },
            { key: 'purpose', version: foundationActive.purposeVersion, label: 'Purpose' },
            { key: 'winningAspiration', version: foundationActive.winningAspirationVersion, label: 'Winning Aspiration' },
            { key: 'northStar', version: foundationActive.northStarVersion, label: 'North Star' },
            { key: 'coreValues', version: foundationActive.coreValuesVersion, label: 'Core Values' },
          ]
          for (const c of components) {
            const iter = iterations.find((i: any) => i.version === c.version)
            if (iter) {
              const val = (iter as any)[c.key]
              if (val) foundationContext += `\n${c.label}: ${val}`
            }
          }
        }

        // Step 3: Fetch project settings (departments, company info)
        const projectSettings = await prisma.projectSettings.findUnique({ where: { projectId } })
        const departments: { id: string; name: string }[] =
          Array.isArray(projectSettings?.departments) ? (projectSettings!.departments as any[]) : []
        const companyName = projectSettings?.companyName || 'the organization'

        // Build data context strings from uploaded data
        const internalContext = buildInternalContext(internalData)
        const microContext = buildMicroContext(microData, deepSearchMicro)
        const macroContext = buildMacroContext(macroData, deepSearchMacro)

        // ── Generate General SWOT ──
        controller.enqueue(encoder.encode(createProgressEvent('swot', 'Generating General SWOT analysis...', 20)))

        let swotResult = null
        try {
          const swotPrompt = buildSwotPrompt(companyName, foundationContext, internalContext, microContext, macroContext)
          const swotResponse = await generateWithGemini(swotPrompt, {
            model: 'gemini-2.5-flash',
            temperature: 0.7,
            maxOutputTokens: 8192,
            jsonMode: true,
          })
          swotResult = parseAIJsonResponse(swotResponse)

          // Save to DB
          if (swotResult) {
            controller.enqueue(encoder.encode(createProgressEvent('swot_save', 'Saving SWOT analysis...', 35)))
            const existingCount = await prisma.swotIteration.count({ where: { projectId } })
            await prisma.swotIteration.create({
              data: {
                projectId,
                version: existingCount + 1,
                strengths: swotResult.strengths || [],
                weaknesses: swotResult.weaknesses || [],
                opportunities: swotResult.opportunities || [],
                threats: swotResult.threats || [],
              },
            })
          }
        } catch (swotErr) {
          console.error('SWOT generation error:', swotErr)
          controller.enqueue(encoder.encode(createProgressEvent('swot_error', 'SWOT generation had issues, continuing...', 35)))
        }

        // ── Generate Department SWOT ──
        if (departments.length > 0 && internalData?.departmentAnswers?.length > 0) {
          controller.enqueue(encoder.encode(createProgressEvent('dept', 'Generating Department SWOT...', 45)))

          try {
            const deptPrompt = buildDepartmentPrompt(companyName, departments, internalData.departmentAnswers)
            const deptResponse = await generateWithGemini(deptPrompt, {
              model: 'gemini-2.5-flash',
              temperature: 0.7,
              maxOutputTokens: 8192,
              jsonMode: true,
            })
            const deptResult = parseAIJsonResponse(deptResponse)

            if (deptResult) {
              controller.enqueue(encoder.encode(createProgressEvent('dept_save', 'Saving Department SWOT...', 55)))
              const existingDeptCount = await prisma.departmentSwotIteration.count({ where: { projectId } })
              await prisma.departmentSwotIteration.create({
                data: {
                  projectId,
                  version: existingDeptCount + 1,
                  departmentSwot: deptResult,
                },
              })
            }
          } catch (deptErr) {
            console.error('Department SWOT error:', deptErr)
            controller.enqueue(encoder.encode(createProgressEvent('dept_error', 'Department SWOT had issues, continuing...', 55)))
          }
        }

        // ── Generate Micro Analysis ──
        if (microContext || deepSearchMicro) {
          controller.enqueue(encoder.encode(createProgressEvent('micro', 'Generating Micro Analysis (Porter\'s 5 Forces)...', 60)))

          try {
            const microPrompt = buildMicroPrompt(companyName, foundationContext, microContext)
            const microResponse = await generateWithGemini(microPrompt, {
              model: 'gemini-2.5-flash',
              temperature: 0.7,
              maxOutputTokens: 6144,
              jsonMode: true,
            })
            const microResult = parseAIJsonResponse(microResponse)

            if (microResult) {
              controller.enqueue(encoder.encode(createProgressEvent('micro_save', 'Saving Micro Analysis...', 70)))
              const existingMicroCount = await prisma.microAnalysisIteration.count({ where: { projectId } })
              await prisma.microAnalysisIteration.create({
                data: {
                  projectId,
                  version: existingMicroCount + 1,
                  competitiveRivalry: microResult.competitiveRivalry || [],
                  threatOfNewEntrants: microResult.threatOfNewEntrants || [],
                  threatOfSubstitutes: microResult.threatOfSubstitutes || [],
                  supplierPower: microResult.supplierPower || [],
                  buyerPower: microResult.buyerPower || [],
                  overallAssessment: microResult.overallAssessment || '',
                  conversationHistory: [{ source: 'expert-mode', data: microData }],
                },
              })
            }
          } catch (microErr) {
            console.error('Micro generation error:', microErr)
            controller.enqueue(encoder.encode(createProgressEvent('micro_error', 'Micro analysis had issues, continuing...', 70)))
          }
        }

        // ── Generate Macro Analysis ──
        if (macroContext || deepSearchMacro) {
          controller.enqueue(encoder.encode(createProgressEvent('macro', 'Generating Macro Analysis (DESTEP)...', 75)))

          try {
            const macroPrompt = buildMacroPrompt(companyName, foundationContext, macroContext)
            const macroResponse = await generateWithGemini(macroPrompt, {
              model: 'gemini-2.5-flash',
              temperature: 0.7,
              maxOutputTokens: 6144,
              jsonMode: true,
            })
            const macroResult = parseAIJsonResponse(macroResponse)

            if (macroResult) {
              controller.enqueue(encoder.encode(createProgressEvent('macro_save', 'Saving Macro Analysis...', 85)))
              const existingMacroCount = await prisma.macroAnalysisIteration.count({ where: { projectId } })
              await prisma.macroAnalysisIteration.create({
                data: {
                  projectId,
                  version: existingMacroCount + 1,
                  demographic: macroResult.demographic || [],
                  economic: macroResult.economic || [],
                  social: macroResult.social || [],
                  technological: macroResult.technological || [],
                  environmental: macroResult.environmental || [],
                  political: macroResult.political || [],
                  overallAssessment: macroResult.overallAssessment || '',
                  conversationHistory: [{ source: 'expert-mode', data: macroData }],
                },
              })
            }
          } catch (macroErr) {
            console.error('Macro generation error:', macroErr)
            controller.enqueue(encoder.encode(createProgressEvent('macro_error', 'Macro analysis had issues, continuing...', 85)))
          }
        }

        // Step: Complete
        controller.enqueue(encoder.encode(createProgressEvent('complete', 'Analysis generation complete!', 100)))

        // Log activity
        if (userId) {
          await logActivity({
            userId,
            projectId,
            action: 'generated',
            targetType: 'analysis',
            targetName: 'Expert Mode Situational Analysis',
          }).catch(console.error)
        }

        controller.enqueue(encoder.encode(createSuccessEvent({
          message: 'Expert mode generation complete',
          outputs: {
            swot: !!swotResult,
            departments: departments.length > 0 && internalData?.departmentAnswers?.length > 0,
            micro: !!(microContext || deepSearchMicro),
            macro: !!(macroContext || deepSearchMacro),
          },
        })))
        controller.close()

      } catch (error) {
        console.error('Expert generation error:', error)
        if (error instanceof GeminiRateLimitError) {
          controller.enqueue(encoder.encode(createErrorEvent(
            `AI rate limit reached. Please try again in ${error.retryAfterSeconds || 30} seconds.`,
            { retryAfterSeconds: error.retryAfterSeconds }
          )))
        } else if (error instanceof GeminiServiceOverloadedError) {
          controller.enqueue(encoder.encode(createErrorEvent('AI service is temporarily overloaded. Please try again shortly.')))
        } else {
          controller.enqueue(encoder.encode(createErrorEvent('Generation failed. Please try again.')))
        }
        controller.close()
      }
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  })
}

// ─── Context Builders ─────────────────────────────────────────────────────

function buildInternalContext(internalData: any): string {
  if (!internalData) return ''
  const parts: string[] = []

  if (internalData.swotAnswers) {
    for (const q of internalData.swotAnswers) {
      const filled = q.answers?.filter((a: any) => a.answer) || []
      if (filled.length > 0) {
        parts.push(`\n${q.questionText}:`)
        for (const a of filled) {
          parts.push(`  [${a.respondent}]: ${a.answer}`)
        }
      }
    }
  }

  if (internalData.departmentAnswers) {
    parts.push('\nDepartment Data:')
    for (const q of internalData.departmentAnswers) {
      const filled = q.answers?.filter((a: any) => a.answer) || []
      if (filled.length > 0) {
        parts.push(`  ${q.questionText}:`)
        for (const a of filled) {
          parts.push(`    [${a.respondent}]: ${a.answer}`)
        }
      }
    }
  }

  return parts.join('\n')
}

function buildMicroContext(microData: any, deepSearch: boolean): string {
  if (!microData?.forces) return deepSearch ? '[Deep Search data will be used]' : ''
  const parts: string[] = []
  for (const f of microData.forces) {
    const filled = f.answers?.filter((a: any) => a.answer) || []
    if (filled.length > 0) {
      parts.push(`\n${f.force}:`)
      for (const a of filled) {
        parts.push(`  [${a.respondent}]: ${a.answer}`)
      }
    }
  }
  return parts.join('\n')
}

function buildMacroContext(macroData: any, deepSearch: boolean): string {
  if (!macroData?.dimensions) return deepSearch ? '[Deep Search data will be used]' : ''
  const parts: string[] = []
  for (const d of macroData.dimensions) {
    const filled = d.answers?.filter((a: any) => a.answer) || []
    if (filled.length > 0) {
      parts.push(`\n${d.dimension}:`)
      for (const a of filled) {
        parts.push(`  [${a.respondent}]: ${a.answer}`)
      }
    }
  }
  return parts.join('\n')
}

// ─── Prompt Builders ──────────────────────────────────────────────────────

function buildSwotPrompt(company: string, foundation: string, internal: string, micro: string, macro: string): string {
  return `You are an expert strategy consultant generating a comprehensive SWOT analysis for ${company}.

CONTEXT:
${foundation ? `\nFoundation:\n${foundation}` : ''}
${internal ? `\nInterview Data (Internal Analysis):\n${internal}` : ''}
${micro ? `\nMicro Analysis Context:\n${micro}` : ''}
${macro ? `\nMacro Analysis Context:\n${macro}` : ''}

INSTRUCTIONS:
Synthesize all interview responses and data into a comprehensive SWOT analysis.
- Cross-reference multiple respondents' perspectives
- Identify common themes and unique insights
- Generate 5-8 items per SWOT category
- Each item should have a title (max 10 words) and description (2-3 sentences)
- Be specific and actionable, not generic

Return ONLY valid JSON:
{
  "strengths": [{"title": "...", "description": "..."}],
  "weaknesses": [{"title": "...", "description": "..."}],
  "opportunities": [{"title": "...", "description": "..."}],
  "threats": [{"title": "...", "description": "..."}]
}`
}

function buildDepartmentPrompt(company: string, departments: { id: string; name: string }[], deptAnswers: any[]): string {
  let deptContext = ''
  for (const q of deptAnswers) {
    const filled = q.answers?.filter((a: any) => a.answer) || []
    if (filled.length > 0) {
      deptContext += `\n${q.questionText}:`
      for (const a of filled) {
        deptContext += `\n  [${a.respondent}]: ${a.answer}`
      }
    }
  }

  const deptNames = departments.map(d => d.name).join(', ')

  return `You are a strategy consultant analyzing department-level strengths and weaknesses for ${company}.

DEPARTMENTS: ${deptNames}

INTERVIEW DATA:
${deptContext}

INSTRUCTIONS:
For each department, synthesize interview responses into:
- 3-5 strengths (title + description)
- 3-5 weaknesses (title + description)
Cross-reference how different respondents view the same department.

Return ONLY valid JSON - an object where keys are department names:
{
  "${departments[0]?.name || 'Department'}": {
    "strengths": [{"title": "...", "description": "..."}],
    "weaknesses": [{"title": "...", "description": "..."}]
  }
}`
}

function buildMicroPrompt(company: string, foundation: string, microContext: string): string {
  return `You are a strategy consultant performing Porter's 5 Forces analysis for ${company}.

${foundation ? `Foundation Context:\n${foundation}\n` : ''}
MICRO ANALYSIS DATA:
${microContext}

INSTRUCTIONS:
Analyze each of Porter's 5 Forces based on the provided data.
For each force, generate 3-5 insights with title and description.
Include an overall competitive assessment.

Valid values for "impact": "high", "medium", "low"

Return ONLY valid JSON:
{
  "competitiveRivalry": [{"title": "...", "description": "...", "impact": "high"}],
  "threatOfNewEntrants": [{"title": "...", "description": "...", "impact": "high"}],
  "threatOfSubstitutes": [{"title": "...", "description": "...", "impact": "high"}],
  "supplierPower": [{"title": "...", "description": "...", "impact": "high"}],
  "buyerPower": [{"title": "...", "description": "...", "impact": "high"}],
  "overallAssessment": "2-3 sentence summary of competitive position"
}`
}

function buildMacroPrompt(company: string, foundation: string, macroContext: string): string {
  return `You are a strategy consultant performing DESTEP macro analysis for ${company}.

${foundation ? `Foundation Context:\n${foundation}\n` : ''}
MACRO ANALYSIS DATA:
${macroContext}

INSTRUCTIONS:
Analyze each DESTEP dimension based on the provided data.
For each dimension, generate 3-5 trends with title, description, and impact level.
Include an overall macro environment assessment.

Valid values for "impact": "high", "medium", "low"
Valid values for "trend": "growing", "stable", "declining"

Return ONLY valid JSON:
{
  "demographic": [{"title": "...", "description": "...", "impact": "high", "trend": "growing"}],
  "economic": [{"title": "...", "description": "...", "impact": "high", "trend": "growing"}],
  "social": [{"title": "...", "description": "...", "impact": "high", "trend": "growing"}],
  "technological": [{"title": "...", "description": "...", "impact": "high", "trend": "growing"}],
  "environmental": [{"title": "...", "description": "...", "impact": "high", "trend": "growing"}],
  "political": [{"title": "...", "description": "...", "impact": "high", "trend": "growing"}],
  "overallAssessment": "2-3 sentence summary of macro environment"
}`
}
