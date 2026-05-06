import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db/client'
import { auth } from '@/lib/auth/auth'

// GET /api/projects/[id]/members - List project members
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id: projectId } = await params

    // Find the project
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: {
        owner: {
          select: {
            id: true,
            email: true,
            name: true,
            image: true,
            role: true,
          },
        },
        members: {
          include: {
            user: {
              select: {
                id: true,
                email: true,
                name: true,
                image: true,
                role: true,
              },
            },
          },
        },
        invitations: {
          where: { status: 'PENDING' },
          select: {
            id: true,
            email: true,
            createdAt: true,
            expiresAt: true,
          },
        },
      },
    })

    if (!project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 })
    }

    // Check access
    const isOwner = project.ownerId === session.user.id
    const isAdmin = session.user.role === 'SUPER_USER'
    const isMember = project.members.some(m => m.userId === session.user.id)

    if (!isOwner && !isAdmin && !isMember) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 })
    }

    return NextResponse.json({
      owner: project.owner,
      members: project.members.map(m => ({
        id: m.id,
        user: m.user,
        role: m.role,
        addedAt: m.addedAt,
      })),
      pendingInvitations: isOwner || isAdmin ? project.invitations : [],
    })
  } catch (error) {
    console.error('Error fetching members:', error)
    return NextResponse.json(
      { error: 'Failed to fetch members' },
      { status: 500 }
    )
  }
}

// DELETE /api/projects/[id]/members - Remove a member
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id: projectId } = await params
    const body = await request.json()
    const { userId } = body

    if (!userId) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 })
    }

    // Find the project
    const project = await prisma.project.findUnique({
      where: { id: projectId },
    })

    if (!project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 })
    }

    // Check if user is the owner or admin
    const isOwner = project.ownerId === session.user.id
    const isAdmin = session.user.role === 'SUPER_USER'

    if (!isOwner && !isAdmin) {
      return NextResponse.json(
        { error: 'Only the project owner can remove members' },
        { status: 403 }
      )
    }

    // Cannot remove the owner
    if (userId === project.ownerId) {
      return NextResponse.json(
        { error: 'Cannot remove the project owner' },
        { status: 400 }
      )
    }

    // Find and delete the membership
    const membership = await prisma.projectMember.findUnique({
      where: {
        projectId_userId: {
          projectId,
          userId,
        },
      },
    })

    if (!membership) {
      return NextResponse.json(
        { error: 'User is not a member of this project' },
        { status: 404 }
      )
    }

    await prisma.projectMember.delete({
      where: { id: membership.id },
    })

    return NextResponse.json({
      success: true,
      message: 'Member removed successfully',
    })
  } catch (error) {
    console.error('Error removing member:', error)
    return NextResponse.json(
      { error: 'Failed to remove member' },
      { status: 500 }
    )
  }
}
