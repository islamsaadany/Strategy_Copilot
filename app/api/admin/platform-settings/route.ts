import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db/client'
import { auth } from '@/lib/auth/auth'
import { getEffectivePlatformRole } from '@/lib/auth/permissions'

/**
 * GET /api/admin/platform-settings
 * Get platform settings (SUPER_USER or PLATFORM_ADMIN only)
 */
export async function GET() {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const platformRole = getEffectivePlatformRole(session.user)
    if (platformRole !== 'SUPER_USER' && platformRole !== 'PLATFORM_ADMIN') {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 })
    }

    // Get or create platform settings (singleton)
    let settings = await prisma.platformSettings.findUnique({
      where: { id: 'platform' }
    })

    if (!settings) {
      settings = await prisma.platformSettings.create({
        data: { id: 'platform' }
      })
    }

    return NextResponse.json({ settings })
  } catch (error) {
    console.error('[Platform Settings GET] Error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch platform settings' },
      { status: 500 }
    )
  }
}

/**
 * PATCH /api/admin/platform-settings
 * Update platform settings (SUPER_USER or PLATFORM_ADMIN only)
 */
export async function PATCH(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const platformRole = getEffectivePlatformRole(session.user)
    if (platformRole !== 'SUPER_USER' && platformRole !== 'PLATFORM_ADMIN') {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 })
    }

    const body = await request.json()
    const {
      maxWorkspacesPerUser,
      maxMembersPerWorkspace,
      maxProjectsPerWorkspace,
      requireAdminApproval,
      autoApproveDomains,
      // AI settings (SUPER_USER only)
      defaultAIModel,
      cacheDurationHrs,
      maxTokens
    } = body

    // Build update data
    const updateData: {
      maxWorkspacesPerUser?: number
      maxMembersPerWorkspace?: number
      maxProjectsPerWorkspace?: number
      requireAdminApproval?: boolean
      autoApproveDomains?: string[]
      defaultAIModel?: string
      cacheDurationHrs?: number
      maxTokens?: number
    } = {}

    if (typeof maxWorkspacesPerUser === 'number') {
      updateData.maxWorkspacesPerUser = Math.max(1, Math.min(100, maxWorkspacesPerUser))
    }
    if (typeof maxMembersPerWorkspace === 'number') {
      updateData.maxMembersPerWorkspace = Math.max(0, maxMembersPerWorkspace)
    }
    if (typeof maxProjectsPerWorkspace === 'number') {
      updateData.maxProjectsPerWorkspace = Math.max(0, maxProjectsPerWorkspace)
    }
    if (typeof requireAdminApproval === 'boolean') {
      updateData.requireAdminApproval = requireAdminApproval
    }
    if (Array.isArray(autoApproveDomains)) {
      updateData.autoApproveDomains = autoApproveDomains.filter(d => typeof d === 'string' && d.length > 0)
    }

    // AI settings can only be changed by SUPER_USER
    if (platformRole === 'SUPER_USER') {
      if (typeof defaultAIModel === 'string') {
        updateData.defaultAIModel = defaultAIModel
      }
      if (typeof cacheDurationHrs === 'number') {
        updateData.cacheDurationHrs = Math.max(1, Math.min(168, cacheDurationHrs))
      }
      if (typeof maxTokens === 'number') {
        updateData.maxTokens = Math.max(256, Math.min(32000, maxTokens))
      }
    }

    // Update settings
    const settings = await prisma.platformSettings.upsert({
      where: { id: 'platform' },
      create: { id: 'platform', ...updateData },
      update: updateData
    })

    return NextResponse.json({ settings })
  } catch (error) {
    console.error('[Platform Settings PATCH] Error:', error)
    return NextResponse.json(
      { error: 'Failed to update platform settings' },
      { status: 500 }
    )
  }
}
