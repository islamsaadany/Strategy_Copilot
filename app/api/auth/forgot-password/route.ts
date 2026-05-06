import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db/client'
import { sendPasswordResetEmail } from '@/lib/auth/email'
import { generateToken } from '@/lib/auth/password'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email } = body

    if (!email) {
      return NextResponse.json(
        { error: 'Email is required' },
        { status: 400 }
      )
    }

    const normalizedEmail = email.toLowerCase().trim()

    // Find user by email
    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    })

    // Always return success to prevent email enumeration
    // But only send email if user exists and email is verified
    if (user && user.emailVerified) {
      // Delete any existing password reset tokens for this user
      await prisma.verificationToken.deleteMany({
        where: {
          identifier: `pwd_reset:${normalizedEmail}`,
        },
      })

      // Generate new token
      const token = generateToken()
      const expires = new Date(Date.now() + 60 * 60 * 1000) // 1 hour

      // Store token
      await prisma.verificationToken.create({
        data: {
          identifier: `pwd_reset:${normalizedEmail}`,
          token,
          expires,
        },
      })

      // Send password reset email
      await sendPasswordResetEmail(normalizedEmail, token, user.name || undefined)
    }

    // Always return success (don't reveal if email exists)
    return NextResponse.json({
      success: true,
      message: 'If an account exists with this email, you will receive password reset instructions.',
    })
  } catch (error) {
    console.error('Forgot password error:', error)
    return NextResponse.json(
      { error: 'An error occurred. Please try again.' },
      { status: 500 }
    )
  }
}
