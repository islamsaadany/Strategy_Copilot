import { NextRequest } from 'next/server'
import prisma from '@/lib/db/client'
import { auth } from '@/lib/auth/auth'
import { successResponse, errorResponse, handleApiError } from '@/lib/utils/api'

/**
 * GET /api/strategies/[projectId]
 * Get all strategy iterations for a project
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ projectId: string }> }
) {
  try {
    const { projectId } = await params

    if (!projectId) {
      return errorResponse('Project ID is required')
    }

    // Get all Corporate Strategy iterations
    const corporateStrategies = await prisma.corporateStrategyIteration.findMany({
      where: { projectId },
      orderBy: { version: 'desc' },
    })

    // Get all Competitive Strategy iterations
    const competitiveStrategies = await prisma.competitiveStrategyIteration.findMany({
      where: { projectId },
      orderBy: { version: 'desc' },
    })

    // Get all Directional Strategy iterations
    const directionalStrategies = await prisma.directionalStrategyIteration.findMany({
      where: { projectId },
      orderBy: { version: 'desc' },
    })

    // Get all Core Capabilities iterations
    const capabilitiesStrategies = await prisma.coreCapabilitiesIteration.findMany({
      where: { projectId },
      orderBy: { version: 'desc' },
    })

    // Get all Strategic Pillars iterations
    const pillarsStrategies = await prisma.strategicPillarsIteration.findMany({
      where: { projectId },
      orderBy: { version: 'desc' },
    })

    return successResponse({
      corporate: corporateStrategies,
      competitive: competitiveStrategies,
      directional: directionalStrategies,
      capabilities: capabilitiesStrategies,
      pillars: pillarsStrategies,
    })
  } catch (error) {
    return handleApiError(error)
  }
}

/**
 * DELETE /api/strategies/[projectId]
 * Delete all strategy iterations for a project (Start Fresh)
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ projectId: string }> }
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return errorResponse('Authentication required', 401)
    }

    const { projectId } = await params

    if (!projectId) {
      return errorResponse('Project ID is required')
    }

    // Delete all strategy iterations for this project
    const [corporate, competitive, directional, capabilities, pillars] = await Promise.all([
      prisma.corporateStrategyIteration.deleteMany({ where: { projectId } }),
      prisma.competitiveStrategyIteration.deleteMany({ where: { projectId } }),
      prisma.directionalStrategyIteration.deleteMany({ where: { projectId } }),
      prisma.coreCapabilitiesIteration.deleteMany({ where: { projectId } }),
      prisma.strategicPillarsIteration.deleteMany({ where: { projectId } }),
    ])

    return successResponse({
      deleted: {
        corporate: corporate.count,
        competitive: competitive.count,
        directional: directional.count,
        capabilities: capabilities.count,
        pillars: pillars.count,
      },
    })
  } catch (error) {
    return handleApiError(error)
  }
}
