import { NextRequest } from 'next/server'
import prisma, { withRetry } from '@/lib/db/client'
import { successResponse, errorResponse, handleApiError } from '@/lib/utils/api'
import { auth } from '@/lib/auth/auth'
import { getEffectivePlatformRole } from '@/lib/auth/permissions'

/**
 * GET /api/projects
 * List projects owned by or shared with the current user
 * Supports pagination with ?page=1&limit=20
 */
export async function GET(request: NextRequest) {
  try {
    const session = await auth()

    if (!session?.user?.id) {
      return errorResponse('Unauthorized', 401)
    }

    const userId = session.user.id

    // Parse pagination parameters
    const { searchParams } = new URL(request.url)
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10))
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '20', 10)))
    const skip = (page - 1) * limit

    // Get total count for pagination
    const [totalCount, projects] = await withRetry(() => Promise.all([
      prisma.project.count({
        where: {
          OR: [
            { ownerId: userId },
            { members: { some: { userId } } },
          ],
        },
      }),
      prisma.project.findMany({
      where: {
        OR: [
          { ownerId: userId },
          { members: { some: { userId } } },
        ],
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
      select: {
        id: true,
        name: true,
        description: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        ownerId: true,
        owner: {
          select: {
            name: true,
          },
        },
        // Include counts for progress calculation
        _count: {
          select: {
            foundationIterations: true,
            uploadedFiles: true,
            generalSwotIterations: true,
            corporateStrategyIterations: true,
            competitiveStrategyIterations: true,
            directionalStrategyIterations: true,
            coreCapabilitiesIterations: true,
            tacticalPlansIterations: true,
            corporateObjectivesIterations: true,
          },
        },
        // Get foundation active to check which components have content
        foundationActive: {
          select: {
            whoWeAreVersion: true,
            purposeVersion: true,
            winningAspirationVersion: true,
            northStarVersion: true,
            coreValuesVersion: true,
          },
        },
        // Get foundation draft (version 0) to check if there's saved content
        foundationIterations: {
          where: { version: 0 },
          select: {
            whoWeAre: true,
            purpose: true,
            winningAspiration: true,
            northStar: true,
            coreValues: true,
          },
          take: 1,
        },
      },
    })
    ]))

    // Calculate progress for each project
    const projectsWithProgress = projects.map(project => {
      const counts = project._count
      const foundationActive = project.foundationActive
      const foundationDraft = project.foundationIterations[0]

      // Phase 1: Foundation (5 components)
      // Count as complete if EITHER:
      // - Has been AI-refined (version > 0) OR
      // - Has draft content saved (version 0 with non-empty content)
      let foundationComplete = 0
      if (foundationActive) {
        // Check Who We Are
        if (foundationActive.whoWeAreVersion > 0 || (foundationDraft?.whoWeAre && foundationDraft.whoWeAre.trim())) {
          foundationComplete++
        }
        // Check Purpose
        if (foundationActive.purposeVersion > 0 || (foundationDraft?.purpose && foundationDraft.purpose.trim())) {
          foundationComplete++
        }
        // Check Winning Aspiration
        if (foundationActive.winningAspirationVersion > 0 || (foundationDraft?.winningAspiration && foundationDraft.winningAspiration.trim())) {
          foundationComplete++
        }
        // Check North Star
        if (foundationActive.northStarVersion > 0 || (foundationDraft?.northStar && foundationDraft.northStar.trim())) {
          foundationComplete++
        }
        // Check Core Values
        if (foundationActive.coreValuesVersion > 0 || (foundationDraft?.coreValues && foundationDraft.coreValues.trim())) {
          foundationComplete++
        }
      }

      // Phase 2: Analysis - has SWOT generated
      const analysisComplete = counts.generalSwotIterations > 0 ? 1 : 0

      // Phase 3: Strategy (4 components)
      let strategyComplete = 0
      if (counts.corporateStrategyIterations > 0) strategyComplete++
      if (counts.competitiveStrategyIterations > 0) strategyComplete++
      if (counts.directionalStrategyIterations > 0) strategyComplete++
      if (counts.coreCapabilitiesIterations > 0) strategyComplete++

      // Phase 4: Plans (2 components)
      let plansComplete = 0
      if (counts.tacticalPlansIterations > 0) plansComplete++
      if (counts.corporateObjectivesIterations > 0) plansComplete++

      // Calculate overall progress (weighted)
      // Foundation: 5 items, Analysis: 1 item, Strategy: 4 items, Plans: 2 items = 12 total
      const totalItems = 12
      const completedItems = foundationComplete + analysisComplete + strategyComplete + plansComplete
      const overallProgress = Math.round((completedItems / totalItems) * 100)

      return {
        id: project.id,
        name: project.name,
        description: project.description,
        status: project.status,
        createdAt: project.createdAt,
        updatedAt: project.updatedAt,
        owner: project.owner,
        progress: {
          overall: overallProgress,
          phases: {
            foundation: { complete: foundationComplete, total: 5 },
            analysis: { complete: analysisComplete, total: 1 },
            strategy: { complete: strategyComplete, total: 4 },
            plans: { complete: plansComplete, total: 2 },
          },
        },
      }
    })

    // Return with pagination metadata
    return successResponse({
      projects: projectsWithProgress,
      pagination: {
        page,
        limit,
        total: totalCount,
        totalPages: Math.ceil(totalCount / limit),
        hasMore: page * limit < totalCount,
      },
    })
  } catch (error) {
    return handleApiError(error)
  }
}

interface WhoWeAreAnswers {
  companyType?: string
  whatWeProvide?: string
  targetSegment?: string
  geographicLocation?: string
  howWeGetClients?: string
  howWeOperate?: string
  competitiveProposition?: string
}

/**
 * Generate a "Who We Are" statement from the 7 questions answers
 */
function generateWhoWeAreStatement(answers: WhoWeAreAnswers): string {
  const parts: string[] = []

  // Start with company type
  if (answers.companyType?.trim()) {
    parts.push(`We are ${answers.companyType.trim()}`)
  }

  // Add what we provide
  if (answers.whatWeProvide?.trim()) {
    if (parts.length > 0) {
      parts.push(`specializing in ${answers.whatWeProvide.trim()}`)
    } else {
      parts.push(`We provide ${answers.whatWeProvide.trim()}`)
    }
  }

  // Add target segment
  if (answers.targetSegment?.trim()) {
    parts.push(`for ${answers.targetSegment.trim()}`)
  }

  // Add geographic location
  if (answers.geographicLocation?.trim()) {
    parts.push(`operating ${answers.geographicLocation.trim()}`)
  }

  // Combine first sentence
  let statement = parts.join(' ')
  if (statement && !statement.endsWith('.')) {
    statement += '.'
  }

  // Add how we get clients as second sentence
  if (answers.howWeGetClients?.trim()) {
    statement += ` We acquire customers through ${answers.howWeGetClients.trim()}.`
  }

  // Add how we operate as third sentence
  if (answers.howWeOperate?.trim()) {
    statement += ` Our operational approach involves ${answers.howWeOperate.trim()}.`
  }

  // Add competitive proposition as final sentence
  if (answers.competitiveProposition?.trim()) {
    statement += ` What sets us apart is ${answers.competitiveProposition.trim()}.`
  }

  return statement.trim()
}

/**
 * POST /api/projects
 * Create new project with optional "Who We Are" answers
 */
export async function POST(request: NextRequest) {
  try {
    const session = await auth()

    if (!session?.user?.id) {
      return errorResponse('Unauthorized', 401)
    }

    const body = await request.json()
    const { name, description, companyName, companySize, industry, whoWeAreAnswers, workspaceId } = body

    if (!name || typeof name !== 'string') {
      return errorResponse('Project name is required')
    }

    // Validate workspace if provided
    if (workspaceId) {
      const workspace = await prisma.workspace.findFirst({
        where: {
          id: workspaceId,
          archivedAt: null,
          members: {
            some: { userId: session.user.id }
          }
        },
        include: {
          members: {
            where: { userId: session.user.id },
            select: { role: true }
          }
        }
      })

      if (!workspace) {
        return errorResponse('Workspace not found or you do not have access', 404)
      }

      // Enforce per-user project limit (0 = unlimited)
      // Workspace admins and super users are exempt
      const memberRole = workspace.members[0]?.role
      const isExempt = getEffectivePlatformRole(session.user) === 'SUPER_USER' || memberRole === 'WORKSPACE_ADMIN'

      if (!isExempt && workspace.maxProjectsPerUser > 0) {
        const userProjectCount = await prisma.project.count({
          where: {
            workspaceId,
            ownerId: session.user.id,
            archivedAt: null
          }
        })

        if (userProjectCount >= workspace.maxProjectsPerUser) {
          return errorResponse(
            `You've reached the maximum of ${workspace.maxProjectsPerUser} project${workspace.maxProjectsPerUser === 1 ? '' : 's'} in this workspace. Contact your workspace admin to increase the limit or archive existing projects.`,
            403
          )
        }
      }
    }

    // Create project with creator as owner member
    const project = await prisma.project.create({
      data: {
        name: name.trim(),
        description: description?.trim() || null,
        status: 'active',
        ownerId: session.user.id,
        workspaceId: workspaceId || null,
        // Add creator as project member with OWNER role
        members: {
          create: {
            userId: session.user.id,
            role: 'OWNER',
            addedBy: session.user.id
          }
        }
      },
    })

    // Create default foundation active record
    await prisma.foundationActive.create({
      data: {
        projectId: project.id,
        whoWeAreVersion: 0,
        purposeVersion: 0,
        winningAspirationVersion: 0,
        northStarVersion: 0,
        coreValuesVersion: 0,
      },
    })

    // Create or update project settings with company info
    if (companyName || companySize || industry || whoWeAreAnswers) {
      await prisma.projectSettings.upsert({
        where: { projectId: project.id },
        create: {
          projectId: project.id,
          companyName: companyName?.trim() || undefined,
          industry: industry || undefined,
          companySize: companySize || undefined,
          whoWeAreAnswers: whoWeAreAnswers || undefined,
          // Also set description for AI context
          companyDescription: industry ? `Industry: ${industry}${companySize ? `, Size: ${companySize}` : ''}` : undefined,
        },
        update: {
          companyName: companyName?.trim() || undefined,
          industry: industry || undefined,
          companySize: companySize || undefined,
          whoWeAreAnswers: whoWeAreAnswers || undefined,
          companyDescription: industry ? `Industry: ${industry}${companySize ? `, Size: ${companySize}` : ''}` : undefined,
        },
      })
    }

    // If whoWeAreAnswers provided, generate Who We Are statement and save as Foundation v0
    let hasWhoWeAre = false
    if (whoWeAreAnswers && typeof whoWeAreAnswers === 'object') {
      const hasAnyAnswer = Object.values(whoWeAreAnswers as WhoWeAreAnswers).some(
        v => typeof v === 'string' && v.trim() !== ''
      )

      if (hasAnyAnswer) {
        const whoWeAreStatement = generateWhoWeAreStatement(whoWeAreAnswers as WhoWeAreAnswers)

        if (whoWeAreStatement) {
          // Save as Foundation v0 (draft)
          await prisma.foundationIteration.create({
            data: {
              projectId: project.id,
              version: 0,
              whoWeAre: whoWeAreStatement,
              purpose: '',
              winningAspiration: '',
              northStar: '',
              coreValues: '',
            },
          })
          hasWhoWeAre = true
        }
      }
    }

    return successResponse({ ...project, hasWhoWeAre }, 201)
  } catch (error) {
    return handleApiError(error)
  }
}
