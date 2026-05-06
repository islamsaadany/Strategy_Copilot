import { PrismaClient } from '../../generated/client'

/**
 * Prisma Client configured for Neon Serverless on Vercel
 *
 * Key settings:
 * - Singleton pattern prevents multiple instances in dev (hot reload)
 * - In production (Vercel serverless), each cold start creates one instance
 * - datasourceUrl can append connection params if needed
 */
const prismaClientSingleton = () => {
  const databaseUrl = process.env.DATABASE_URL || ''

  // If no DATABASE_URL, create client without custom datasource (will use schema default)
  if (!databaseUrl) {
    return new PrismaClient({
      log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
    })
  }

  // Append connection pool params for Neon serverless if not already present
  // - connection_limit=1: Each serverless function should only hold 1 connection
  // - pool_timeout=10: Wait up to 10s for a connection from the pool
  // - connect_timeout=15: Allow 15s for initial connection (handles Neon cold starts)
  try {
    const url = new URL(databaseUrl)
    if (!url.searchParams.has('connection_limit')) {
      url.searchParams.set('connection_limit', '1')
    }
    if (!url.searchParams.has('pool_timeout')) {
      url.searchParams.set('pool_timeout', '10')
    }
    if (!url.searchParams.has('connect_timeout')) {
      url.searchParams.set('connect_timeout', '15')
    }

    return new PrismaClient({
      log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
      datasourceUrl: url.toString(),
    })
  } catch {
    // If URL parsing fails, use the raw DATABASE_URL as-is
    return new PrismaClient({
      log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
      datasourceUrl: databaseUrl,
    })
  }
}

type PrismaClientSingleton = ReturnType<typeof prismaClientSingleton>

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClientSingleton | undefined
}

export const prisma = globalForPrisma.prisma ?? prismaClientSingleton()

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma
}

/**
 * Retry wrapper for Prisma operations that may fail due to Neon cold starts.
 *
 * Neon serverless pauses compute after inactivity. The first connection after
 * a pause can fail with a timeout or connection error. This wrapper retries
 * the operation once after a short delay, which is usually enough for Neon
 * to wake up.
 *
 * Usage:
 *   const workspaces = await withRetry(() => prisma.workspace.findMany({...}))
 */
export async function withRetry<T>(
  fn: () => Promise<T>,
  maxRetries = 2,
  baseDelay = 1000
): Promise<T> {
  let lastError: unknown
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn()
    } catch (error: unknown) {
      lastError = error
      const isRetryable = isTransientError(error)

      if (!isRetryable || attempt === maxRetries) {
        throw error
      }

      // Exponential backoff: 1s, 2s
      const delay = baseDelay * Math.pow(2, attempt)
      console.warn(
        `[Prisma] Transient error on attempt ${attempt + 1}/${maxRetries + 1}, retrying in ${delay}ms:`,
        error instanceof Error ? error.message : error
      )
      await new Promise(resolve => setTimeout(resolve, delay))
    }
  }
  throw lastError
}

/**
 * Check if a Prisma error is transient (connection/timeout related)
 * and worth retrying.
 */
function isTransientError(error: unknown): boolean {
  if (!(error instanceof Error)) return false

  const msg = error.message.toLowerCase()
  const name = error.name

  // Prisma connection/init errors are always retryable
  if (name === 'PrismaClientInitializationError') return true

  // Known request errors that are connection-related
  if (name === 'PrismaClientKnownRequestError') {
    // P1001: Can't reach database server
    // P1002: Database server timeout
    // P1008: Operations timed out
    // P1017: Server closed the connection
    const prismaError = error as { code?: string }
    if (['P1001', 'P1002', 'P1008', 'P1017'].includes(prismaError.code || '')) {
      return true
    }
  }

  // Connection-related error messages
  const retryablePatterns = [
    'connect', 'econnrefused', 'econnreset', 'timeout',
    'pool', 'enotfound', 'socket', 'network', 'terminated',
    'connection', 'closed the connection', 'server closed',
    'prepared statement', 'too many clients'
  ]

  return retryablePatterns.some(pattern => msg.includes(pattern))
}

// Default export for convenience
export default prisma
