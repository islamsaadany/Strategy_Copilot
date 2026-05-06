import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth/auth'
import prisma from '@/lib/db/client'

// GET - Fetch all feature testing states
export async function GET() {
  try {
    const session = await auth()

    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Check if user is super user
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true },
    })

    if (user?.role !== 'SUPER_USER') {
      return NextResponse.json(
        { success: false, error: 'Insufficient permissions' },
        { status: 403 }
      )
    }

    const states = await prisma.featureTestingState.findMany({
      include: {
        bugs: {
          select: { id: true, title: true, status: true, createdAt: true }
        }
      },
      orderBy: { updatedAt: 'desc' }
    })

    return NextResponse.json({
      success: true,
      data: states
    })
  } catch (error) {
    console.error('Error fetching feature testing states:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch testing states' },
      { status: 500 }
    )
  }
}

// POST - Bulk upsert feature testing states (for migration from localStorage)
export async function POST(request: NextRequest) {
  try {
    const session = await auth()

    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Check if user is super user
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true },
    })

    if (user?.role !== 'SUPER_USER') {
      return NextResponse.json(
        { success: false, error: 'Insufficient permissions' },
        { status: 403 }
      )
    }

    const body = await request.json()
    const { features } = body

    if (!Array.isArray(features)) {
      return NextResponse.json(
        { success: false, error: 'Invalid request body' },
        { status: 400 }
      )
    }

    // Upsert all features in a transaction
    const results = await prisma.$transaction(
      features.map((feature: { id: string; tested: boolean; status: string; notes: string }) =>
        prisma.featureTestingState.upsert({
          where: { id: feature.id },
          update: {
            tested: feature.tested,
            status: feature.status,
            notes: feature.notes || null
          },
          create: {
            id: feature.id,
            tested: feature.tested,
            status: feature.status,
            notes: feature.notes || null
          }
        })
      )
    )

    return NextResponse.json({
      success: true,
      data: results
    })
  } catch (error) {
    console.error('Error saving feature testing states:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to save testing states' },
      { status: 500 }
    )
  }
}

// PATCH - Update a single feature testing state
export async function PATCH(request: NextRequest) {
  try {
    const session = await auth()

    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Check if user is super user
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true },
    })

    if (user?.role !== 'SUPER_USER') {
      return NextResponse.json(
        { success: false, error: 'Insufficient permissions' },
        { status: 403 }
      )
    }

    const body = await request.json()
    const { id, tested, status, notes } = body

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'Feature ID is required' },
        { status: 400 }
      )
    }

    const state = await prisma.featureTestingState.upsert({
      where: { id },
      update: {
        ...(tested !== undefined && { tested }),
        ...(status !== undefined && { status }),
        ...(notes !== undefined && { notes: notes || null })
      },
      create: {
        id,
        tested: tested ?? false,
        status: status ?? 'Not Tested',
        notes: notes || null
      }
    })

    return NextResponse.json({
      success: true,
      data: state
    })
  } catch (error) {
    console.error('Error updating feature testing state:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to update testing state' },
      { status: 500 }
    )
  }
}
