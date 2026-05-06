import { NextRequest } from 'next/server'
import { auth } from '@/lib/auth/auth'
import prisma from '@/lib/db/client'
import { generateWithGeminiStream, GeminiRateLimitError, GeminiServiceOverloadedError } from '@/lib/ai/gemini'
import { FOUNDATION_INSTRUCTIONS } from '@/lib/ai/prompts/instructions/foundation'

interface QuestionAnswer {
  questionId: string
  question: string
  whatItCaptures: string
  answer: string
}

/**
 * POST /api/guided-session/[projectId]/[component]/generate
 * Generate Foundation content from guided session answers using AI
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ projectId: string; component: string }> }
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    const { projectId, component } = await params

    // Issue #15: Verify project access
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: {
        members: {
          where: { userId: session.user.id },
        },
      },
    })

    if (!project) {
      return new Response(JSON.stringify({ error: 'Project not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    const isOwner = project.ownerId === session.user.id
    const isMember = project.members.length > 0
    if (!isOwner && !isMember) {
      return new Response(JSON.stringify({ error: 'Access denied' }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    const body = await request.json()
    const { answers, feedback } = body as {
      answers: QuestionAnswer[]
      feedback?: string
    }

    if (!answers || !Array.isArray(answers)) {
      return new Response(JSON.stringify({ error: 'Answers are required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    // Get component-specific instructions
    const componentInstructions = getComponentInstructions(component)
    if (!componentInstructions) {
      return new Response(JSON.stringify({ error: 'Invalid component' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    // Build the prompt
    const prompt = buildGenerationPrompt(component, componentInstructions, answers, feedback)

    // Create streaming response
    const encoder = new TextEncoder()

    const stream = new ReadableStream({
      async start(controller) {
        let fullText = ''

        try {
          for await (const chunk of generateWithGeminiStream(prompt, {
            model: 'gemini-2.5-flash',
            temperature: 0.7,
            maxOutputTokens: 4096,
          })) {
            fullText += chunk
            const sseData = `data: ${JSON.stringify({ type: 'chunk', text: chunk })}\n\n`
            controller.enqueue(encoder.encode(sseData))
          }

          // Clean up the response - extract just the content
          const cleanedContent = cleanGeneratedContent(fullText)

          // Send completion event
          const completeData = `data: ${JSON.stringify({
            type: 'complete',
            content: cleanedContent,
          })}\n\n`
          controller.enqueue(encoder.encode(completeData))

        } catch (aiError) {
          let errorMessage = 'AI generation failed'

          if (aiError instanceof GeminiRateLimitError) {
            errorMessage = aiError.message
          } else if (aiError instanceof GeminiServiceOverloadedError) {
            errorMessage = aiError.message
          } else if (aiError instanceof Error) {
            errorMessage = aiError.message
          }

          const errorData = `data: ${JSON.stringify({
            type: 'error',
            error: errorMessage,
          })}\n\n`
          controller.enqueue(encoder.encode(errorData))
        }

        controller.close()
      },
    })

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    })
  } catch (error) {
    console.error('Generate endpoint error:', error)
    return new Response(JSON.stringify({ error: 'Failed to generate content' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}

/**
 * Get component-specific instructions from hard-coded Foundation instructions
 */
function getComponentInstructions(component: string) {
  const componentMap: Record<string, keyof typeof FOUNDATION_INSTRUCTIONS.components> = {
    'who-we-are': 'whoWeAre',
    'purpose': 'purpose',
    'winning-aspiration': 'winningAspiration',
    'north-star': 'northStar',
    'core-values': 'coreValues',
  }

  const key = componentMap[component]
  if (!key) return null

  return FOUNDATION_INSTRUCTIONS.components[key]
}

/**
 * Build the generation prompt using answers and component instructions
 */
function buildGenerationPrompt(
  component: string,
  instructions: ReturnType<typeof getComponentInstructions>,
  answers: QuestionAnswer[],
  feedback?: string
): string {
  if (!instructions) return ''

  const componentLabels: Record<string, string> = {
    'who-we-are': 'Who We Are',
    'purpose': 'Purpose of Existence',
    'winning-aspiration': 'Winning Aspiration',
    'north-star': 'North Star Metrics',
    'core-values': 'Core Values',
  }

  const componentLabel = componentLabels[component] || component

  // Format the answers into a readable format
  const answersText = answers
    .map((a, i) => `**Q${i + 1}: ${a.whatItCaptures}**\nQuestion: ${a.question}\nAnswer: ${a.answer || '(Not provided)'}`)
    .join('\n\n')

  // Build examples section
  let examplesSection = ''
  if ('examples' in instructions && instructions.examples) {
    if (component === 'north-star') {
      examplesSection = `**Reference Examples:**\n${(instructions.examples as Array<{ industry: string; metrics: string[] }>)
        .map(e => `- ${e.industry}:\n${e.metrics.map(m => `  - ${m}`).join('\n')}`)
        .join('\n')}`
    } else if (component === 'core-values') {
      examplesSection = `**Reference Examples:**\n${(instructions.examples as Array<{ value: string; behaviors: string[] }>)
        .map(e => `- ${e.value}:\n${e.behaviors.map(b => `  - ${b}`).join('\n')}`)
        .join('\n')}`
    } else {
      examplesSection = `**Reference Examples:**\n${(instructions.examples as Array<{ industry: string; statement: string }>)
        .map(e => `- ${e.industry}: "${e.statement}"`)
        .join('\n')}`
    }
  }

  // Build bad examples section
  let badExamplesSection = ''
  if ('badExamples' in instructions && instructions.badExamples) {
    if (component === 'north-star') {
      badExamplesSection = `**What to Avoid:**\n${(instructions.badExamples as Array<{ metrics: string[]; problem: string }>)
        .map(e => `- Metrics: ${e.metrics.join(', ')} — Problem: ${e.problem}`)
        .join('\n')}`
    } else if (component === 'core-values') {
      badExamplesSection = `**What to Avoid:**\n${(instructions.badExamples as Array<{ value: string; behaviors: string[]; problem: string }>)
        .map(e => `- ${e.value}: "${e.behaviors.join(', ')}" — Problem: ${e.problem}`)
        .join('\n')}`
    } else {
      badExamplesSection = `**What to Avoid:**\n${(instructions.badExamples as Array<{ statement: string; problem: string }>)
        .map(e => `- "${e.statement}" — Problem: ${e.problem}`)
        .join('\n')}`
    }
  }

  // Add special formatting instructions for north-star and core-values
  let formatInstructions = ''
  if (component === 'north-star') {
    formatInstructions = `
**CRITICAL FORMATTING:**
- Output ONLY bullet points, each starting with "- "
- Each metric must be specific and measurable (numbers, percentages, targets)
- Do NOT write paragraphs or narrative text
- Limit to 3-5 metrics

Example correct format:
- 100 outlets in operation
- 1 million orders fulfilled annually
- Maintain 85%+ customer retention rate`
  } else if (component === 'core-values') {
    formatInstructions = `
**CRITICAL FORMATTING:**
- Each value starts with "Value X: [Value Name]" on its own line
- Followed by 2-4 behavioral examples as bullet points starting with "- "
- Limit to 3-5 values total

Example correct format:
Value 1: Radical Transparency
- Share progress and setbacks in public channels daily
- Give direct feedback to colleagues within 24 hours

Value 2: Relentless Ownership
- Own a problem until it is fully resolved
- Fix process gaps without being asked`
  }

  return `You are an elite AI Strategy Consultant. Your task is to generate a ${componentLabel} statement based on the user's answers to guided questions.

${FOUNDATION_INSTRUCTIONS.general}

## Component: ${componentLabel}

**Definition:** ${instructions.definition}

**Requirements:**
${instructions.requirements.map(r => `- ${r}`).join('\n')}

**What to Avoid:** ${instructions.whatToAvoid}

**Prompting Approach:** ${instructions.promptingApproach}

**Output Format:** ${instructions.format}

${examplesSection}

${badExamplesSection}

${formatInstructions}

## User's Answers from Guided Session

${answersText}

${feedback ? `## User Feedback for Regeneration\n${feedback}\n` : ''}

## Task

Based on the user's answers above, generate a professional ${componentLabel} statement.
- Synthesize all the information provided into a cohesive output
- Follow the format and requirements specified above
- Maintain the user's original intent while improving clarity and professionalism
- Do NOT add information that wasn't provided
- Output ONLY the final ${componentLabel} content, no explanations or preambles`
}

/**
 * Clean up the generated content - remove markdown wrappers, etc.
 */
function cleanGeneratedContent(text: string): string {
  let cleaned = text.trim()

  // Remove markdown code blocks if present
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:\w+)?\n?/, '').replace(/```\s*$/, '')
  }

  // Remove any "Here is..." or similar preambles
  const preamblePatterns = [
    /^Here(?:'s| is) (?:the |your |a )?(?:generated |refined |)?\w+[\s\S]*?:\s*\n*/i,
    /^Based on [\s\S]*?:\s*\n*/i,
    /^The following [\s\S]*?:\s*\n*/i,
  ]

  for (const pattern of preamblePatterns) {
    cleaned = cleaned.replace(pattern, '')
  }

  return cleaned.trim()
}
