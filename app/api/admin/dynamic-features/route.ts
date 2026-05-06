import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db/client'
import { requireAdmin } from '@/lib/auth/auth'

/**
 * Dynamic Features API
 *
 * These features are auto-created when standalone bugs/enhancements/ideas are resolved.
 * They allow testing of implemented features that weren't originally in INITIAL_FEATURES.
 */

// GET - Fetch all dynamic features
export async function GET() {
  try {
    await requireAdmin()

    const dynamicFeatures = await prisma.dynamicFeature.findMany({
      include: {
        source: {
          select: {
            id: true,
            type: true,
            title: true,
            status: true,
            priority: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    })

    return NextResponse.json({
      success: true,
      data: dynamicFeatures
    })
  } catch (error) {
    console.error('Failed to fetch dynamic features:', error)
    return NextResponse.json({
      success: false,
      error: 'Failed to fetch dynamic features',
      data: []
    })
  }
}

// PATCH - Update a dynamic feature (testing status, notes, etc.)
export async function PATCH(request: NextRequest) {
  try {
    await requireAdmin()

    const body = await request.json()
    const { id, tested, status, notes } = body

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'ID is required' },
        { status: 400 }
      )
    }

    const updateData: any = {}
    if (tested !== undefined) updateData.tested = tested
    if (status !== undefined) updateData.status = status
    if (notes !== undefined) updateData.notes = notes

    const updated = await prisma.dynamicFeature.update({
      where: { id },
      data: updateData
    })

    return NextResponse.json({
      success: true,
      data: updated
    })
  } catch (error) {
    console.error('Failed to update dynamic feature:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to update' },
      { status: 500 }
    )
  }
}
