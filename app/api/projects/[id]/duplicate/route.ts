import { NextRequest } from 'next/server'
import prisma from '@/lib/db/client'
import { successResponse, errorResponse, handleApiError } from '@/lib/utils/api'
import { auth } from '@/lib/auth/auth'
import { getEffectivePlatformRole } from '@/lib/auth/permissions'
import { logActivity } from '@/lib/activity/logActivity'

type RouteContext = {
  params: Promise<{ id: string }>
}

/**
 * POST /api/projects/[id]/duplicate
 * Duplicate a project with all its data
 */
export async function POST(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return errorResponse('Unauthorized', 401)
    }

    const { id } = await context.params
    const userId = session.user.id
    const platformRole = getEffectivePlatformRole(session.user)

    // Parse optional custom name from request body
    let customName: string | undefined
    try {
      const body = await request.json()
      customName = body.name?.trim()
    } catch {
      // No body or invalid JSON - will use default name
    }

    // Fetch the original project with all related data
    const originalProject = await prisma.project.findUnique({
      where: { id },
      include: {
        foundationIterations: true,
        foundationActive: true,
        foundationDraftVersions: true,
        foundationComponentVersions: true,
        guidedSessions: true,
        uploadedFiles: true,
        generalSwotIterations: true,
        departmentSwotIterations: true,
        corporateStrategyIterations: true,
        competitiveStrategyIterations: true,
        directionalStrategyIterations: true,
        coreCapabilitiesIterations: true,
        tacticalPlansIterations: true,
        corporateObjectivesIterations: true,
        functionalObjectivesIterations: true,
        projectSettings: true,
        workspace: {
          include: {
            members: {
              where: { userId }
            }
          }
        },
        members: {
          where: { userId }
        }
      },
    })

    if (!originalProject) {
      return errorResponse('Project not found', 404)
    }

    // Check access permissions
    const isSuperUser = platformRole === 'SUPER_USER'
    const isOwner = originalProject.ownerId === userId
    const isProjectMember = originalProject.members.length > 0
    const workspaceMembership = originalProject.workspace?.members[0]
    const isWorkspaceAdmin = workspaceMembership?.role === 'WORKSPACE_ADMIN'
    const isWorkspaceMember = !!workspaceMembership

    // For duplicate: user needs edit access (not just view)
    const canDuplicate = isSuperUser || isOwner || isProjectMember || isWorkspaceAdmin

    if (!canDuplicate) {
      return errorResponse('You do not have permission to duplicate this project', 403)
    }

    // Create the duplicated project (keep in same workspace as original)
    const duplicatedProject = await prisma.project.create({
      data: {
        name: customName || `${originalProject.name} (Copy)`,
        description: originalProject.description,
        ownerId: session.user.id,
        workspaceId: originalProject.workspaceId,
        status: 'ACTIVE',
      },
    })

    const newProjectId = duplicatedProject.id

    // Duplicate foundation iterations
    if (originalProject.foundationIterations.length > 0) {
      await prisma.foundationIteration.createMany({
        data: originalProject.foundationIterations.map(fi => ({
          projectId: newProjectId,
          version: fi.version,
          whoWeAre: fi.whoWeAre,
          purpose: fi.purpose,
          winningAspiration: fi.winningAspiration,
          northStar: fi.northStar,
          coreValues: fi.coreValues,
        })),
      })
    }

    // Duplicate foundation active settings
    if (originalProject.foundationActive) {
      await prisma.foundationActive.create({
        data: {
          projectId: newProjectId,
          whoWeAreVersion: originalProject.foundationActive.whoWeAreVersion,
          purposeVersion: originalProject.foundationActive.purposeVersion,
          winningAspirationVersion: originalProject.foundationActive.winningAspirationVersion,
          northStarVersion: originalProject.foundationActive.northStarVersion,
          coreValuesVersion: originalProject.foundationActive.coreValuesVersion,
          currentDraftVersion: originalProject.foundationActive.currentDraftVersion,
        },
      })
    }

    // Duplicate foundation draft versions (version history)
    if (originalProject.foundationDraftVersions.length > 0) {
      await prisma.foundationDraftVersion.createMany({
        data: originalProject.foundationDraftVersions.map(dv => ({
          projectId: newProjectId,
          version: dv.version,
          whoWeAre: dv.whoWeAre,
          purpose: dv.purpose,
          winningAspiration: dv.winningAspiration,
          northStar: dv.northStar,
          coreValues: dv.coreValues,
        })),
      })
    }

    // Duplicate foundation component versions (per-component history)
    if (originalProject.foundationComponentVersions.length > 0) {
      await prisma.foundationComponentVersion.createMany({
        data: originalProject.foundationComponentVersions.map(cv => ({
          projectId: newProjectId,
          component: cv.component,
          version: cv.version,
          content: cv.content,
          source: cv.source,
        })),
      })
    }

    // Duplicate guided sessions (copilot session states)
    if (originalProject.guidedSessions.length > 0) {
      await prisma.guidedSession.createMany({
        data: originalProject.guidedSessions.map(gs => ({
          projectId: newProjectId,
          phase: gs.phase,
          component: gs.component,
          questions: gs.questions as any,
          status: gs.status,
          currentQuestion: gs.currentQuestion,
          completedAt: gs.completedAt,
        })),
      })
    }

    // Duplicate General SWOT iterations
    if (originalProject.generalSwotIterations.length > 0) {
      await prisma.generalSwotIteration.createMany({
        data: originalProject.generalSwotIterations.map(si => ({
          projectId: newProjectId,
          version: si.version,
          strengths: si.strengths as any,
          weaknesses: si.weaknesses as any,
          opportunities: si.opportunities as any,
          threats: si.threats as any,
        })),
      })
    }

    // Duplicate department SWOT iterations
    if (originalProject.departmentSwotIterations.length > 0) {
      await prisma.departmentSwotIteration.createMany({
        data: originalProject.departmentSwotIterations.map(dsi => ({
          projectId: newProjectId,
          version: dsi.version,
          departmentSwot: dsi.departmentSwot as any,
        })),
      })
    }

    // Duplicate corporate strategy iterations
    for (const csi of originalProject.corporateStrategyIterations) {
      const { id, projectId: _, createdAt, ...data } = csi
      await prisma.corporateStrategyIteration.create({
        data: { ...data, projectId: newProjectId } as any,
      })
    }

    // Duplicate competitive strategy iterations
    for (const csi of originalProject.competitiveStrategyIterations) {
      const { id, projectId: _, createdAt, ...data } = csi
      await prisma.competitiveStrategyIteration.create({
        data: { ...data, projectId: newProjectId } as any,
      })
    }

    // Duplicate directional strategy iterations
    for (const dsi of originalProject.directionalStrategyIterations) {
      const { id, projectId: _, createdAt, ...data } = dsi
      await prisma.directionalStrategyIteration.create({
        data: { ...data, projectId: newProjectId } as any,
      })
    }

    // Duplicate core capabilities iterations
    for (const cci of originalProject.coreCapabilitiesIterations) {
      const { id, projectId: _, createdAt, ...data } = cci
      await prisma.coreCapabilitiesIteration.create({
        data: { ...data, projectId: newProjectId } as any,
      })
    }

    // Duplicate tactical plans iterations
    for (const tpi of originalProject.tacticalPlansIterations) {
      const { id, projectId: _, createdAt, ...data } = tpi
      await prisma.tacticalPlansIteration.create({
        data: { ...data, projectId: newProjectId } as any,
      })
    }

    // Duplicate corporate objectives iterations
    for (const coi of originalProject.corporateObjectivesIterations) {
      const { id, projectId: _, createdAt, ...data } = coi
      await prisma.corporateObjectivesIteration.create({
        data: { ...data, projectId: newProjectId } as any,
      })
    }

    // Duplicate functional objectives iterations
    for (const foi of originalProject.functionalObjectivesIterations) {
      const { id, projectId: _, createdAt, ...data } = foi
      await prisma.functionalObjectivesIteration.create({
        data: { ...data, projectId: newProjectId } as any,
      })
    }

    // Duplicate project settings
    if (originalProject.projectSettings) {
      await prisma.projectSettings.create({
        data: {
          projectId: newProjectId,
          departments: originalProject.projectSettings.departments as any,
          companyDescription: originalProject.projectSettings.companyDescription,
          industryContext: originalProject.projectSettings.industryContext,
          language: originalProject.projectSettings.language,
          tone: originalProject.projectSettings.tone,
        },
      })
    }

    // Note: We don't duplicate uploaded files as they may be large
    // and the user may want fresh analysis

    // Log activity
    await logActivity({
      projectId: newProjectId,
      userId: session.user.id,
      action: 'created',
      targetType: 'project',
      targetName: duplicatedProject.name,
      details: { duplicatedFrom: originalProject.id, originalName: originalProject.name },
    })

    // Fetch the duplicated project with progress
    const finalProject = await prisma.project.findUnique({
      where: { id: newProjectId },
      include: {
        foundationActive: true,
        _count: {
          select: {
            foundationIterations: true,
            uploadedFiles: true,
            generalSwotIterations: true,
          },
        },
      },
    })

    return successResponse(finalProject)
  } catch (error) {
    return handleApiError(error)
  }
}
