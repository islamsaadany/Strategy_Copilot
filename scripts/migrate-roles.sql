-- Migration script to convert old roles to new simplified roles
-- Run this BEFORE prisma db push with the new schema

-- ADMIN → SUPER_USER
UPDATE "User" SET role = 'SUPER_USER' WHERE role = 'ADMIN';

-- PLATFORM_ADMIN → SUPER_USER (admin-level access)
UPDATE "User" SET role = 'SUPER_USER' WHERE role = 'PLATFORM_ADMIN';

-- WORKSPACE_ADMIN → SUPER_USER (admin-level access for now)
UPDATE "User" SET role = 'SUPER_USER' WHERE role = 'WORKSPACE_ADMIN';

-- LEAD_CONSULTANT → PROJECT_LEAD
UPDATE "User" SET role = 'PROJECT_LEAD' WHERE role = 'LEAD_CONSULTANT';

-- SUPPORT_CONSULTANT → PROJECT_SUPPORT
UPDATE "User" SET role = 'PROJECT_SUPPORT' WHERE role = 'SUPPORT_CONSULTANT';
