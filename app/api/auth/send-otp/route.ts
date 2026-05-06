import { NextResponse } from 'next/server'
import prisma from '@/lib/db/client'
import { sendEmail } from '@/lib/auth/email'

// Generate a random 6-digit OTP
function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString()
}

export async function POST(request: Request) {
  try {
    const { email } = await request.json()

    if (!email) {
      return NextResponse.json(
        { error: 'Email is required' },
        { status: 400 }
      )
    }

    // Find the user (normalize email to lowercase)
    const normalizedEmail = email.toLowerCase()

    // First, get user without twoFactorEnabled (in case column doesn't exist)
    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true, email: true, firstName: true }
    })

    if (!user) {
      // Don't reveal whether user exists
      return NextResponse.json({ success: true, message: 'If the account exists, an OTP has been sent' })
    }

    // Check if 2FA is enabled (with graceful fallback if column doesn't exist)
    let twoFactorEnabled = false
    try {
      const userWith2FA = await prisma.user.findUnique({
        where: { id: user.id },
        select: { twoFactorEnabled: true }
      })
      twoFactorEnabled = userWith2FA?.twoFactorEnabled ?? false
    } catch {
      // Column doesn't exist yet - treat as 2FA disabled
      console.log('[SEND-OTP] twoFactorEnabled column not available, treating as disabled')
      twoFactorEnabled = false
    }

    if (!twoFactorEnabled) {
      return NextResponse.json(
        { twoFactorRequired: false, message: '2FA is not enabled for this account' }
      )
    }

    // Delete any existing OTPs for this user
    await prisma.twoFactorOTP.deleteMany({
      where: { userId: user.id }
    })

    // Generate new OTP
    const otpCode = generateOTP()
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000) // 10 minutes

    // Store OTP in database
    await prisma.twoFactorOTP.create({
      data: {
        userId: user.id,
        code: otpCode,
        expiresAt,
      }
    })

    // Send OTP via email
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
                Someone may have entered your email address by mistake.
              </div>

              <p>For security, this code will expire in 10 minutes.</p>
            </div>
            <div class="footer">
              <p>© 2026 Forefront Consulting. All rights reserved.</p>
              <p>This is an automated message, please do not reply.</p>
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

    // Return masked email for display
    const maskedEmail = maskEmail(user.email)

    return NextResponse.json({
      success: true,
      twoFactorRequired: true,
      maskedEmail,
      message: 'OTP sent successfully'
    })

  } catch (error) {
    console.error('Send OTP error:', error)
    return NextResponse.json(
      { error: 'Failed to send OTP' },
      { status: 500 }
    )
  }
}

// Mask email for display (e.g., j***@e***.com)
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
