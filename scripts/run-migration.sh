#!/bin/bash
# Workspace Enhancement Migration Script
# Run this locally with your DATABASE_URL

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${YELLOW}=== Workspace Enhancement Migration ===${NC}"
echo ""

# Check if DATABASE_URL is set
if [ -z "$DATABASE_URL" ]; then
    echo -e "${RED}ERROR: DATABASE_URL environment variable is not set${NC}"
    echo ""
    echo "Please run:"
    echo "  export DATABASE_URL='postgresql://neondb_owner:xxx@ep-xxx.neon.tech/neondb?sslmode=require'"
    echo "  export DIRECT_URL='postgresql://neondb_owner:xxx@ep-xxx.neon.tech/neondb?sslmode=require'"
    echo ""
    exit 1
fi

# Check if DIRECT_URL is set
if [ -z "$DIRECT_URL" ]; then
    echo -e "${YELLOW}WARNING: DIRECT_URL not set, using DATABASE_URL for both${NC}"
    export DIRECT_URL="$DATABASE_URL"
fi

echo "Step 1: Checking database connection..."
npx prisma db execute --stdin <<< "SELECT COUNT(*) FROM \"User\";" > /dev/null 2>&1
if [ $? -ne 0 ]; then
    echo -e "${RED}ERROR: Cannot connect to database${NC}"
    echo "Please check your DATABASE_URL and try again"
    exit 1
fi
echo -e "${GREEN}✓ Database connection successful${NC}"

echo ""
echo "Step 2: Pushing schema changes..."
echo "  This will add new tables: Workspace, WorkspaceMember, WorkspaceInvitation, PlatformSettings"
echo "  This will add new columns to User and Project tables"
echo ""
read -p "Continue? (y/n) " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "Aborted"
    exit 1
fi

npx prisma db push --accept-data-loss=false
if [ $? -ne 0 ]; then
    echo -e "${RED}ERROR: Schema push failed${NC}"
    exit 1
fi
echo -e "${GREEN}✓ Schema pushed successfully${NC}"

echo ""
echo "Step 3: Running migration script..."
echo "  This will create 'Forefront Workspace' and migrate existing data"
echo ""
read -p "Continue? (y/n) " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "Aborted"
    exit 1
fi

node scripts/migrate-roles.mjs
if [ $? -ne 0 ]; then
    echo -e "${RED}ERROR: Migration script failed${NC}"
    exit 1
fi

echo ""
echo -e "${GREEN}=== Migration Complete ===${NC}"
echo ""
echo "Next steps:"
echo "  1. Log out and log back in to refresh your session"
echo "  2. You should now see 'Forefront Workspace' with all your projects"
