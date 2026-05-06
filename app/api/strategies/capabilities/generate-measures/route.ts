import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db/client'
import { successResponse, errorResponse, handleApiError } from '@/lib/utils/api'
import { generateWithGemini, parseAIJsonResponse, GeminiRateLimitError, GeminiServiceOverloadedError } from '@/lib/ai/gemini'

// Allow up to 60s for AI generation
export const maxDuration = 60

/**
 * POST /api/strategies/capabilities/generate-measures
 * Generate key measures and key tactics for selected capabilities
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { projectId, selectedCapabilityIds, capabilities: inlineCapabilities } = body

    if (!projectId) {
      return errorResponse('Project ID is required')
    }

    let selectedCapabilities: any[]

    if (inlineCapabilities && Array.isArray(inlineCapabilities) && inlineCapabilities.length > 0) {
      // New path: capabilities passed directly from copilot panel
      selectedCapabilities = inlineCapabilities
    } else if (selectedCapabilityIds && selectedCapabilityIds.length > 0) {
      // Legacy path: capability IDs from expert mode
      const latestCapabilities = await prisma.coreCapabilitiesIteration.findFirst({
        where: { projectId },
        orderBy: { version: 'desc' },
      })

      if (!latestCapabilities || !latestCapabilities.capabilities) {
        return errorResponse('No capabilities found. Please generate capabilities first.')
      }

      const capabilities = latestCapabilities.capabilities as any[]
      selectedCapabilities = capabilities.filter(cap =>
        selectedCapabilityIds.includes(cap.id)
      )

      if (selectedCapabilities.length === 0) {
        return errorResponse('No matching capabilities found')
      }
    } else {
      return errorResponse('Please provide capabilities or selectedCapabilityIds')
    }

    // Get project settings for context
    const projectSettings = await prisma.projectSettings.findUnique({
      where: { projectId },
    })

    const departments = (projectSettings?.departments as any[]) || []

    // Get global settings
    const settings = await prisma.settings.findUnique({
      where: { id: 'global' },
    })

    // Build prompt for generating measures and tactics
    const prompt = buildMeasuresTacticsPrompt(selectedCapabilities, departments, settings)

    // Call Gemini AI
    let aiResponse: string
    try {
      aiResponse = await generateWithGemini(prompt, {
        model: 'gemini-2.5-flash',
        temperature: 0.7,
        maxOutputTokens: 4096,
        jsonMode: true,
      })
    } catch (aiError) {
      if (aiError instanceof GeminiRateLimitError) {
        return NextResponse.json({
          success: false,
          error: aiError.message,
          rateLimitInfo: aiError.toJSON(),
        }, { status: 429 })
      }
      if (aiError instanceof GeminiServiceOverloadedError) {
        return NextResponse.json({
          success: false,
          error: aiError.message,
          serviceOverloadedInfo: aiError.toJSON(),
        }, { status: 503 })
      }
      throw aiError
    }

    // Parse AI response
    let measuresData: any
    try {
      measuresData = parseAIJsonResponse(aiResponse)
    } catch (parseError) {
      const errorMsg = parseError instanceof Error ? parseError.message : 'Unknown parse error'
      return errorResponse(`Failed to parse AI response: ${errorMsg}. Please try again.`)
    }

    // Update capabilities with generated measures and tactics
    const updatedCapabilities = selectedCapabilities.map((cap: any) => {
      const generated = measuresData.capabilities?.find((g: any) => g.id === cap.id)
      if (generated) {
        return {
          ...cap,
          keyMeasures: generated.keyMeasures || cap.keyMeasures || [],
          keyTactics: generated.keyTactics || cap.keyTactics || [],
        }
      }
      return cap
    })

    // Update the iteration if we fetched from DB (legacy path)
    if (selectedCapabilityIds) {
      const latestIteration = await prisma.coreCapabilitiesIteration.findFirst({
        where: { projectId },
        orderBy: { version: 'desc' },
      })
      if (latestIteration) {
        const allCaps = latestIteration.capabilities as any[]
        const mergedCaps = allCaps.map((cap: any) => {
          const updated = updatedCapabilities.find((u: any) => u.id === cap.id)
          return updated || cap
        })
        await prisma.coreCapabilitiesIteration.update({
          where: { id: latestIteration.id },
          data: { capabilities: mergedCaps },
        })
      }
    }

    // Build measures array for copilot consumption
    const measures = measuresData.capabilities?.map((g: any) => ({
      capabilityId: g.id,
      keyMeasures: g.keyMeasures || [],
      keyTactics: g.keyTactics || [],
    })) || []

    return successResponse({
      message: 'Measures and tactics generated successfully',
      capabilities: updatedCapabilities,
      measures,
      explanation: measuresData.explanation || '',
    })
  } catch (error) {
    return handleApiError(error)
  }
}

function buildMeasuresTacticsPrompt(
  capabilities: any[],
  departments: any[],
  settings: any
): string {
  const generalInstructions = settings?.generalInstructions || ''

  let prompt = `You are a strategic planning expert helping define key measures and key tactics for organizational core capabilities.

## Context
You are generating KEY MEASURES and KEY TACTICS for the following selected core capabilities.

## What are Key Measures?
Key measures are quantitative and qualitative indicators that track the progress and success of building a capability.
They should be:
- Specific and measurable
- A mix of leading indicators (predict future success) and lagging indicators (measure achieved results)
- Aligned with the capability's purpose
- Realistic to track and measure

Examples:
- "Reduce time-to-market by 30% within 18 months"
- "Achieve 85% employee proficiency certification"
- "Customer satisfaction score above 4.5/5"
- "Process automation coverage reaches 70%"

## What are Key Tactics?
Key tactics are specific, actionable initiatives or actions that will be taken to build the capability.
They should be:
- Concrete and actionable
- Time-bound where possible
- Assigned to or involve specific functions
- Sequenced logically (foundational tactics first)

Examples:
- "Implement enterprise-wide training program on digital tools"
- "Establish cross-functional innovation committees"
- "Deploy customer feedback loop across all touchpoints"
- "Partner with technology vendors for rapid prototyping"

## Selected Capabilities to Define Measures & Tactics For:

${capabilities.map((cap, index) => `
### Capability ${index + 1}: ${cap.name}
- **Type:** ${cap.type || 'N/A'}
- **Category:** ${cap.category || 'N/A'}
- **Description:** ${cap.description || cap.rationale || 'N/A'}
- **Responsible Function:** ${cap.responsibleFunction || cap.owner || 'N/A'}
${cap.rationale && typeof cap.rationale === 'object' ? `- **Rationale:**
  - Enables: ${cap.rationale?.strategiesEnabled?.join(', ') || 'N/A'}
  - Addresses: ${cap.rationale?.weaknessesAddressed?.join(', ') || 'N/A'}` : typeof cap.rationale === 'string' ? `- **Rationale:** ${cap.rationale}` : ''}
`).join('\n')}

## Available Departments/Functions:
${departments.length > 0 ? departments.map((d: any) => `- ${d.name}`).join('\n') : 'Not specified'}

${generalInstructions ? `## Additional Instructions:\n${generalInstructions}\n` : ''}

## Output Requirements

Generate 3-5 key measures and 3-5 key tactics for EACH selected capability.

IMPORTANT: Return ONLY valid JSON in this exact format:
{
  "capabilities": [
    {
      "id": "capability_id_here",
      "keyMeasures": [
        "Measure 1 - specific, measurable target",
        "Measure 2 - specific, measurable target",
        "Measure 3 - specific, measurable target"
      ],
      "keyTactics": [
        "Tactic 1 - specific action with owner/timeframe",
        "Tactic 2 - specific action with owner/timeframe",
        "Tactic 3 - specific action with owner/timeframe"
      ]
    }
  ],
  "explanation": "A conversational 3-5 sentence paragraph explaining the measures and tactics in plain language. Explain what these measures track, how the tactics build the capabilities, and how they connect to the broader strategic plan. Write as a strategy advisor briefing a CEO."
}

Ensure each capability's ID matches exactly: ${capabilities.map(c => c.id).join(', ')}

Return ONLY the JSON, no additional text.`

  return prompt
}
