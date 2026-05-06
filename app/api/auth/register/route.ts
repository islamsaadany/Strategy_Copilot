import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db/client'
import { hashPassword, validatePassword, generateToken } from '@/lib/auth/password'
import { sendVerificationEmail, sendAdminNewUserNotification } from '@/lib/auth/email'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email, password, firstName, lastName, company, jobTitle, invitationToken } = body

    // Validate required fields
    if (!email || !password || !firstName || !lastName) {
      return NextResponse.json(
        { error: 'Email, password, first name, and last name are required' },
        { status: 400 }
      )
    }

    // Combine first and last name
    const name = `${firstName} ${lastName}`.trim()

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: 'Invalid email format' },
        { status: 400 }
      )
    }

    // Validate password
    const passwordValidation = validatePassword(password)
    if (!passwordValidation.valid) {
      return NextResponse.json(
        { error: passwordValidation.errors.join('. ') },
        { status: 400 }
      )
    }

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    })

    if (existingUser) {
      return NextResponse.json(
        { error: 'An account with this email already exists' },
        { status: 400 }
      )
    }

    // Check if this is an invited user
    let invitation = null
    let role: 'PROJECT_LEAD' | 'PROJECT_SUPPORT' = 'PROJECT_LEAD'

    if (invitationToken) {
      invitation = await prisma.projectInvitation.findUnique({
        where: { token: invitationToken },
        include: { project: true, sender: true },
      })

      if (!invitation) {
        return NextResponse.json(
          { error: 'Invalid invitation token' },
          { status: 400 }
        )
      }

      if (invitation.status !== 'PENDING') {
        return NextResponse.json(
          { error: 'This invitation has already been used or expired' },
          { status: 400 }
        )
      }

      if (invitation.expiresAt < new Date()) {
        // Update invitation status to expired
        await prisma.projectInvitation.update({
          where: { id: invitation.id },
          data: { status: 'EXPIRED' },
        })
        return NextResponse.json(
          { error: 'This invitation has expired' },
          { status: 400 }
        )
      }

      // Verify email matches invitation
      if (invitation.email.toLowerCase() !== email.toLowerCase()) {
        return NextResponse.json(
          { error: 'Email does not match the invitation' },
          { status: 400 }
        )
      }

      // Set role to support consultant for invited users
      role = 'PROJECT_SUPPORT'
    }

    // Hash password
    const passwordHash = await hashPassword(password)

    // Generate verification token
    const verificationToken = generateToken()
    const verificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours

    // Create user with REGISTERED status (will become VERIFIED after email verification)
    const user = await prisma.user.create({
      data: {
        email: email.toLowerCase(),
        firstName,
        lastName,
        name,
        passwordHash,
        company,
        jobTitle,
        role,
        status: 'REGISTERED',
      },
    })

    // Create verification token
    await prisma.verificationToken.create({
      data: {
        identifier: user.email,
        token: verificationToken,
        expires: verificationExpires,
      },
    })

    // If this was an invitation, update it
    if (invitation) {
      await prisma.projectInvitation.update({
        where: { id: invitation.id },
        data: {
          recipientId: user.id,
          // Note: We don't mark as ACCEPTED yet - user still needs admin approval
        },
      })
    }

    // Send verification email
    await sendVerificationEmail(user.email, verificationToken, user.name || undefined)

    // Notify admin of new registration
    const admins = await prisma.user.findMany({
      where: { role: 'SUPER_USER', status: 'ACTIVE' },
    })

    for (const admin of admins) {
      await sendAdminNewUserNotification(
        admin.email,
        user.name || 'Unknown',
        user.email,
        user.company || undefined
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Registration successful. Please check your email to verify your account.',
      userId: user.id,
    })
  } catch (error) {
    console.error('Registration error:', error)
    return NextResponse.json(
      { error: 'An error occurred during registration' },
      { status: 500 }
    )
  }
}
