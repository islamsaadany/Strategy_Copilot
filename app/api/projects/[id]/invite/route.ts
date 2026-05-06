import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db/client'
import { auth } from '@/lib/auth/auth'
import { sendInvitationEmail } from '@/lib/auth/email'

// POST /api/projects/[id]/invite - Invite a support consultant
export async function POST(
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
    const { email } = body

    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 })
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return NextResponse.json({ error: 'Invalid email format' }, { status: 400 })
    }

    // Find the project
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: {
        owner: true,
        members: true,
      },
    })

    if (!project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 })
    }

    // Check if user is the owner or admin
    const isOwner = project.ownerId === session.user.id
    const isAdmin = session.user.role === 'SUPER_USER'

    if (!isOwner && !isAdmin) {
      return NextResponse.json(
        { error: 'Only the project owner can invite members' },
        { status: 403 }
      )
    }

    // Check if the email is the owner's email
    if (project.owner?.email.toLowerCase() === email.toLowerCase()) {
      return NextResponse.json(
        { error: 'Cannot invite the project owner' },
        { status: 400 }
      )
    }

    // Check if user already a member
    const existingUser = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    })

    if (existingUser) {
      // Check if already a member
      const existingMember = await prisma.projectMember.findUnique({
        where: {
          projectId_userId: {
            projectId,
            userId: existingUser.id,
          },
        },
      })

      if (existingMember) {
        return NextResponse.json(
          { error: 'User is already a member of this project' },
          { status: 400 }
        )
      }

      // If user is already registered and approved, add them directly
      if (existingUser.status === 'ACTIVE') {
        await prisma.projectMember.create({
          data: {
            projectId,
            userId: existingUser.id,
            role: 'SUPPORT',
            addedBy: session.user.id,
          },
        })

        // Send notification email (optional)
        await sendInvitationEmail(
          existingUser.email,
          session.user.name || session.user.email,
          project.name,
          'already-registered' // Token not needed for already registered users
        )

        return NextResponse.json({
          success: true,
          message: 'User added to project successfully',
          alreadyRegistered: true,
        })
      }
    }

    // Check for existing pending invitation
    const existingInvitation = await prisma.projectInvitation.findFirst({
      where: {
        projectId,
        email: email.toLowerCase(),
        status: 'PENDING',
      },
    })

    if (existingInvitation) {
      return NextResponse.json(
        { error: 'An invitation has already been sent to this email' },
        { status: 400 }
      )
    }

    // Create invitation
    const invitation = await prisma.projectInvitation.create({
      data: {
        projectId,
        email: email.toLowerCase(),
        senderId: session.user.id,
        recipientId: existingUser?.id || null,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
      },
    })

    // Send invitation email
    await sendInvitationEmail(
      email,
      session.user.name || session.user.email,
      project.name,
      invitation.token
    )

    return NextResponse.json({
      success: true,
      message: 'Invitation sent successfully',
      invitationId: invitation.id,
    })
  } catch (error) {
    console.error('Error sending invitation:', error)
    return NextResponse.json(
      { error: 'Failed to send invitation' },
      { status: 500 }
    )
  }
}
