import { NextRequest } from 'next/server'
import prisma from '@/lib/db/client'
import { successResponse, errorResponse, handleApiError } from '@/lib/utils/api'

type RouteContext = {
  params: Promise<{ projectId: string }>
}

/**
 * GET /api/foundation/[projectId]
 * Get all foundation iterations and active selection for a project
 */
export async function GET(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const { projectId } = await context.params

    // Get all iterations
    const iterations = await prisma.foundationIteration.findMany({
      where: { projectId },
      orderBy: { version: 'asc' },
    })

    // Get active selection
    let active = await prisma.foundationActive.findUnique({
      where: { projectId },
    })

    // If no active record exists, create default
    if (!active) {
      active = await prisma.foundationActive.create({
        data: {
          projectId,
          whoWeAreVersion: 0,
          purposeVersion: 0,
          winningAspirationVersion: 0,
          northStarVersion: 0,
          coreValuesVersion: 0,
        },
      })
    }

    // Build lookup map for O(1) access instead of O(n) array searches
    const iterationMap = new Map(iterations.map(i => [i.version, i]))

    // Build current active content using map lookups
    const currentContent = {
      whoWeAre: iterationMap.get(active!.whoWeAreVersion)?.whoWeAre || '',
      purpose: iterationMap.get(active!.purposeVersion)?.purpose || '',
      winningAspiration: iterationMap.get(active!.winningAspirationVersion)?.winningAspiration || '',
      northStar: iterationMap.get(active!.northStarVersion)?.northStar || '',
      coreValues: iterationMap.get(active!.coreValuesVersion)?.coreValues || '',
    }

    return successResponse({
      iterations,
      active,
      currentContent,
    })
  } catch (error) {
    return handleApiError(error)
  }
}
