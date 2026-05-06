import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db/client'
import { auth } from '@/lib/auth/auth'
import { randomUUID } from 'crypto'

const FOREFRONT_WORKSPACE_NAME = 'Forefront Workspace'
const FOREFRONT_WORKSPACE_DESCRIPTION = 'Default workspace for Forefront Consulting strategic planning projects'

/**
 * POST /api/admin/migrate-workspaces
 *
 * Run workspace migration - creates Forefront Workspace and migrates data.
 * Only SUPER_USER can run this.
 *
 * This is idempotent - safe to run multiple times.
 */
export async function POST(request: NextRequest) {
  try {
    // Check authentication
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Only SUPER_USER can run migration
    const legacyRole = (session.user as { role?: string }).role
    const isSuperUser = session.user.platformRole === 'SUPER_USER' || legacyRole === 'SUPER_USER'

    if (!isSuperUser) {
      return NextResponse.json({ error: 'Only super users can run migration' }, { status: 403 })
    }

    const logs: string[] = []
    const log = (msg: string) => {
      console.log('[MIGRATION]', msg)
      logs.push(msg)
    }

    log('Starting Workspace Enhancement Migration...')

    // Step 1: Check if Forefront Workspace exists
    let workspace = await prisma.workspace.findFirst({
      where: { name: FOREFRONT_WORKSPACE_NAME }
    })

    if (workspace) {
      log(`Forefront Workspace already exists: ${workspace.id}`)
    } else {
      // Create the workspace with current user as creator
      workspace = await prisma.workspace.create({
        data: {
          name: FOREFRONT_WORKSPACE_NAME,
          description: FOREFRONT_WORKSPACE_DESCRIPTION,
          createdById: session.user.id
        }
      })
      log(`Created Forefront Workspace: ${workspace.id}`)

      // Add creator as WORKSPACE_ADMIN
      await prisma.workspaceMember.create({
        data: {
          workspaceId: workspace.id,
          userId: session.user.id,
          role: 'WORKSPACE_ADMIN'
        }
      })
      log('Added creator as WORKSPACE_ADMIN')
    }

    // Step 2: Add all users to workspace who aren't already members
    const usersNotInWorkspace = await prisma.user.findMany({
      where: {
        workspaceMemberships: {
          none: {
            workspaceId: workspace.id
          }
        }
      }
    })

    log(`Found ${usersNotInWorkspace.length} users not in workspace`)

    for (const user of usersNotInWorkspace) {
      // Check if user owns any projects to determine role
      const ownedProjectsCount = await prisma.project.count({
        where: { ownerId: user.id }
      })

      await prisma.workspaceMember.create({
        data: {
          workspaceId: workspace.id,
          userId: user.id,
          role: ownedProjectsCount > 0 ? 'PROJECT_LEAD' : 'PROJECT_LEAD'
        }
      })
    }
    log(`Added ${usersNotInWorkspace.length} users to workspace`)

    // Step 3: Migrate projects to workspace
    const projectsWithoutWorkspace = await prisma.project.findMany({
      where: { workspaceId: null }
    })

    log(`Found ${projectsWithoutWorkspace.length} projects without workspace`)

    if (projectsWithoutWorkspace.length > 0) {
      await prisma.project.updateMany({
        where: { workspaceId: null },
        data: { workspaceId: workspace.id }
      })
      log(`Migrated ${projectsWithoutWorkspace.length} projects to workspace`)
    }

    // Step 4: Set default workspace for users who don't have one
    const usersWithoutDefault = await prisma.user.count({
      where: { defaultWorkspaceId: null }
    })

    if (usersWithoutDefault > 0) {
      await prisma.user.updateMany({
        where: { defaultWorkspaceId: null },
        data: { defaultWorkspaceId: workspace.id }
      })
      log(`Set default workspace for ${usersWithoutDefault} users`)
    }

    // Step 5: Create PlatformSettings if not exists
    const existingSettings = await prisma.platformSettings.findUnique({
      where: { id: 'platform' }
    })

    if (!existingSettings) {
      await prisma.platformSettings.create({
        data: {
          id: 'platform',
          maxWorkspacesPerUser: 2,
          maxMembersPerWorkspace: 0,
          maxProjectsPerWorkspace: 0,
          requireAdminApproval: true,
          autoApproveDomains: [],
          defaultAIModel: 'gemini-2.5-flash',
          cacheDurationHrs: 24,
          maxTokens: 4096
        }
      })
      log('Created PlatformSettings')
    } else {
      log('PlatformSettings already exists')
    }

    // Get final counts
    const workspaceCount = await prisma.workspace.count()
    const memberCount = await prisma.workspaceMember.count()
    const projectsInWorkspace = await prisma.project.count({
      where: { workspaceId: workspace.id }
    })

    log('Migration complete!')
    log(`Final stats: ${workspaceCount} workspaces, ${memberCount} members, ${projectsInWorkspace} projects`)

    return NextResponse.json({
      success: true,
      message: 'Migration completed successfully',
      logs,
      stats: {
        workspaceId: workspace.id,
        workspaceName: workspace.name,
        totalWorkspaces: workspaceCount,
        totalMembers: memberCount,
        projectsInWorkspace
      }
    })

  } catch (error) {
    console.error('[MIGRATION] Error:', error)
    return NextResponse.json(
      { error: 'Migration failed', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}

/**
 * GET /api/admin/migrate-workspaces
 *
 * Check migration status
 */
export async function GET(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check if Forefront Workspace exists
    const workspace = await prisma.workspace.findFirst({
      where: { name: FOREFRONT_WORKSPACE_NAME },
      include: {
        _count: {
          select: {
            members: true,
            projects: true
          }
        }
      }
    })

    // Check projects without workspace
    const projectsWithoutWorkspace = await prisma.project.count({
      where: { workspaceId: null }
    })

    // Check users without default workspace
    const usersWithoutDefault = await prisma.user.count({
      where: { defaultWorkspaceId: null }
    })

    // Check PlatformSettings
    const platformSettings = await prisma.platformSettings.findUnique({
      where: { id: 'platform' }
    })

    return NextResponse.json({
      migrationNeeded: !workspace || projectsWithoutWorkspace > 0 || usersWithoutDefault > 0,
      workspace: workspace ? {
        id: workspace.id,
        name: workspace.name,
        memberCount: workspace._count.members,
        projectCount: workspace._count.projects
      } : null,
      projectsWithoutWorkspace,
      usersWithoutDefault,
      platformSettingsExists: !!platformSettings
    })

  } catch (error) {
    console.error('[MIGRATION STATUS] Error:', error)
    return NextResponse.json(
      { error: 'Failed to check status', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}
