import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db/client'
import { auth } from '@/lib/auth/auth'

/**
 * GET /api/user/profile
 * Get current user's profile
 */
export async function GET() {
  try {
    const session = await auth()

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Fetch base user data first (columns that always exist)
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        email: true,
        name: true,
        image: true,
        company: true,
        jobTitle: true,
        role: true,
        createdAt: true,
      },
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Try to get 2FA fields (may not exist if migration hasn't run)
    let twoFactorEnabled = false
    let twoFactorTipDismissed = false
    try {
      const user2FA = await prisma.user.findUnique({
        where: { id: session.user.id },
        select: {
          twoFactorEnabled: true,
          twoFactorTipDismissed: true,
        },
      })
      twoFactorEnabled = user2FA?.twoFactorEnabled ?? false
      twoFactorTipDismissed = user2FA?.twoFactorTipDismissed ?? false
    } catch {
      // Columns don't exist yet - use defaults
    }

    return NextResponse.json({
      success: true,
      data: { ...user, twoFactorEnabled, twoFactorTipDismissed }
    })
  } catch (error) {
    console.error('Failed to get user profile:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

/**
 * PATCH /api/user/profile
 * Update current user's profile
 */
export async function PATCH(request: NextRequest) {
  try {
    const session = await auth()

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { name, image, company, jobTitle } = body

    // Validate name if provided
    if (name !== undefined && typeof name === 'string' && name.trim().length > 100) {
      return NextResponse.json({ error: 'Name must be 100 characters or less' }, { status: 400 })
    }

    // Validate image URL if provided
    if (image !== undefined && image !== null && typeof image === 'string') {
      if (image.length > 2000) {
        return NextResponse.json({ error: 'Image URL is too long' }, { status: 400 })
      }
    }

    // Build update object with only provided fields
    const updateData: Record<string, string | null> = {}

    if (name !== undefined) {
      updateData.name = name?.trim() || null
    }
    if (image !== undefined) {
      updateData.image = image || null
    }
    if (company !== undefined) {
      updateData.company = company?.trim() || null
    }
    if (jobTitle !== undefined) {
      updateData.jobTitle = jobTitle?.trim() || null
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json({ error: 'No fields to update' }, { status: 400 })
    }

    const updatedUser = await prisma.user.update({
      where: { id: session.user.id },
      data: updateData,
      select: {
        id: true,
        email: true,
        name: true,
        image: true,
        company: true,
        jobTitle: true,
        role: true,
        createdAt: true,
      },
    })

    return NextResponse.json({ success: true, data: updatedUser })
  } catch (error) {
    console.error('Failed to update user profile:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
