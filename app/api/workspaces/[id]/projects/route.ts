import { NextRequest, NextResponse } from 'next/server'
import prisma, { withRetry } from '@/lib/db/client'
import { auth } from '@/lib/auth/auth'
import { getEffectivePlatformRole } from '@/lib/auth/permissions'

interface RouteParams {
  params: Promise<{ id: string }>
}

/**
 * GET /api/workspaces/[id]/projects
 * List all projects in a workspace the user can access
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
  // Step 1: Authenticate (separate try-catch to distinguish auth vs DB errors)
  let session
  try {
    session = await auth()
  } catch (authError) {
    console.error('[Workspace Projects GET] Auth error:', authError instanceof Error ? authError.message : authError)
    return NextResponse.json(
      { error: 'Authentication failed. Please try logging in again.', code: 'AUTH_ERROR' },
      { status: 401 }
    )
  }

  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const { id: workspaceId } = await params
    const userId = session.user.id
    const platformRole = getEffectivePlatformRole(session.user)
    const { searchParams } = new URL(request.url)
    const showArchived = searchParams.get('showArchived') === 'true'
    const showMyProjects = searchParams.get('showMyProjects') !== 'false' // Default to true
    const showOthers = searchParams.get('showOthers') === 'true'

    // Check workspace exists
    const workspace = await withRetry(() => prisma.workspace.findUnique({
      where: { id: workspaceId },
      include: {
        members: {
          where: { userId }
        }
      }
    }))

    if (!workspace) {
      return NextResponse.json({ error: 'Workspace not found' }, { status: 404 })
    }

    if (workspace.archivedAt) {
      return NextResponse.json({ error: 'Workspace has been archived' }, { status: 404 })
    }

    // Check access
    const userMembership = workspace.members[0]
    if (platformRole !== 'SUPER_USER' && !userMembership) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 })
    }

    const workspaceRole = userMembership?.role || null
    const isSuperUser = platformRole === 'SUPER_USER'
    const isWorkspaceAdmin = workspaceRole === 'WORKSPACE_ADMIN'

    // Build query based on user's role and filters
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const baseWhere: any = {
      workspaceId
    }

    // Filter by archive status
    if (!showArchived) {
      baseWhere.archivedAt = null
    } else {
      baseWhere.archivedAt = { not: null }
    }

    // Filter based on role and filter toggle
    // Super users and workspace admins can see ALL projects when showMyProjects=false
    // They see only their projects when showMyProjects=true
    if (showMyProjects) {
      // Everyone sees only their own projects when "My Projects" is selected
      baseWhere.OR = [
        { ownerId: userId },
        { members: { some: { userId } } }
      ]
    } else if (showOthers) {
      // Show only projects where the user is NOT an owner or member
      // AND (the project is visible to leads OR the user is admin/super user)
      baseWhere.AND = [
        { ownerId: { not: userId } },
        {
          NOT: {
            members: { some: { userId } }
          }
        }
      ]
      // Non-admins can only see visible projects in "Others"
      if (!isSuperUser && !isWorkspaceAdmin) {
        if (workspaceRole === 'PROJECT_LEAD') {
          baseWhere.isVisibleToLeads = true
        } else {
          // PROJECT_SUPPORT can't see others' projects
          baseWhere.id = 'none' // This will return no results
        }
      }
    } else if (!isSuperUser && !isWorkspaceAdmin) {
      // Non-admins with "All Projects" selected
      if (workspaceRole === 'PROJECT_LEAD') {
        // Project leads can see their projects + visible projects
        baseWhere.OR = [
          { ownerId: userId },
          { members: { some: { userId } } },
          { isVisibleToLeads: true }
        ]
      } else {
        // PROJECT_SUPPORT - only see projects they're members of
        baseWhere.OR = [
          { ownerId: userId },
          { members: { some: { userId } } }
        ]
      }
    }
    // Super users and workspace admins with showMyProjects=false see all projects (no filter)

    // Fetch projects with related data
    const projects = await withRetry(() => prisma.project.findMany({
      where: baseWhere,
      include: {
        owner: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true
          }
        },
        members: {
          where: { userId },
          select: { role: true }
        },
        _count: {
          select: {
            foundationIterations: true,
            generalSwotIterations: true,
            corporateStrategyIterations: true,
            directionalStrategyIterations: true
          }
        },
        foundationActive: {
          select: {
            whoWeAreVersion: true,
            purposeVersion: true,
            winningAspirationVersion: true,
            northStarVersion: true,
            coreValuesVersion: true
          }
        },
        // Also get foundation draft (version 0) to check for saved content
        foundationIterations: {
          where: { version: 0 },
          select: {
            whoWeAre: true,
            purpose: true,
            winningAspiration: true,
            northStar: true,
            coreValues: true
          },
          take: 1
        }
      },
      orderBy: { updatedAt: 'desc' }
    }))

    // Calculate progress and user role for each project
    const projectsWithProgress = projects.map(project => {
      // Determine user's role in this project
      let userProjectRole: string | null = null
      let isViewOnly = false

      if (project.ownerId === userId) {
        userProjectRole = 'Owner'
      } else if (project.members.length > 0) {
        userProjectRole = project.members[0].role === 'SUPPORT' ? 'Support' : 'Owner'
      } else if (isWorkspaceAdmin || isSuperUser) {
        userProjectRole = 'Admin'
      } else if (project.isVisibleToLeads) {
        userProjectRole = 'View Only'
        isViewOnly = true
      }

      // Calculate progress percentages
      const foundationDraft = project.foundationIterations[0] || null
      const foundationProgress = calculateFoundationProgress(project.foundationActive, foundationDraft)
      const analysisProgress = project._count.generalSwotIterations > 0 ? 100 : 0
      const strategyProgress = calculateStrategyProgress(project._count)
      const plansProgress = 0 // TODO: Add plans progress calculation

      const overallProgress = Math.round(
        (foundationProgress + analysisProgress + strategyProgress + plansProgress) / 4
      )

      return {
        id: project.id,
        name: project.name,
        description: project.description,
        createdAt: project.createdAt,
        updatedAt: project.updatedAt,
        archivedAt: project.archivedAt,
        isVisibleToLeads: project.isVisibleToLeads,
        owner: project.owner,
        userRole: userProjectRole,
        isViewOnly,
        progress: {
          overall: overallProgress,
          foundation: foundationProgress,
          analysis: analysisProgress,
          strategy: strategyProgress,
          plans: plansProgress
        }
      }
    })

    return NextResponse.json({
      projects: projectsWithProgress,
      workspaceRole,
      totalCount: projectsWithProgress.length
    })
  } catch (error) {
    const errorName = error instanceof Error ? error.name : 'Unknown'
    const errorMessage = error instanceof Error ? error.message : 'Unknown error'
    console.error('[Workspace Projects GET] Error:', errorName, errorMessage,
      error instanceof Error ? error.stack : '')

    const isConnectionError = errorMessage.includes('connect') ||
      errorMessage.includes('ECONNREFUSED') ||
      errorMessage.includes('timeout') ||
      errorMessage.includes('pool') ||
      errorName === 'PrismaClientInitializationError'
    const isValidationError = errorName === 'PrismaClientValidationError'

    return NextResponse.json(
      {
        error: isConnectionError
          ? 'Database connection error. Please try again in a moment.'
          : isValidationError
          ? 'Database schema error. Please contact support.'
          : 'Failed to fetch projects',
        code: isConnectionError ? 'DB_CONNECTION' : isValidationError ? 'DB_VALIDATION' : 'FETCH_ERROR'
      },
      { status: 500 }
    )
  }
}

function calculateFoundationProgress(
  active: {
    whoWeAreVersion: number
    purposeVersion: number
    winningAspirationVersion: number
    northStarVersion: number
    coreValuesVersion: number
  } | null,
  draft: {
    whoWeAre: string | null
    purpose: string | null
    winningAspiration: string | null
    northStar: string | null
    coreValues: string | null
  } | null
): number {
  if (!active && !draft) return 0

  // Count as complete if EITHER:
  // - Has been AI-refined (version > 0) OR
  // - Has draft content saved (version 0 with non-empty content)
  let completed = 0

  // Check Who We Are
  if ((active?.whoWeAreVersion ?? 0) > 0 || (draft?.whoWeAre && draft.whoWeAre.trim())) {
    completed++
  }
  // Check Purpose
  if ((active?.purposeVersion ?? 0) > 0 || (draft?.purpose && draft.purpose.trim())) {
    completed++
  }
  // Check Winning Aspiration
  if ((active?.winningAspirationVersion ?? 0) > 0 || (draft?.winningAspiration && draft.winningAspiration.trim())) {
    completed++
  }
  // Check North Star
  if ((active?.northStarVersion ?? 0) > 0 || (draft?.northStar && draft.northStar.trim())) {
    completed++
  }
  // Check Core Values
  if ((active?.coreValuesVersion ?? 0) > 0 || (draft?.coreValues && draft.coreValues.trim())) {
    completed++
  }

  return Math.round((completed / 5) * 100)
}

function calculateStrategyProgress(counts: {
  corporateStrategyIterations: number
  directionalStrategyIterations: number
}): number {
  const components = [
    counts.corporateStrategyIterations > 0 ? 1 : 0,
    counts.directionalStrategyIterations > 0 ? 1 : 0
  ]
  const completed = components.filter(v => v > 0).length
  return Math.round((completed / 4) * 100) // 4 strategy components
}
