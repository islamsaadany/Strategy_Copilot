#!/usr/bin/env node
/**
 * Vercel Build Script
 *
 * Replaces the inline build:vercel command with a proper script that:
 * 1. Runs data migrations (migrate-roles.mjs)
 * 2. Syncs Prisma schema to the database (prisma db push)
 * 3. Generates the Prisma client (prisma generate)
 * 4. Builds the Next.js app (next build)
 *
 * If any step fails, the build stops with a clear error message.
 * This prevents deploying an app whose Prisma client expects
 * columns/tables that don't exist in the database.
 */

import { execSync } from 'child_process'

const steps = [
  {
    name: 'Data Migration (migrate-roles)',
    command: 'node scripts/migrate-roles.mjs',
  },
  {
    name: 'Schema Sync (prisma db push)',
    command: 'npx prisma db push --accept-data-loss',
  },
  {
    name: 'Generate Prisma Client',
    command: 'npx prisma generate',
  },
  {
    name: 'Next.js Build',
    command: 'npx next build',
  },
]

console.log('='.repeat(60))
console.log('VERCEL BUILD - Strategy Formulation')
console.log('='.repeat(60))

// Check DATABASE_URL is available
if (!process.env.DATABASE_URL) {
  console.error('\n[BUILD FAILED] DATABASE_URL is not set.')
  console.error('Schema sync will fail without a database connection.')
  console.error('Check Vercel Environment Variables settings.\n')
  process.exit(1)
}
console.log('\n[OK] DATABASE_URL is set')

for (let i = 0; i < steps.length; i++) {
  const step = steps[i]
  console.log(`\n${'─'.repeat(60)}`)
  console.log(`Step ${i + 1}/${steps.length}: ${step.name}`)
  console.log(`Command: ${step.command}`)
  console.log('─'.repeat(60))

  try {
    execSync(step.command, {
      stdio: 'inherit',
      env: process.env,
    })
    console.log(`[OK] ${step.name} completed successfully`)
  } catch (error) {
    console.error(`\n${'!'.repeat(60)}`)
    console.error(`[BUILD FAILED] Step ${i + 1}: ${step.name}`)
    console.error(`Command: ${step.command}`)
    console.error(`Exit code: ${error.status}`)
    console.error('!'.repeat(60))

    if (step.name.includes('Schema Sync')) {
      console.error('\nThe Prisma schema could not be synced to the database.')
      console.error('This means the app would deploy with a client that expects')
      console.error('columns/tables that do not exist in the database.')
      console.error('\nPossible causes:')
      console.error('  - DATABASE_URL points to wrong database')
      console.error('  - Neon database is paused/unreachable')
      console.error('  - Schema has breaking changes that need manual intervention')
      console.error('\nTo fix: check Neon dashboard or run prisma db push locally.\n')
    }

    process.exit(1)
  }
}

console.log(`\n${'='.repeat(60)}`)
console.log('BUILD COMPLETED SUCCESSFULLY')
console.log('='.repeat(60))
console.log('')
