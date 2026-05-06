-- Convert any remaining PENDING_APPROVAL users to VERIFIED
-- This migration safely removes the PENDING_APPROVAL enum value

-- Step 1: Update all users with PENDING_APPROVAL status to VERIFIED
UPDATE "User" SET status = 'VERIFIED' WHERE status = 'PENDING_APPROVAL';

-- Step 2: Check if there are any remaining PENDING_APPROVAL users (should be 0)
-- SELECT COUNT(*) FROM "User" WHERE status = 'PENDING_APPROVAL';
