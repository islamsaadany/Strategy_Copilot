import { NextResponse } from 'next/server'
import prisma from '@/lib/db/client'
import { createTrustedDevice } from '@/lib/auth/trusted-device'

const TRUSTED_DEVICE_MAX_AGE = 30 * 24 * 60 * 60 // 30 days in seconds

export async function POST(request: Request) {
  try {
    const { email, code, trustDevice } = await request.json()

    if (!email || !code) {
      return NextResponse.json(
        { error: 'Email and OTP code are required' },
        { status: 400 }
      )
    }

    // Find the user
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      select: { id: true }
    })

    if (!user) {
      return NextResponse.json(
        { error: 'Invalid verification code' },
        { status: 400 }
      )
    }

    // Find valid OTP for this user
    const otp = await prisma.twoFactorOTP.findFirst({
      where: {
        userId: user.id,
        code: code,
        verified: false,
        expiresAt: { gt: new Date() } // Not expired
      }
    })

    if (!otp) {
      // Check if there's an expired OTP
      const expiredOtp = await prisma.twoFactorOTP.findFirst({
        where: {
          userId: user.id,
          code: code,
          verified: false,
        }
      })

      if (expiredOtp) {
        return NextResponse.json(
          { error: 'This code has expired. Please request a new one.' },
          { status: 400 }
        )
      }

      return NextResponse.json(
        { error: 'Invalid verification code' },
        { status: 400 }
      )
    }

    // Mark OTP as verified
    await prisma.twoFactorOTP.update({
      where: { id: otp.id },
      data: { verified: true }
    })

    // Clean up old OTPs for this user
    await prisma.twoFactorOTP.deleteMany({
      where: {
        userId: user.id,
        id: { not: otp.id }
      }
    })

    // If user opted to trust this device, create a trusted device
    let trustedDeviceToken: string | null = null
    if (trustDevice) {
      const userAgent = request.headers.get('user-agent')
      const forwardedFor = request.headers.get('x-forwarded-for')
      const ipAddress = forwardedFor?.split(',')[0]?.trim() || null

      trustedDeviceToken = await createTrustedDevice(user.id, userAgent, ipAddress)
    }

    // Create response with optional cookie
    const response = NextResponse.json({
      success: true,
      verified: true,
      message: 'OTP verified successfully',
      trustedDevice: !!trustedDeviceToken,
    })

    // Set trusted device cookie if token was created
    if (trustedDeviceToken) {
      response.cookies.set('trusted_device_token', trustedDeviceToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: TRUSTED_DEVICE_MAX_AGE,
        path: '/',
      })
    }

    return response

  } catch (error) {
    console.error('Verify OTP error:', error)
    return NextResponse.json(
      { error: 'Failed to verify OTP' },
      { status: 500 }
    )
  }
}
