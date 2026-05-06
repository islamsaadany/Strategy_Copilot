import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db/client'
import { auth } from '@/lib/auth/auth'

/**
 * GET /api/user/trusted-devices
 * Get all trusted devices for the current user
 */
export async function GET() {
  try {
    const session = await auth()

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    try {
      // Get all non-expired trusted devices for this user
      const devices = await prisma.trustedDevice.findMany({
        where: {
          userId: session.user.id,
          expiresAt: { gt: new Date() }, // Only non-expired devices
        },
        select: {
          id: true,
          deviceName: true,
          lastUsedAt: true,
          createdAt: true,
        },
        orderBy: { lastUsedAt: 'desc' },
      })

      return NextResponse.json({
        success: true,
        data: devices,
      })
    } catch {
      // TrustedDevice table doesn't exist yet - return empty array
      return NextResponse.json({
        success: true,
        data: [],
      })
    }
  } catch (error) {
    console.error('Failed to get trusted devices:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

/**
 * DELETE /api/user/trusted-devices?id=xxx
 * Remove a trusted device
 */
export async function DELETE(request: NextRequest) {
  try {
    const session = await auth()

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const deviceId = searchParams.get('id')

    if (!deviceId) {
      return NextResponse.json({ error: 'Device ID is required' }, { status: 400 })
    }

    try {
      // Verify the device belongs to the current user before deleting
      const device = await prisma.trustedDevice.findFirst({
        where: {
          id: deviceId,
          userId: session.user.id,
        },
      })

      if (!device) {
        return NextResponse.json({ error: 'Device not found' }, { status: 404 })
      }

      // Delete the device
      await prisma.trustedDevice.delete({
        where: { id: deviceId },
      })

      return NextResponse.json({
        success: true,
        message: 'Device removed successfully',
      })
    } catch {
      // TrustedDevice table doesn't exist yet
      return NextResponse.json({ error: 'Device not found' }, { status: 404 })
    }
  } catch (error) {
    console.error('Failed to remove trusted device:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
