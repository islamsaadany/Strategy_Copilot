/**
 * Setup Admin User Script
 *
 * This script creates the initial admin user and migrates existing projects.
 *
 * Usage:
 *   npx tsx scripts/setup-admin.ts
 *
 * Environment variables required:
 *   - DATABASE_URL: Prisma database connection string
 *   - DIRECT_URL: Direct database connection string
 */

import { PrismaClient } from '../generated/client'
import { hashPassword } from '../lib/auth/password'

const prisma = new PrismaClient()

const ADMIN_EMAIL = 'Islam.saadany@forefront.consulting'
const ADMIN_NAME = 'Islam Saadany'
const TEMP_PASSWORD = 'ForefrontAdmin2026!' // User will be required to change this

async function main() {
  console.log('🚀 Starting admin setup...\n')

  // Check if admin already exists
  const existingAdmin = await prisma.user.findUnique({
    where: { email: ADMIN_EMAIL.toLowerCase() },
  })

  if (existingAdmin) {
    console.log('⚠️  Admin user already exists:', ADMIN_EMAIL)

    // Update to ensure admin role and active status
    if (existingAdmin.role !== 'SUPER_USER' || existingAdmin.status !== 'ACTIVE') {
      await prisma.user.update({
        where: { id: existingAdmin.id },
        data: {
          role: 'SUPER_USER',
          status: 'ACTIVE',
          emailVerified: existingAdmin.emailVerified || new Date(),
        },
      })
      console.log('✅ Updated existing user to ADMIN role and ACTIVE status')
    }
  } else {
    // Create admin user
    const passwordHash = await hashPassword(TEMP_PASSWORD)

    const admin = await prisma.user.create({
      data: {
        email: ADMIN_EMAIL.toLowerCase(),
        name: ADMIN_NAME,
        passwordHash,
        role: 'SUPER_USER',
        status: 'ACTIVE',
        emailVerified: new Date(),
        mustChangePassword: true, // Force password change on first login
      },
    })

    console.log('✅ Created admin user:')
    console.log(`   Email: ${admin.email}`)
    console.log(`   Name: ${admin.name}`)
    console.log(`   Temp Password: ${TEMP_PASSWORD}`)
    console.log('   ⚠️  User will be required to change password on first login\n')
  }

  // Get the admin user
  const admin = await prisma.user.findUnique({
    where: { email: ADMIN_EMAIL.toLowerCase() },
  })

  if (!admin) {
    throw new Error('Failed to find or create admin user')
  }

  // Migrate existing projects to admin
  const projectsWithoutOwner = await prisma.project.findMany({
    where: { ownerId: null },
  })

  if (projectsWithoutOwner.length > 0) {
    console.log(`📦 Found ${projectsWithoutOwner.length} project(s) without owner\n`)

    for (const project of projectsWithoutOwner) {
      // Update project owner
      await prisma.project.update({
        where: { id: project.id },
        data: { ownerId: admin.id },
      })

      // Create ProjectMember record for owner
      const existingMember = await prisma.projectMember.findUnique({
        where: {
          projectId_userId: {
            projectId: project.id,
            userId: admin.id,
          },
        },
      })

      if (!existingMember) {
        await prisma.projectMember.create({
          data: {
            projectId: project.id,
            userId: admin.id,
            role: 'OWNER',
          },
        })
      }

      console.log(`   ✅ Assigned project "${project.name}" to admin`)
    }

    console.log('')
  } else {
    console.log('📦 No projects without owner found\n')
  }

  // Summary
  const stats = {
    totalUsers: await prisma.user.count(),
    totalProjects: await prisma.project.count(),
    adminProjects: await prisma.project.count({ where: { ownerId: admin.id } }),
  }

  console.log('📊 Summary:')
  console.log(`   Total Users: ${stats.totalUsers}`)
  console.log(`   Total Projects: ${stats.totalProjects}`)
  console.log(`   Admin's Projects: ${stats.adminProjects}`)
  console.log('')
  console.log('✨ Setup complete!')
  console.log('')
  console.log('Next steps:')
  console.log('1. Run database migration: npx prisma migrate deploy')
  console.log('2. Start the app: npm run dev')
  console.log(`3. Login with: ${ADMIN_EMAIL}`)
  console.log('4. Change your password on first login')
}

main()
  .catch((e) => {
    console.error('❌ Error during setup:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
