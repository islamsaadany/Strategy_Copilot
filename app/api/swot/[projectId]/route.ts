import { NextRequest } from 'next/server'
import prisma from '@/lib/db/client'
import { successResponse, errorResponse, handleApiError } from '@/lib/utils/api'

type RouteContext = {
  params: Promise<{ projectId: string }>
}

/**
 * GET /api/swot/[projectId]
 * Get all SWOT iterations for a project (both general and department)
 */
export async function GET(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const { projectId } = await context.params

    // Fetch general SWOT iterations
    const generalIterations = await prisma.generalSwotIteration.findMany({
      where: { projectId },
      orderBy: { version: 'asc' },
    })

    // Fetch department SWOT iterations
    const departmentIterations = await prisma.departmentSwotIteration.findMany({
      where: { projectId },
      orderBy: { version: 'asc' },
    })

    // Also fetch legacy iterations for backward compatibility
    const legacyIterations = await prisma.swotIteration.findMany({
      where: { projectId },
      orderBy: { version: 'asc' },
    })

    return successResponse({
      generalIterations,
      departmentIterations,
      legacyIterations, // For backward compatibility
      counts: {
        general: generalIterations.length,
        department: departmentIterations.length,
        legacy: legacyIterations.length,
      },
    })
  } catch (error) {
    return handleApiError(error)
  }
}

/**
 * PUT /api/swot/[projectId]
 * Update a specific SWOT iteration (general or department)
 */
export async function PUT(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const { projectId } = await context.params
    const body = await request.json()
    const {
      iterationId,
      type, // 'general' | 'department' | 'legacy'
      strengths,
      weaknesses,
      opportunities,
      threats,
      departmentSwot
    } = body

    if (!iterationId) {
      return errorResponse('Iteration ID is required')
    }

    // Determine which model to use based on type
    if (type === 'general') {
      const existingIteration = await prisma.generalSwotIteration.findFirst({
        where: { id: iterationId, projectId },
      })

      if (!existingIteration) {
        return errorResponse('General SWOT iteration not found', 404)
      }

      const updatedIteration = await prisma.generalSwotIteration.update({
        where: { id: iterationId },
        data: {
          ...(strengths !== undefined && { strengths }),
          ...(weaknesses !== undefined && { weaknesses }),
          ...(opportunities !== undefined && { opportunities }),
          ...(threats !== undefined && { threats }),
        },
      })

      return successResponse({
        iteration: updatedIteration,
        message: 'General SWOT analysis updated successfully',
      })
    } else if (type === 'department') {
      const existingIteration = await prisma.departmentSwotIteration.findFirst({
        where: { id: iterationId, projectId },
      })

      if (!existingIteration) {
        return errorResponse('Department SWOT iteration not found', 404)
      }

      const updatedIteration = await prisma.departmentSwotIteration.update({
        where: { id: iterationId },
        data: {
          ...(departmentSwot !== undefined && { departmentSwot }),
        },
      })

      return successResponse({
        iteration: updatedIteration,
        message: 'Department SWOT analysis updated successfully',
      })
    } else {
      // Legacy support
      const existingIteration = await prisma.swotIteration.findFirst({
        where: { id: iterationId, projectId },
      })

      if (!existingIteration) {
        return errorResponse('SWOT iteration not found', 404)
      }

      const updatedIteration = await prisma.swotIteration.update({
        where: { id: iterationId },
        data: {
          ...(strengths !== undefined && { strengths }),
          ...(weaknesses !== undefined && { weaknesses }),
          ...(opportunities !== undefined && { opportunities }),
          ...(threats !== undefined && { threats }),
          ...(departmentSwot !== undefined && { departmentSwot }),
        },
      })

      return successResponse({
        iteration: updatedIteration,
        message: 'SWOT analysis updated successfully',
      })
    }
  } catch (error) {
    return handleApiError(error)
  }
}

/**
 * POST /api/swot/[projectId]
 * Add a custom SWOT item to a specific category
 */
export async function POST(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const { projectId } = await context.params
    const body = await request.json()
    const { iterationId, type, category, item, departmentId } = body

    if (!iterationId || !category) {
      return errorResponse('Iteration ID and category are required')
    }

    if (type === 'general') {
      const validCategories = ['strengths', 'weaknesses', 'opportunities', 'threats']
      if (!validCategories.includes(category)) {
        return errorResponse(`Invalid category. Must be one of: ${validCategories.join(', ')}`)
      }

      const existingIteration = await prisma.generalSwotIteration.findFirst({
        where: { id: iterationId, projectId },
      })

      if (!existingIteration) {
        return errorResponse('General SWOT iteration not found', 404)
      }

      const currentItems = (existingIteration[category as keyof typeof existingIteration] as any[]) || []
      const newItem = { ...item, isCustom: true }
      const updatedItems = [...currentItems, newItem]

      const updatedIteration = await prisma.generalSwotIteration.update({
        where: { id: iterationId },
        data: { [category]: updatedItems },
      })

      return successResponse({
        iteration: updatedIteration,
        message: `Custom ${category.slice(0, -1)} added successfully`,
      })
    } else if (type === 'department') {
      if (!departmentId) {
        return errorResponse('Department ID is required for department SWOT')
      }

      const validCategories = ['strengths', 'weaknesses']
      if (!validCategories.includes(category)) {
        return errorResponse(`Invalid category for department SWOT. Must be one of: ${validCategories.join(', ')}`)
      }

      const existingIteration = await prisma.departmentSwotIteration.findFirst({
        where: { id: iterationId, projectId },
      })

      if (!existingIteration) {
        return errorResponse('Department SWOT iteration not found', 404)
      }

      const deptSwot = (existingIteration.departmentSwot as Record<string, any>) || {}
      if (!deptSwot[departmentId]) {
        deptSwot[departmentId] = { strengths: [], weaknesses: [] }
      }

      const newItem = { ...item, isCustom: true }
      deptSwot[departmentId][category] = [...(deptSwot[departmentId][category] || []), newItem]

      const updatedIteration = await prisma.departmentSwotIteration.update({
        where: { id: iterationId },
        data: { departmentSwot: deptSwot },
      })

      return successResponse({
        iteration: updatedIteration,
        message: `Custom department ${category.slice(0, -1)} added successfully`,
      })
    } else {
      // Legacy support
      const validCategories = ['strengths', 'weaknesses', 'opportunities', 'threats']
      if (!validCategories.includes(category)) {
        return errorResponse(`Invalid category. Must be one of: ${validCategories.join(', ')}`)
      }

      const existingIteration = await prisma.swotIteration.findFirst({
        where: { id: iterationId, projectId },
      })

      if (!existingIteration) {
        return errorResponse('SWOT iteration not found', 404)
      }

      const currentItems = (existingIteration[category as keyof typeof existingIteration] as any[]) || []
      const newItem = { ...item, isCustom: true }
      const updatedItems = [...currentItems, newItem]

      const updatedIteration = await prisma.swotIteration.update({
        where: { id: iterationId },
        data: { [category]: updatedItems },
      })

      return successResponse({
        iteration: updatedIteration,
        message: `Custom ${category.slice(0, -1)} added successfully`,
      })
    }
  } catch (error) {
    return handleApiError(error)
  }
}
