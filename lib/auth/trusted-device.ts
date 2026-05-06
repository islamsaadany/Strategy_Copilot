import { cookies } from 'next/headers'
import { randomBytes } from 'crypto'
import prisma from '@/lib/db/client'

const TRUSTED_DEVICE_COOKIE = 'trusted_device_token'
const TRUSTED_DEVICE_MAX_AGE = 30 * 24 * 60 * 60 // 30 days in seconds

/**
 * Generate a cryptographically secure random token
 */
export function generateDeviceToken(): string {
  return randomBytes(32).toString('hex')
}

/**
 * Parse user agent to get a friendly device name
 */
export function parseDeviceName(userAgent: string | null): string {
  if (!userAgent) return 'Unknown Device'

  // Detect browser
  let browser = 'Unknown Browser'
  if (userAgent.includes('Chrome') && !userAgent.includes('Edg')) {
    browser = 'Chrome'
  } else if (userAgent.includes('Firefox')) {
    browser = 'Firefox'
  } else if (userAgent.includes('Safari') && !userAgent.includes('Chrome')) {
    browser = 'Safari'
  } else if (userAgent.includes('Edg')) {
    browser = 'Edge'
  } else if (userAgent.includes('Opera') || userAgent.includes('OPR')) {
    browser = 'Opera'
  }

  // Detect OS
  let os = 'Unknown OS'
  if (userAgent.includes('Windows')) {
    os = 'Windows'
  } else if (userAgent.includes('Mac OS')) {
    os = 'macOS'
  } else if (userAgent.includes('Linux')) {
    os = 'Linux'
  } else if (userAgent.includes('Android')) {
    os = 'Android'
  } else if (userAgent.includes('iPhone') || userAgent.includes('iPad')) {
    os = 'iOS'
  }

  return `${browser} on ${os}`
}

/**
 * Get the trusted device token from cookies
 */
export async function getTrustedDeviceToken(): Promise<string | null> {
  const cookieStore = await cookies()
  return cookieStore.get(TRUSTED_DEVICE_COOKIE)?.value || null
}

/**
 * Set the trusted device cookie
 */
export async function setTrustedDeviceCookie(token: string): Promise<void> {
  const cookieStore = await cookies()
  cookieStore.set(TRUSTED_DEVICE_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: TRUSTED_DEVICE_MAX_AGE,
    path: '/',
  })
}

/**
 * Clear the trusted device cookie
 */
export async function clearTrustedDeviceCookie(): Promise<void> {
  const cookieStore = await cookies()
  cookieStore.delete(TRUSTED_DEVICE_COOKIE)
}

/**
 * Validate a trusted device token for a user
 * Returns true if the device is trusted and not expired
 */
export async function validateTrustedDevice(
  userId: string,
  token: string
): Promise<boolean> {
  try {
    const device = await prisma.trustedDevice.findFirst({
      where: {
        userId,
        token,
        expiresAt: { gt: new Date() }, // Not expired
      },
    })

    if (device) {
      // Update last used time
      await prisma.trustedDevice.update({
        where: { id: device.id },
        data: { lastUsedAt: new Date() },
      })
      return true
    }

    return false
  } catch (error) {
    console.error('Error validating trusted device:', error)
    return false
  }
}

/**
 * Create a new trusted device for a user
 * Returns token if successful, null if table doesn't exist yet
 */
export async function createTrustedDevice(
  userId: string,
  userAgent: string | null,
  ipAddress: string | null
): Promise<string | null> {
  try {
    const token = generateDeviceToken()
    const deviceName = parseDeviceName(userAgent)
    const expiresAt = new Date(Date.now() + TRUSTED_DEVICE_MAX_AGE * 1000)

    await prisma.trustedDevice.create({
      data: {
        userId,
        token,
        deviceName,
        userAgent,
        ipAddress,
        expiresAt,
      },
    })

    return token
  } catch (error) {
    // TrustedDevice table doesn't exist yet - migration hasn't run
    console.error('Failed to create trusted device (table may not exist):', error)
    return null
  }
}

/**
 * Clean up expired trusted devices (can be called periodically)
 */
export async function cleanupExpiredDevices(): Promise<number> {
  const result = await prisma.trustedDevice.deleteMany({
    where: {
      expiresAt: { lt: new Date() },
    },
  })
  return result.count
}
