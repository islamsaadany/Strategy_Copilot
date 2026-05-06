#!/usr/bin/env node
/**
 * Migration script for Workspace Enhancement Feature
 *
 * This script performs the following migrations:
 * 1. Migrates existing 'role' values to new 'platformRole' field
 * 2. Creates "Forefront Workspace" for existing data
 * 3. Adds all existing users to the workspace with appropriate roles
 * 4. Migrates all existing projects to the workspace
 * 5. Creates initial PlatformSettings record
 *
 * IDEMPOTENT: Safe to run multiple times - will skip if already migrated
 */

import { neon } from '@neondatabase/serverless'
import { randomUUID } from 'crypto'

// Configuration
const FOREFRONT_WORKSPACE_NAME = 'Forefront Workspace'
const FOREFRONT_WORKSPACE_DESCRIPTION = 'Default workspace for Forefront Consulting strategic planning projects'

async function migrateToWorkspaces() {
  const databaseUrl = process.env.DATABASE_URL

  if (!databaseUrl) {
    console.error('DATABASE_URL environment variable is not set')
    process.exit(1)
  }

  console.log('🚀 Starting Workspace Enhancement Migration...')
  console.log('=' .repeat(60))

  const sql = neon(databaseUrl)

  try {
    // ============================================
    // STEP 1: Check if migration is needed
    // ============================================
    console.log('\n📋 Step 1: Checking migration status...')

    // Check if PlatformRole column exists
    const platformRoleExists = await sql`
      SELECT column_name
      FROM information_schema.columns
      WHERE table_name = 'User' AND column_name = 'platformRole'
    `

    // Check if Workspace table exists
    const workspaceTableExists = await sql`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_name = 'Workspace'
    `

    // Check if Forefront Workspace already exists
    let forefrontWorkspace = null
    if (workspaceTableExists.length > 0) {
      const existingWorkspace = await sql`
        SELECT id, name FROM "Workspace" WHERE name = ${FOREFRONT_WORKSPACE_NAME} LIMIT 1
      `
      if (existingWorkspace.length > 0) {
        forefrontWorkspace = existingWorkspace[0]
        console.log(`  ✅ Forefront Workspace already exists: ${forefrontWorkspace.id}`)
      }
    }

    // ============================================
    // STEP 2: Migrate platformRole values
    // ============================================
    console.log('\n📋 Step 2: Migrating platform roles...')

    if (platformRoleExists.length > 0) {
      // Check current platformRole distribution
      const platformRoleCounts = await sql`
        SELECT "platformRole", COUNT(*) as count
        FROM "User"
        GROUP BY "platformRole"
      `
      console.log('  Current platformRole distribution:', platformRoleCounts)

      // Check if we have any NULL platformRole values that need migration
      const nullPlatformRoles = await sql`
        SELECT COUNT(*) as count FROM "User" WHERE "platformRole" IS NULL
      `

      if (nullPlatformRoles[0].count > 0) {
        console.log(`  Found ${nullPlatformRoles[0].count} users with NULL platformRole, migrating...`)

        // Check if we have the legacy 'role' column to migrate from
        const legacyRoleExists = await sql`
          SELECT column_name
          FROM information_schema.columns
          WHERE table_name = 'User' AND column_name = 'role'
        `

        if (legacyRoleExists.length > 0) {
          // Migrate SUPER_USER role to SUPER_USER platformRole
          await sql`
            UPDATE "User"
            SET "platformRole" = 'SUPER_USER'
            WHERE "platformRole" IS NULL AND role = 'SUPER_USER'
          `
          console.log('  ✅ Migrated SUPER_USER roles')

          // Migrate all other roles to USER platformRole
          await sql`
            UPDATE "User"
            SET "platformRole" = 'USER'
            WHERE "platformRole" IS NULL
          `
          console.log('  ✅ Migrated remaining users to USER platformRole')
        } else {
          // No legacy role column, just set all to USER
          await sql`
            UPDATE "User"
            SET "platformRole" = 'USER'
            WHERE "platformRole" IS NULL
          `
          console.log('  ✅ Set all NULL platformRoles to USER')
        }
      } else {
        console.log('  ✅ All users already have platformRole set')
      }
    } else {
      console.log('  ⏭️ platformRole column does not exist yet - will be created by Prisma')
    }

    // ============================================
    // STEP 3: Create Forefront Workspace
    // ============================================
    console.log('\n📋 Step 3: Creating Forefront Workspace...')

    if (workspaceTableExists.length === 0) {
      console.log('  ⏭️ Workspace table does not exist yet - will be created by Prisma')
      console.log('  ⏭️ Skipping workspace creation - run migration again after schema update')
      return
    }

    if (!forefrontWorkspace) {
      // Find a super user to be the creator
      let creatorId = null

      // First try to find by platformRole
      const superUsers = await sql`
        SELECT id, email FROM "User"
        WHERE "platformRole" = 'SUPER_USER'
        ORDER BY "createdAt" ASC
        LIMIT 1
      `

      if (superUsers.length > 0) {
        creatorId = superUsers[0].id
        console.log(`  Found super user: ${superUsers[0].email}`)
      } else {
        // Fallback: try legacy role column
        const legacySuperUsers = await sql`
          SELECT id, email FROM "User"
          WHERE role = 'SUPER_USER'
          ORDER BY "createdAt" ASC
          LIMIT 1
        `
        if (legacySuperUsers.length > 0) {
          creatorId = legacySuperUsers[0].id
          console.log(`  Found super user (legacy): ${legacySuperUsers[0].email}`)
        } else {
          // Last resort: first user created
          const firstUser = await sql`
            SELECT id, email FROM "User"
            ORDER BY "createdAt" ASC
            LIMIT 1
          `
          if (firstUser.length > 0) {
            creatorId = firstUser[0].id
            console.log(`  Using first user as creator: ${firstUser[0].email}`)
          }
        }
      }

      if (!creatorId) {
        console.log('  ⚠️ No users found - skipping workspace creation')
        return
      }

      // Create the workspace
      const workspaceId = randomUUID()
      await sql`
        INSERT INTO "Workspace" (id, name, description, "createdById", "createdAt", "updatedAt")
        VALUES (${workspaceId}, ${FOREFRONT_WORKSPACE_NAME}, ${FOREFRONT_WORKSPACE_DESCRIPTION}, ${creatorId}, NOW(), NOW())
      `
      forefrontWorkspace = { id: workspaceId, name: FOREFRONT_WORKSPACE_NAME }
      console.log(`  ✅ Created Forefront Workspace: ${workspaceId}`)

      // Make creator the workspace admin
      await sql`
        INSERT INTO "WorkspaceMember" (id, "workspaceId", "userId", role, "joinedAt")
        VALUES (${randomUUID()}, ${workspaceId}, ${creatorId}, 'WORKSPACE_ADMIN', NOW())
        ON CONFLICT ("workspaceId", "userId") DO NOTHING
      `
      console.log(`  ✅ Added creator as WORKSPACE_ADMIN`)
    }

    // ============================================
    // STEP 4: Add all users to workspace
    // ============================================
    console.log('\n📋 Step 4: Adding users to Forefront Workspace...')

    // Get all users not already in the workspace
    const usersNotInWorkspace = await sql`
      SELECT u.id, u.email, u."platformRole"
      FROM "User" u
      LEFT JOIN "WorkspaceMember" wm ON u.id = wm."userId" AND wm."workspaceId" = ${forefrontWorkspace.id}
      WHERE wm.id IS NULL
    `

    console.log(`  Found ${usersNotInWorkspace.length} users to add to workspace`)

    for (const user of usersNotInWorkspace) {
      // Determine workspace role based on platform role or project ownership
      let workspaceRole = 'PROJECT_LEAD' // Default

      // Check if user owns any projects
      const ownedProjects = await sql`
        SELECT COUNT(*) as count FROM "Project" WHERE "ownerId" = ${user.id}
      `
      if (ownedProjects[0].count > 0) {
        workspaceRole = 'PROJECT_LEAD'
      }

      // Add to workspace
      await sql`
        INSERT INTO "WorkspaceMember" (id, "workspaceId", "userId", role, "joinedAt")
        VALUES (${randomUUID()}, ${forefrontWorkspace.id}, ${user.id}, ${workspaceRole}, NOW())
        ON CONFLICT ("workspaceId", "userId") DO NOTHING
      `
    }
    console.log(`  ✅ Added ${usersNotInWorkspace.length} users as PROJECT_LEAD`)

    // ============================================
    // STEP 5: Migrate projects to workspace
    // ============================================
    console.log('\n📋 Step 5: Migrating projects to Forefront Workspace...')

    // Check if workspaceId column exists on Project
    const projectWorkspaceIdExists = await sql`
      SELECT column_name
      FROM information_schema.columns
      WHERE table_name = 'Project' AND column_name = 'workspaceId'
    `

    if (projectWorkspaceIdExists.length > 0) {
      // Update all projects without a workspace
      const result = await sql`
        UPDATE "Project"
        SET "workspaceId" = ${forefrontWorkspace.id}
        WHERE "workspaceId" IS NULL
      `
      console.log(`  ✅ Migrated projects to Forefront Workspace`)
    } else {
      console.log('  ⏭️ workspaceId column does not exist on Project yet')
    }

    // ============================================
    // STEP 6: Set default workspace for users
    // ============================================
    console.log('\n📋 Step 6: Setting default workspace for users...')

    const defaultWorkspaceIdExists = await sql`
      SELECT column_name
      FROM information_schema.columns
      WHERE table_name = 'User' AND column_name = 'defaultWorkspaceId'
    `

    if (defaultWorkspaceIdExists.length > 0) {
      await sql`
        UPDATE "User"
        SET "defaultWorkspaceId" = ${forefrontWorkspace.id}
        WHERE "defaultWorkspaceId" IS NULL
      `
      console.log(`  ✅ Set default workspace for all users`)
    } else {
      console.log('  ⏭️ defaultWorkspaceId column does not exist yet')
    }

    // ============================================
    // STEP 7: Create PlatformSettings
    // ============================================
    console.log('\n📋 Step 7: Creating PlatformSettings...')

    const platformSettingsExists = await sql`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_name = 'PlatformSettings'
    `

    if (platformSettingsExists.length > 0) {
      // Check if settings record exists
      const existingSettings = await sql`
        SELECT id FROM "PlatformSettings" WHERE id = 'platform' LIMIT 1
      `

      if (existingSettings.length === 0) {
        await sql`
          INSERT INTO "PlatformSettings" (
            id,
            "maxWorkspacesPerUser",
            "maxMembersPerWorkspace",
            "maxProjectsPerWorkspace",
            "requireAdminApproval",
            "autoApproveDomains",
            "defaultAIModel",
            "cacheDurationHrs",
            "maxTokens",
            "createdAt",
            "updatedAt"
          )
          VALUES (
            'platform',
            2,
            0,
            0,
            true,
            ARRAY[]::text[],
            'gemini-2.5-flash',
            24,
            4096,
            NOW(),
            NOW()
          )
        `
        console.log('  ✅ Created PlatformSettings record')
      } else {
        console.log('  ✅ PlatformSettings already exists')
      }
    } else {
      console.log('  ⏭️ PlatformSettings table does not exist yet')
    }

    // ============================================
    // FINAL: Print summary
    // ============================================
    console.log('\n' + '=' .repeat(60))
    console.log('✅ Workspace Enhancement Migration completed successfully!')
    console.log('=' .repeat(60))

    // Print final counts
    const workspaceCount = await sql`SELECT COUNT(*) as count FROM "Workspace"`
    const memberCount = await sql`SELECT COUNT(*) as count FROM "WorkspaceMember"`

    console.log(`\n📊 Final Statistics:`)
    console.log(`  Workspaces: ${workspaceCount[0].count}`)
    console.log(`  Workspace Members: ${memberCount[0].count}`)

  } catch (error) {
    console.error('\n❌ Migration failed:', error)
    console.error('Stack:', error.stack)
    process.exit(1)
  }
}

migrateToWorkspaces()
