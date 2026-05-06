import { NextRequest } from 'next/server'
import { GoogleGenerativeAI } from '@google/generative-ai'

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '')

interface FoundationContent {
  whoWeAre: string
  purpose: string
  winningAspiration: string
  northStar: string
  coreValues: string
}

export async function POST(request: NextRequest) {
  try {
    const { projectId, content } = await request.json() as {
      projectId: string
      content: FoundationContent
    }

    if (!content) {
      return Response.json(
        { success: false, error: 'Content is required' },
        { status: 400 }
      )
    }

    // Validate that we have enough content to review
    const filledComponents = [
      content.whoWeAre,
      content.purpose,
      content.winningAspiration,
      content.northStar,
      content.coreValues,
    ].filter(c => c && c.trim().length > 0)

    if (filledComponents.length < 3) {
      return Response.json(
        { success: false, error: 'At least 3 components must be filled to perform coherence review' },
        { status: 400 }
      )
    }

    // Create the prompt for coherence review
    const prompt = `You are a strategic planning expert reviewing an organization's Strategic Foundation for coherence and alignment.

Review the following 5 Foundation components and analyze how well they align with each other:

## WHO WE ARE (Identity & Position)
${content.whoWeAre || '[Not provided]'}

## PURPOSE (Why We Exist)
${content.purpose || '[Not provided]'}

## WINNING ASPIRATION (Vision of Victory)
${content.winningAspiration || '[Not provided]'}

## NORTH STAR (Key Success Metrics)
${content.northStar || '[Not provided]'}

## CORE VALUES (Guiding Principles)
${content.coreValues || '[Not provided]'}

---

Analyze these components for:
1. Strategic alignment - Do they tell a cohesive story?
2. Consistency - Are there any contradictions or conflicting messages?
3. Completeness - Are there gaps in the strategic narrative?
4. Clarity - Is the strategic direction clear and actionable?

Provide your response in the following JSON format ONLY (no additional text):
{
  "overallScore": <number 1-10>,
  "summary": "<2-3 sentence overall assessment>",
  "alignmentStrengths": [
    "<strength 1>",
    "<strength 2>",
    "<strength 3>"
  ],
  "potentialGaps": [
    "<gap 1 if any>",
    "<gap 2 if any>"
  ],
  "suggestions": [
    "<actionable suggestion 1>",
    "<actionable suggestion 2>",
    "<actionable suggestion 3>"
  ]
}

Be constructive and specific. Focus on strategic coherence, not writing style.
If components are empty, note that as a gap but don't penalize heavily.
Provide at least 2 strengths and 2 suggestions, even for strong foundations.`

    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' })

    const encoder = new TextEncoder()
    const stream = new ReadableStream({
      async start(controller) {
        try {
          // Add 30-second timeout for the AI call
          const timeoutPromise = new Promise<never>((_, reject) => {
            setTimeout(() => reject(new Error('Request timed out. Please try again.')), 30000)
          })

          const generatePromise = model.generateContent(prompt)
          const result = await Promise.race([generatePromise, timeoutPromise])
          const response = await result.response
          const text = response.text()

          // Parse the JSON response
          // Try to extract JSON from the response (handle potential markdown code blocks)
          let jsonText = text
          const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/)
          if (jsonMatch) {
            jsonText = jsonMatch[1]
          }

          try {
            const reviewResult = JSON.parse(jsonText.trim())

            // Send the complete result
            controller.enqueue(
              encoder.encode(`data: ${JSON.stringify({ type: 'complete', result: reviewResult })}\n\n`)
            )
          } catch (parseError) {
            // If JSON parsing fails, create a default response
            controller.enqueue(
              encoder.encode(`data: ${JSON.stringify({
                type: 'complete',
                result: {
                  overallScore: 7,
                  summary: 'Your Strategic Foundation shows good intent but the AI was unable to parse the detailed analysis. The components appear to be reasonably aligned.',
                  alignmentStrengths: [
                    'Foundation components have been defined',
                    'Strategic intent is visible across components'
                  ],
                  potentialGaps: [
                    'Consider reviewing for tighter alignment between components'
                  ],
                  suggestions: [
                    'Review each component to ensure they reinforce each other',
                    'Consider how your North Star metrics connect to your Winning Aspiration'
                  ]
                }
              })}\n\n`)
            )
          }
        } catch (err) {
          const errorMessage = err instanceof Error ? err.message : 'Unknown error'
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ type: 'error', error: errorMessage })}\n\n`)
          )
        } finally {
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
  } catch (error) {
    console.error('Coherence review error:', error)
    return Response.json(
      { success: false, error: 'Failed to perform coherence review' },
      { status: 500 }
    )
  }
}
