import { NextResponse } from 'next/server'
import prisma from '@/lib/db/client'
import { verifyPassword } from '@/lib/auth/password'
import { validateTrustedDevice } from '@/lib/auth/trusted-device'

export async function POST(request: Request) {
  try {
    console.log('[CHECK-2FA] Starting request...')
    const body = await request.json()
    const { email, password } = body
    console.log('[CHECK-2FA] Email:', email ? `${email.substring(0, 3)}***` : 'missing')

    if (!email || !password) {
      console.log('[CHECK-2FA] Missing email or password')
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 }
      )
    }

    // Find the user - don't select twoFactorEnabled yet (column may not exist)
    console.log('[CHECK-2FA] Looking up user in database...')
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      select: {
        id: true,
        email: true,
        firstName: true,
        passwordHash: true,
        emailVerified: true,
        status: true,
      }
    })

    console.log('[CHECK-2FA] Database lookup complete, user found:', !!user)

    if (!user || !user.passwordHash) {
      console.log('[CHECK-2FA] User not found or no password hash')
      // Don't reveal whether user exists
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      )
    }

    console.log('[CHECK-2FA] User found, verifying password...')
    // Verify password first
    const isValid = await verifyPassword(password, user.passwordHash)
    if (!isValid) {
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      )
    }

    // Check if email is verified
    if (!user.emailVerified) {
      return NextResponse.json(
        { error: 'Please verify your email before signing in.' },
        { status: 403 }
      )
    }

    // Check user status
    if (user.status === 'REGISTERED' || user.status === 'VERIFIED') {
      return NextResponse.json(
        { error: 'Your account is pending approval.' },
        { status: 403 }
      )
    }

    if (user.status === 'SUSPENDED') {
      return NextResponse.json(
        { error: 'Your account has been suspended.' },
        { status: 403 }
      )
    }

    if (user.status === 'DEACTIVATED') {
      return NextResponse.json(
        { error: 'Your account has been deactivated.' },
        { status: 403 }
      )
    }

    // Check if 2FA is enabled (with graceful fallback if column doesn't exist yet)
    let twoFactorEnabled = false
    try {
      const userWith2FA = await prisma.user.findUnique({
        where: { id: user.id },
        select: { twoFactorEnabled: true }
      })
      twoFactorEnabled = userWith2FA?.twoFactorEnabled ?? false
    } catch (e) {
      // Column doesn't exist yet - 2FA is disabled by default
      console.log('[CHECK-2FA] twoFactorEnabled column not found, defaulting to false')
      twoFactorEnabled = false
    }

    // If 2FA is enabled, check for trusted device first
    if (twoFactorEnabled) {
      // Check for trusted device cookie
      const cookieHeader = request.headers.get('cookie') || ''
      const trustedDeviceToken = cookieHeader
        .split(';')
        .find(c => c.trim().startsWith('trusted_device_token='))
        ?.split('=')[1]

      if (trustedDeviceToken) {
        console.log('[CHECK-2FA] Found trusted device token, validating...')
        const isTrusted = await validateTrustedDevice(user.id, trustedDeviceToken)
        if (isTrusted) {
          console.log('[CHECK-2FA] Trusted device validated, skipping OTP')
          return NextResponse.json({
            twoFactorRequired: false,
            trustedDevice: true,
            message: 'Trusted device - no 2FA required'
          })
        }
        console.log('[CHECK-2FA] Trusted device token invalid or expired')
      }

      // Delete any existing OTPs for this user
      await prisma.twoFactorOTP.deleteMany({
        where: { userId: user.id }
      })

      // Generate new OTP
      const otpCode = Math.floor(100000 + Math.random() * 900000).toString()
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000) // 10 minutes

      // Store OTP in database
      await prisma.twoFactorOTP.create({
        data: {
          userId: user.id,
          code: otpCode,
          expiresAt,
        }
      })

      // Import and send email
      const { sendEmail } = await import('@/lib/auth/email')

      const emailHtml = `
        <!DOCTYPE html>
        <html>
          <head>
            <style>
              body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
              .container { max-width: 600px; margin: 0 auto; padding: 20px; }
              .header { text-align: center; padding: 20px 0; border-bottom: 2px solid #2563eb; }
              .logo { font-size: 24px; font-weight: bold; color: #2563eb; }
              .content { padding: 30px 0; }
              .otp-box {
                background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%);
                color: white;
                padding: 20px 40px;
                border-radius: 12px;
                text-align: center;
                margin: 20px 0;
              }
              .otp-code {
                font-size: 36px;
                font-weight: bold;
                letter-spacing: 8px;
                font-family: 'Courier New', monospace;
              }
              .warning {
                background: #fef3c7;
                border-left: 4px solid #f59e0b;
                padding: 12px 16px;
                margin: 20px 0;
                font-size: 14px;
              }
              .footer {
                text-align: center;
                padding-top: 20px;
                border-top: 1px solid #e5e7eb;
                font-size: 12px;
                color: #6b7280;
              }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <div class="logo">FOREFRONT CONSULTING</div>
                <div style="color: #6b7280; font-size: 14px;">Strategy Copilot</div>
              </div>
              <div class="content">
                <h2 style="margin-bottom: 10px;">Verify Your Identity</h2>
                <p>Hi${user.firstName ? ` ${user.firstName}` : ''},</p>
                <p>Use the following code to complete your sign-in:</p>

                <div class="otp-box">
                  <div class="otp-code">${otpCode}</div>
                  <div style="font-size: 14px; margin-top: 10px;">Valid for 10 minutes</div>
                </div>

                <div class="warning">
                  <strong>Security Notice:</strong> If you didn't request this code, please ignore this email.
                </div>

                <p>For security, this code will expire in 10 minutes.</p>
              </div>
              <div class="footer">
                <p>© 2026 Forefront Consulting. All rights reserved.</p>
              </div>
            </div>
          </body>
        </html>
      `

      await sendEmail({
        to: user.email,
        subject: 'Your Login Verification Code - Strategy Copilot',
        html: emailHtml,
      })

      // Return masked email
      const maskedEmail = maskEmail(user.email)

      return NextResponse.json({
        twoFactorRequired: true,
        maskedEmail,
        message: 'OTP sent to your email'
      })
    }

    // No 2FA, return success (let normal sign-in proceed)
    return NextResponse.json({
      twoFactorRequired: false,
      message: 'No 2FA required'
    })

  } catch (error) {
    console.error('[CHECK-2FA] ERROR:', error)
    // Return more specific error message for debugging
    const errorMessage = error instanceof Error ? error.message : 'Unknown error'
    console.error('[CHECK-2FA] Error message:', errorMessage)
    console.error('[CHECK-2FA] Error stack:', error instanceof Error ? error.stack : 'No stack')
    return NextResponse.json(
      { error: `An error occurred: ${errorMessage}` },
      { status: 500 }
    )
  }
}

function maskEmail(email: string): string {
  const [localPart, domain] = email.split('@')
  const [domainName, tld] = domain.split('.')

  const maskedLocal = localPart.length > 2
    ? localPart[0] + '***'
    : localPart[0] + '*'

  const maskedDomain = domainName.length > 2
    ? domainName[0] + '***'
    : domainName[0] + '*'

  return `${maskedLocal}@${maskedDomain}.${tld}`
}
