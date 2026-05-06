import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db/client'

// GET /api/objectives/functional/[projectId]
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ projectId: string }> }
) {
  try {
    const { projectId } = await params

    const iterations = await prisma.functionalObjectivesIteration.findMany({
      where: { projectId },
      orderBy: { version: 'desc' },
    })

    const latestIteration = iterations[0] || null

    return NextResponse.json({
      success: true,
      data: {
        iterations,
        latestIteration,
      },
    })
  } catch (error) {
    console.error('Error fetching functional objectives:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch functional objectives' },
      { status: 500 }
    )
  }
}

// POST /api/objectives/functional/[projectId]
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ projectId: string }> }
) {
  try {
    const { projectId } = await params
    const body = await request.json()
    const { version, functionalObjectives } = body

    if (!version) {
      return NextResponse.json(
        { success: false, error: 'Version is required' },
        { status: 400 }
      )
    }

    // Update existing iteration
    const updated = await prisma.functionalObjectivesIteration.update({
      where: {
        projectId_version: {
          projectId,
          version,
        },
      },
      data: {
        functionalObjectives,
      },
    })

    return NextResponse.json({
      success: true,
      data: updated,
    })
  } catch (error) {
    console.error('Error saving functional objectives:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to save functional objectives' },
      { status: 500 }
    )
  }
}
