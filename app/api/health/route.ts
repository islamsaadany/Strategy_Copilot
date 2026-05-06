import { NextResponse } from 'next/server'
import prisma from '@/lib/db/client'
import { auth } from '@/lib/auth/auth'

/**
 * GET /api/health
 * Enhanced health check endpoint that tests:
 * 1. Basic API route functionality
 * 2. Database connectivity (Prisma → Neon)
 * 3. Auth configuration (NextAuth secret)
 * 4. Schema validity
 *
 * Returns diagnostic information to help debug 500 errors.
 */
export async function GET() {
  const checks: Record<string, { status: 'ok' | 'error'; message: string; ms?: number }> = {}

  // Check 1: Basic API
  checks.api = { status: 'ok', message: 'API route responding' }

  // Check 2: Auth configuration
  try {
    const start = Date.now()
    const session = await auth()
    const ms = Date.now() - start
    checks.auth = {
      status: 'ok',
      message: session?.user ? `Authenticated as ${session.user.email}` : 'No session (unauthenticated request)',
      ms,
    }
  } catch (error) {
    checks.auth = {
      status: 'error',
      message: `Auth failed: ${error instanceof Error ? `${error.name}: ${error.message}` : String(error)}`,
    }
  }

  // Check 3: Database connectivity
  try {
    const start = Date.now()
    await prisma.$queryRaw`SELECT 1 as ok`
    const ms = Date.now() - start
    checks.database = { status: 'ok', message: 'Database connected', ms }
  } catch (error) {
    checks.database = {
      status: 'error',
      message: `Database failed: ${error instanceof Error ? `${error.name}: ${error.message}` : String(error)}`,
    }
  }

  // Check 4: Schema validity (test Workspace table)
  try {
    const start = Date.now()
    const count = await prisma.workspace.count()
    const ms = Date.now() - start
    checks.schema = { status: 'ok', message: `Schema valid (${count} workspaces)`, ms }
  } catch (error) {
    checks.schema = {
      status: 'error',
      message: `Schema check failed: ${error instanceof Error ? `${error.name}: ${error.message}` : String(error)}`,
    }
  }

  // Check 5: Environment variables
  const hasDbUrl = !!process.env.DATABASE_URL
  const hasAuthSecret = !!(process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET)
  checks.env = {
    status: hasDbUrl && hasAuthSecret ? 'ok' : 'error',
    message: [
      hasDbUrl ? 'DATABASE_URL: set' : 'DATABASE_URL: MISSING',
      hasAuthSecret ? 'AUTH_SECRET: set' : 'AUTH_SECRET: MISSING',
    ].join(', '),
  }

  const allOk = Object.values(checks).every(c => c.status === 'ok')

  return NextResponse.json(
    {
      status: allOk ? 'healthy' : 'degraded',
      checks,
      timestamp: new Date().toISOString(),
      service: 'Strategic Planning API',
      environment: process.env.NODE_ENV,
      version: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) || 'local',
    },
    { status: allOk ? 200 : 503 }
  )
}
