import { NextRequest } from 'next/server'
import prisma from '@/lib/db/client'
import { successResponse, errorResponse, handleApiError } from '@/lib/utils/api'
import { auth } from '@/lib/auth/auth'
import { logActivity } from '@/lib/activity/logActivity'

type RouteContext = {
  params: Promise<{ projectId: string }>
}

/**
 * GET /api/project-settings/[projectId]
 * Get project-specific settings
 */
export async function GET(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const { projectId } = await context.params

    if (!projectId) {
      return errorResponse('Project ID is required')
    }

    // Verify project exists
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      select: { id: true, name: true },
    })

    if (!project) {
      return errorResponse('Project not found', 404)
    }

    // Get project settings (or return defaults if none exist)
    let projectSettings = await prisma.projectSettings.findUnique({
      where: { projectId },
    })

    // If no settings exist, return defaults
    if (!projectSettings) {
      return successResponse({
        projectId,
        projectName: project.name,
        settings: getDefaultProjectSettings(),
        isDefault: true,
      })
    }

    return successResponse({
      projectId,
      projectName: project.name,
      settings: {
        // Company Info fields
        companyName: projectSettings.companyName,
        industry: projectSettings.industry,
        companySize: projectSettings.companySize,
        whoWeAreAnswers: projectSettings.whoWeAreAnswers,
        // Project Context
        companyDescription: projectSettings.companyDescription,
        industryContext: projectSettings.industryContext,
        language: projectSettings.language,
        tone: projectSettings.tone,
        customTerminology: projectSettings.customTerminology,
        minDirections: projectSettings.minDirections,
        maxDirections: projectSettings.maxDirections,
        includeInternalDirections: projectSettings.includeInternalDirections,
        topicsToEmphasize: projectSettings.topicsToEmphasize,
        topicsToExclude: projectSettings.topicsToExclude,
        departments: projectSettings.departments,
        committeeMembers: projectSettings.committeeMembers,
        strategyMode: projectSettings.strategyMode,
        strategySubMode: projectSettings.strategySubMode,
        expertSubMode: projectSettings.expertSubMode,
        preferredMode: projectSettings.preferredMode,
      },
      isDefault: false,
    })
  } catch (error) {
    return handleApiError(error)
  }
}

/**
 * POST /api/project-settings/[projectId]
 * Save project-specific settings
 */
export async function POST(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const { projectId } = await context.params

    if (!projectId) {
      return errorResponse('Project ID is required')
    }

    // Verify project exists
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      select: { id: true },
    })

    if (!project) {
      return errorResponse('Project not found', 404)
    }

    const body = await request.json()
    const {
      // Company Info fields
      companyName,
      industry,
      companySize,
      whoWeAreAnswers,
      // Project Context
      companyDescription,
      industryContext,
      language,
      tone,
      customTerminology,
      minDirections,
      maxDirections,
      includeInternalDirections,
      topicsToEmphasize,
      topicsToExclude,
      departments,
      committeeMembers,
      strategyMode,
      strategySubMode,
      expertSubMode,
      preferredMode,
    } = body

    // Build update/create data — only include fields that were provided
    const data: Record<string, any> = {}
    if (companyName !== undefined) data.companyName = companyName
    if (industry !== undefined) data.industry = industry
    if (companySize !== undefined) data.companySize = companySize
    if (whoWeAreAnswers !== undefined) data.whoWeAreAnswers = whoWeAreAnswers
    if (companyDescription !== undefined) data.companyDescription = companyDescription
    if (industryContext !== undefined) data.industryContext = industryContext
    if (language !== undefined) data.language = language
    if (tone !== undefined) data.tone = tone
    if (customTerminology !== undefined) data.customTerminology = customTerminology
    if (minDirections !== undefined) data.minDirections = minDirections
    if (maxDirections !== undefined) data.maxDirections = maxDirections
    if (includeInternalDirections !== undefined) data.includeInternalDirections = includeInternalDirections
    if (topicsToEmphasize !== undefined) data.topicsToEmphasize = topicsToEmphasize
    if (topicsToExclude !== undefined) data.topicsToExclude = topicsToExclude
    if (departments !== undefined) data.departments = departments
    if (committeeMembers !== undefined) data.committeeMembers = committeeMembers
    if (strategyMode !== undefined) data.strategyMode = strategyMode
    if (strategySubMode !== undefined) data.strategySubMode = strategySubMode
    if (expertSubMode !== undefined) data.expertSubMode = expertSubMode
    if (preferredMode !== undefined) data.preferredMode = preferredMode

    // Upsert project settings
    const projectSettings = await prisma.projectSettings.upsert({
      where: { projectId },
      update: {
        ...data,
        updatedAt: new Date(),
      },
      create: {
        projectId,
        ...data,
      },
    })

    // Log activity
    const session = await auth()
    if (session?.user?.id) {
      await logActivity({
        projectId,
        userId: session.user.id,
        action: 'updated',
        targetType: 'settings',
        targetName: 'Project Settings',
      })
    }

    return successResponse({
      settings: projectSettings,
      message: 'Project settings saved successfully',
    })
  } catch (error) {
    return handleApiError(error)
  }
}

/**
 * Default project settings
 */
function getDefaultProjectSettings() {
  return {
    // Company Info fields
    companyName: '',
    industry: '',
    companySize: '',
    whoWeAreAnswers: null,
    // Project Context
    companyDescription: '',
    industryContext: '',
    language: 'English',
    tone: 'Professional',
    customTerminology: [],
    minDirections: 8,
    maxDirections: 12,
    includeInternalDirections: true,
    topicsToEmphasize: [],
    topicsToExclude: [],
    departments: [],
    committeeMembers: [],
    strategyMode: null,
    strategySubMode: null,
    expertSubMode: null,
    preferredMode: null,
  }
}
