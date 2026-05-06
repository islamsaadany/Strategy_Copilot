import { NextRequest } from 'next/server'
import prisma from '@/lib/db/client'
import { successResponse, handleApiError } from '@/lib/utils/api'

type RouteContext = {
  params: Promise<{ projectId: string }>
}

// Global settings ID (singleton)
const GLOBAL_SETTINGS_ID = 'global'

/**
 * GET /api/settings/[projectId]
 * Get global settings (projectId is kept for API compatibility but settings are global)
 */
export async function GET(
  request: NextRequest,
  context: RouteContext
) {
  try {
    // projectId is accepted for API compatibility but we use global settings
    await context.params

    let settings = await prisma.settings.findUnique({
      where: { id: GLOBAL_SETTINGS_ID },
    })

    // If no settings exist, create default
    if (!settings) {
      settings = await prisma.settings.create({
        data: {
          id: GLOBAL_SETTINGS_ID,
          generalInstructions: getDefaultGeneralInstructions(),
          phaseSettings: getDefaultPhaseSettings(),
        },
      })
    }

    return successResponse(settings)
  } catch (error) {
    return handleApiError(error)
  }
}

function getDefaultGeneralInstructions(): string {
  return `You are an AI assistant helping consultants at Forefront Consulting with strategic planning. Your role is to refine and structure strategic planning content according to best practices in strategic management.

Key Guidelines:
- Maintain a professional, analytical tone focused on actionable insights
- Ensure all outputs are clear, concise, and free of jargon unless industry-specific
- Structure responses to be easily integrated into strategic presentations
- Prioritize practical applicability over theoretical concepts
- Consider the 2-3 year strategic horizon unless otherwise specified
- Balance aspirational vision with realistic achievability`
}

function getDefaultPhaseSettings(): object {
  return {
    foundation: {
      phase: "This phase establishes the fundamental strategic elements that define the organization's identity, purpose, and aspirations.",
      whoWeAre: "Combine company type, what they provide, to whom, where, how, and their USP. Keep it raw and simple.",
      vision: "Define a clear, inspiring vision of success 2-3 years out.",
      mission: "Articulate the core purpose and reason for existence beyond profit.",
      values: "List 3-5 core values that guide behavior and culture.",
      strategicPriorities: "Identify 3-5 key strategic priorities for the planning period.",
    },
    situational_analysis: {
      phase: "Analyze the current state through SWOT analysis.",
    },
    strategy_selection: {
      phase: "Select and define strategic approaches across corporate, competitive, directional, and capability dimensions.",
    },
    objectives_plans: {
      phase: "Translate strategy into measurable objectives and tactical plans.",
    },
  }
}
