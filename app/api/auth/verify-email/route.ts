import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db/client'
import { UserStatus } from '@/generated/client'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { token } = body

    if (!token) {
      return NextResponse.json(
        { error: 'Verification token is required' },
        { status: 400 }
      )
    }

    // Find the verification token
    const verificationToken = await prisma.verificationToken.findUnique({
      where: { token },
    })

    if (!verificationToken) {
      return NextResponse.json(
        { error: 'Invalid verification token' },
        { status: 400 }
      )
    }

    // Check if token has expired
    if (verificationToken.expires < new Date()) {
      // Delete expired token
      await prisma.verificationToken.delete({
        where: { token },
      })
      return NextResponse.json(
        { error: 'Verification token has expired. Please request a new one.' },
        { status: 400 }
      )
    }

    // Find the user
    const user = await prisma.user.findUnique({
      where: { email: verificationToken.identifier },
    })

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      )
    }

    // Check if already verified
    if (user.emailVerified) {
      // Delete used token
      await prisma.verificationToken.delete({
        where: { token },
      })
      return NextResponse.json({
        success: true,
        message: 'Email already verified',
        status: user.status,
      })
    }

    // Update user as verified and change status from REGISTERED to VERIFIED
    const updateData: { emailVerified: Date; status?: UserStatus } = {
      emailVerified: new Date()
    }

    // If user is in REGISTERED status, move to VERIFIED
    if (user.status === UserStatus.REGISTERED) {
      updateData.status = UserStatus.VERIFIED
    }

    await prisma.user.update({
      where: { id: user.id },
      data: updateData,
    })

    // Delete used token
    await prisma.verificationToken.delete({
      where: { token },
    })

    return NextResponse.json({
      success: true,
      message: 'Email verified successfully. Your account is pending admin approval.',
      status: updateData.status || user.status,
    })
  } catch (error) {
    console.error('Email verification error:', error)
    return NextResponse.json(
      { error: 'An error occurred during verification' },
      { status: 500 }
    )
  }
}

// Also support GET for clicking links in emails
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const token = searchParams.get('token')

  if (!token) {
    return NextResponse.redirect(new URL('/login?error=missing_token', request.url))
  }

  // Find the verification token
  const verificationToken = await prisma.verificationToken.findUnique({
    where: { token },
  })

  if (!verificationToken) {
    return NextResponse.redirect(new URL('/login?error=invalid_token', request.url))
  }

  // Check if token has expired
  if (verificationToken.expires < new Date()) {
    await prisma.verificationToken.delete({
      where: { token },
    })
    return NextResponse.redirect(new URL('/login?error=token_expired', request.url))
  }

  // Find the user
  const user = await prisma.user.findUnique({
    where: { email: verificationToken.identifier },
  })

  if (!user) {
    return NextResponse.redirect(new URL('/login?error=user_not_found', request.url))
  }

  // Update user as verified and change status from REGISTERED to VERIFIED
  if (!user.emailVerified) {
    const updateData: { emailVerified: Date; status?: UserStatus } = {
      emailVerified: new Date()
    }

    // If user is in REGISTERED status, move to VERIFIED
    if (user.status === UserStatus.REGISTERED) {
      updateData.status = UserStatus.VERIFIED
    }

    await prisma.user.update({
      where: { id: user.id },
      data: updateData,
    })
  }

  // Delete used token
  await prisma.verificationToken.delete({
    where: { token },
  })

  // Redirect based on user status - VERIFIED and REGISTERED go to pending-approval page
  if (user.status === UserStatus.VERIFIED || user.status === UserStatus.REGISTERED) {
    return NextResponse.redirect(new URL('/pending-approval', request.url))
  }

  return NextResponse.redirect(new URL('/login?verified=true', request.url))
}
