import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db/client'
import { sendErrorReportNotification } from '@/lib/auth/email'
import { UserRole } from '@/generated/client'

// Rate limiting: Track reports per email (in-memory for simplicity)
const reportTracker = new Map<string, { count: number; resetTime: number }>()
const RATE_LIMIT = 3 // Max 3 reports per hour
const RATE_WINDOW = 60 * 60 * 1000 // 1 hour in ms

function isRateLimited(identifier: string): boolean {
  const now = Date.now()
  const tracker = reportTracker.get(identifier)

  if (!tracker || now > tracker.resetTime) {
    reportTracker.set(identifier, { count: 1, resetTime: now + RATE_WINDOW })
    return false
  }

  if (tracker.count >= RATE_LIMIT) {
    return true
  }

  tracker.count++
  return false
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { errorCode, errorMessage, userEmail, page, action, userDescription } = body

    if (!errorCode || !page || !action) {
      return NextResponse.json(
        { error: 'Missing required fields: errorCode, page, action' },
        { status: 400 }
      )
    }

    // Rate limit by IP or email
    const identifier = userEmail || request.headers.get('x-forwarded-for') || 'anonymous'
    if (isRateLimited(identifier)) {
      return NextResponse.json(
        {
          success: true,
          message: 'Report already sent. Our team has been notified.',
          rateLimited: true
        },
        { status: 200 } // Return 200 to not confuse the user
      )
    }

    // Get all SUPER_USER admins
    const superUsers = await prisma.user.findMany({
      where: {
        role: UserRole.SUPER_USER,
        emailVerified: { not: null },
      },
      select: {
        email: true,
      },
    })

    if (superUsers.length === 0) {
      console.error('No super users found to receive error report')
      // Still return success to user - we don't want them to know about internal issues
      return NextResponse.json({
        success: true,
        message: 'Report received. Thank you for letting us know.',
      })
    }

    // Send email to all super users
    const timestamp = new Date().toISOString()
    const errorDetails = {
      errorCode,
      errorMessage: errorMessage || 'No message provided',
      userEmail,
      page,
      action,
      timestamp,
      userDescription,
    }

    const emailPromises = superUsers.map((admin) =>
      sendErrorReportNotification(admin.email, errorDetails)
    )

    await Promise.allSettled(emailPromises)

    // Log the error report for internal tracking
    console.log('[ERROR_REPORT]', JSON.stringify(errorDetails))

    return NextResponse.json({
      success: true,
      message: 'Report received. Thank you for letting us know.',
    })
  } catch (error) {
    console.error('Error processing error report:', error)
    // Return success anyway - we don't want to show users another error
    return NextResponse.json({
      success: true,
      message: 'Report received. Thank you for letting us know.',
    })
  }
}
