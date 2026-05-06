/**
 * Migration Script: Assign Existing Projects to Admin User
 *
 * This script assigns all projects without an owner to the admin user.
 * Run with: npx tsx scripts/assign-projects-to-admin.ts
 */

import { PrismaClient } from '../generated/client'

const prisma = new PrismaClient()

const ADMIN_EMAIL = 'islam.saadany@forefront.consulting'

async function main() {
  console.log('Starting project assignment migration...\n')

  // Find admin user
  const adminUser = await prisma.user.findUnique({
    where: { email: ADMIN_EMAIL },
    select: { id: true, email: true, name: true, role: true }
  })

  if (!adminUser) {
    console.error(`Admin user not found with email: ${ADMIN_EMAIL}`)
    process.exit(1)
  }

  console.log(`Found admin user:`)
  console.log(`  ID: ${adminUser.id}`)
  console.log(`  Name: ${adminUser.name}`)
  console.log(`  Email: ${adminUser.email}`)
  console.log(`  Role: ${adminUser.role}\n`)

  // Find all projects without an owner
  const orphanedProjects = await prisma.project.findMany({
    where: { ownerId: null },
    select: { id: true, name: true, createdAt: true }
  })

  console.log(`Found ${orphanedProjects.length} projects without an owner:\n`)

  if (orphanedProjects.length === 0) {
    console.log('No orphaned projects found. Nothing to do.')
    return
  }

  for (const project of orphanedProjects) {
    console.log(`  - ${project.name} (created: ${project.createdAt.toLocaleDateString()})`)
  }

  console.log('\nAssigning all orphaned projects to admin user...\n')

  // Update all orphaned projects to be owned by admin
  const result = await prisma.project.updateMany({
    where: { ownerId: null },
    data: { ownerId: adminUser.id }
  })

  console.log(`Successfully assigned ${result.count} projects to ${adminUser.email}`)

  // Verify the update
  const adminProjects = await prisma.project.findMany({
    where: { ownerId: adminUser.id },
    select: { id: true, name: true }
  })

  console.log(`\nAdmin now owns ${adminProjects.length} projects:`)
  for (const project of adminProjects) {
    console.log(`  - ${project.name}`)
  }

  console.log('\nMigration completed successfully!')
}

main()
  .catch((e) => {
    console.error('Migration failed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
