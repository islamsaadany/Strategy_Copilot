import { createHash } from 'crypto'
import prisma from '@/lib/db/client'

const DEFAULT_CACHE_DURATION_HOURS = 24

/**
 * Generate a SHA-256 hash of the input for cache key
 */
export function generateInputHash(endpoint: string, input: unknown): string {
  const content = JSON.stringify({ endpoint, input })
  return createHash('sha256').update(content).digest('hex')
}

/**
 * Get cached AI response if available and not expired
 */
export async function getCachedResponse<T>(
  endpoint: string,
  input: unknown,
  projectId?: string
): Promise<T | null> {
  try {
    const inputHash = generateInputHash(endpoint, input)

    const cached = await prisma.aIResponseCache.findUnique({
      where: { inputHash },
    })

    if (!cached) {
      return null
    }

    // Check if expired
    if (new Date() > cached.expiresAt) {
      // Clean up expired entry
      await prisma.aIResponseCache.delete({
        where: { inputHash },
      }).catch(() => {}) // Ignore deletion errors
      return null
    }

    console.log(`[Cache HIT] ${endpoint} - returning cached response`)
    return cached.response as T
  } catch (error) {
    console.error('[Cache] Error getting cached response:', error)
    return null
  }
}

/**
 * Store AI response in cache
 */
export async function setCachedResponse(
  endpoint: string,
  input: unknown,
  response: unknown,
  projectId?: string,
  cacheDurationHours: number = DEFAULT_CACHE_DURATION_HOURS
): Promise<void> {
  try {
    const inputHash = generateInputHash(endpoint, input)
    const expiresAt = new Date(Date.now() + cacheDurationHours * 60 * 60 * 1000)

    await prisma.aIResponseCache.upsert({
      where: { inputHash },
      update: {
        response: response as any,
        expiresAt,
      },
      create: {
        inputHash,
        endpoint,
        projectId,
        response: response as any,
        expiresAt,
      },
    })

    console.log(`[Cache SET] ${endpoint} - cached for ${cacheDurationHours}h`)
  } catch (error) {
    console.error('[Cache] Error setting cached response:', error)
    // Don't throw - caching failure shouldn't break the request
  }
}

/**
 * Invalidate cache for a specific project and endpoint
 */
export async function invalidateCache(
  endpoint?: string,
  projectId?: string
): Promise<void> {
  try {
    const where: any = {}
    if (endpoint) where.endpoint = endpoint
    if (projectId) where.projectId = projectId

    if (Object.keys(where).length > 0) {
      await prisma.aIResponseCache.deleteMany({ where })
      console.log(`[Cache INVALIDATE] endpoint=${endpoint}, projectId=${projectId}`)
    }
  } catch (error) {
    console.error('[Cache] Error invalidating cache:', error)
  }
}

/**
 * Clean up all expired cache entries
 */
export async function cleanupExpiredCache(): Promise<number> {
  try {
    const result = await prisma.aIResponseCache.deleteMany({
      where: {
        expiresAt: {
          lt: new Date(),
        },
      },
    })
    console.log(`[Cache CLEANUP] Removed ${result.count} expired entries`)
    return result.count
  } catch (error) {
    console.error('[Cache] Error cleaning up expired cache:', error)
    return 0
  }
}
