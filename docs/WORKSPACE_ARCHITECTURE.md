# Workspace Enhancement Architecture

> Complete documentation of the two-layer role system, workspace management, and access control architecture.

**Version:** 1.0
**Date:** February 2026
**Status:** Implemented

---

## Table of Contents

1. [Overview](#overview)
2. [Two-Layer Role Architecture](#two-layer-role-architecture)
3. [Platform Roles & Permissions](#platform-roles--permissions)
4. [Workspace Roles & Permissions](#workspace-roles--permissions)
5. [Project Access Rules](#project-access-rules)
6. [User Flows](#user-flows)
7. [Database Schema](#database-schema)
8. [API Structure](#api-structure)
9. [UI Components](#ui-components)
10. [Migration Strategy](#migration-strategy)

---

## Overview

The workspace enhancement introduces a **two-layer role architecture** that separates platform-level privileges from workspace-level permissions. This allows:

- Users to belong to **multiple workspaces** with different roles in each
- **Platform administrators** to manage platform-wide settings without workspace involvement
- **Workspace administrators** to manage their workspace independently
- **Fine-grained project visibility** controls within workspaces

### Key Principles

1. **Platform roles** = Extra privileges on top of normal user capabilities
2. **Workspace roles** = Permissions within a specific workspace
3. **Any user** can create a workspace (up to configured limit)
4. **Separation of concerns** - Platform admins manage platform, workspace admins manage workspaces

---

## Two-Layer Role Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     PLATFORM LAYER                          │
│                                                             │
│   SUPER_USER ─────► Full system access, all workspaces     │
│   PLATFORM_ADMIN ─► Platform settings, user management     │
│   USER ───────────► Standard user, can create workspaces   │
│                                                             │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                    WORKSPACE LAYER                          │
│                                                             │
│   ┌─────────────┐    ┌─────────────┐    ┌─────────────┐   │
│   │ Workspace A │    │ Workspace B │    │ Workspace C │   │
│   │             │    │             │    │             │   │
│   │ User1: ADMIN│    │ User1: LEAD │    │ User2: ADMIN│   │
│   │ User2: LEAD │    │ User3: ADMIN│    │ User3: SUPPORT│ │
│   │ User3: SUPPORT│  │             │    │             │   │
│   └─────────────┘    └─────────────┘    └─────────────┘   │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### Role Independence

- A user's **platform role** and **workspace role** are independent
- Example: A `USER` (platform) can be `WORKSPACE_ADMIN` in their workspace
- Example: A `PLATFORM_ADMIN` joining someone's workspace could be `PROJECT_SUPPORT`

---

## Platform Roles & Permissions

### Role Definitions

| Role | Description |
|------|-------------|
| `SUPER_USER` | Full system access. Can access all workspaces, all projects, all settings. |
| `PLATFORM_ADMIN` | Manages platform settings and user approvals. No automatic workspace access. |
| `USER` | Standard user. Can create workspaces and join workspaces via invitation. |

### Platform Permission Matrix

| Permission | SUPER_USER | PLATFORM_ADMIN | USER |
|------------|:----------:|:--------------:|:----:|
| Access all workspaces | ✅ | ❌ | ❌ |
| Access all projects | ✅ | ❌ | ❌ |
| Manage platform settings | ✅ | ✅ | ❌ |
| View/manage all users | ✅ | ✅ | ❌ |
| Approve new users | ✅ | ✅ | ❌ |
| Change user platform roles | ✅ | ❌ | ❌ |
| Access Knowledge Hub | ✅ | ❌ | ❌ |
| Access Features Log | ✅ | ❌ | ❌ |
| Create workspaces | ✅ | ✅ | ✅ |
| View AI Instructions | ✅ | ❌ | ❌ |

### Platform Settings (Configurable)

| Setting | Default | Description |
|---------|---------|-------------|
| `maxWorkspacesPerUser` | 2 | Maximum workspaces a user can create |
| `maxMembersPerWorkspace` | 0 (unlimited) | Member limit per workspace |
| `maxProjectsPerWorkspace` | 0 (unlimited) | Project limit per workspace |
| `requireAdminApproval` | true | New users require approval |
| `autoApproveDomains` | [] | Email domains auto-approved |

---

## Workspace Roles & Permissions

### Role Definitions

| Role | Description |
|------|-------------|
| `WORKSPACE_ADMIN` | Full control of workspace. Manages members, projects, settings. |
| `PROJECT_LEAD` | Can create and own projects. Read-only access to "visible" projects. |
| `PROJECT_SUPPORT` | Can only access projects they're explicitly added to. |

### Workspace Permission Matrix

| Permission | WORKSPACE_ADMIN | PROJECT_LEAD | PROJECT_SUPPORT |
|------------|:---------------:|:------------:|:---------------:|
| View workspace | ✅ | ✅ | ✅ |
| Edit workspace settings | ✅ | ❌ | ❌ |
| Archive workspace | ✅ | ❌ | ❌ |
| Invite members | ✅ | ❌ | ❌ |
| Remove members | ✅ | ❌ | ❌ |
| Change member roles | ✅ | ❌ | ❌ |
| Create projects | ✅ | ✅ | ❌ |
| Delete any project | ✅ | ❌ | ❌ |
| Toggle project visibility | ✅ | ❌ | ❌ |
| View all projects | ✅ | Via visibility | ❌ |
| Access own projects | ✅ | ✅ | ✅ |

### Member Management Rules

1. **Cannot demote last admin** - At least one WORKSPACE_ADMIN must exist
2. **Cannot remove self if last admin** - Prevents orphaned workspaces
3. **Admin can change any member's role** - Including promoting to admin
4. **Leaving workspace** - User can leave unless they're the last admin

---

## Project Access Rules

### Access Determination Flow

```
┌─────────────────────────────────────────────────────────────┐
│                  PROJECT ACCESS CHECK                        │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
                    ┌─────────────────┐
                    │ Is SUPER_USER?  │
                    └────────┬────────┘
                             │
              ┌──────────────┴──────────────┐
              │ YES                         │ NO
              ▼                             ▼
    ┌─────────────────┐           ┌─────────────────┐
    │ FULL ACCESS     │           │ Is project      │
    │ (read + write)  │           │ owner?          │
    └─────────────────┘           └────────┬────────┘
                                           │
                            ┌──────────────┴──────────────┐
                            │ YES                         │ NO
                            ▼                             ▼
                  ┌─────────────────┐          ┌──────────────────┐
                  │ FULL ACCESS     │          │ Is project       │
                  │ (read + write)  │          │ member?          │
                  └─────────────────┘          └────────┬─────────┘
                                                        │
                                        ┌───────────────┴───────────────┐
                                        │ YES                           │ NO
                                        ▼                               ▼
                              ┌─────────────────┐           ┌───────────────────┐
                              │ FULL ACCESS     │           │ Is WORKSPACE_ADMIN│
                              │ (read + write)  │           │ of workspace?     │
                              └─────────────────┘           └─────────┬─────────┘
                                                                      │
                                                      ┌───────────────┴───────────────┐
                                                      │ YES                           │ NO
                                                      ▼                               ▼
                                            ┌─────────────────┐          ┌───────────────────┐
                                            │ FULL ACCESS     │          │ Is PROJECT_LEAD & │
                                            │ (read + write)  │          │ project visible?  │
                                            └─────────────────┘          └─────────┬─────────┘
                                                                                   │
                                                                   ┌───────────────┴───────────────┐
                                                                   │ YES                           │ NO
                                                                   ▼                               ▼
                                                         ┌─────────────────┐           ┌─────────────────┐
                                                         │ VIEW ONLY       │           │ NO ACCESS       │
                                                         │ (read only)     │           │                 │
                                                         └─────────────────┘           └─────────────────┘
```

### Access Level Summary

| User Type | Access Level | Can Edit | Can Delete |
|-----------|--------------|:--------:|:----------:|
| SUPER_USER | Full | ✅ | ✅ |
| Project Owner | Full | ✅ | ✅ |
| Project Member | Full | ✅ | ❌ |
| Workspace Admin | Full | ✅ | ✅ |
| Project Lead (visible project) | View Only | ❌ | ❌ |
| Project Lead (hidden project) | No Access | ❌ | ❌ |
| Project Support (not member) | No Access | ❌ | ❌ |

### Project Visibility Toggle

- **Default:** `isVisibleToLeads = false` (private)
- **When enabled:** All PROJECT_LEADs in workspace get read-only access
- **Toggle by:** WORKSPACE_ADMIN or SUPER_USER only
- **UI indicator:** Eye icon (public) or crossed eye (private)

---

## User Flows

### 1. Create Workspace Flow

```
┌──────────────────────────────────────────────────────────────┐
│ USER clicks "Create Workspace" in header dropdown            │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌──────────────────────────────────────────────────────────────┐
│ SYSTEM checks workspace limit (default: 2)                   │
│ - Count user's existing workspaces                           │
│ - Compare against maxWorkspacesPerUser setting               │
└─────────────────────────────────────────────────────────────┘
                              │
              ┌───────────────┴───────────────┐
              │ LIMIT REACHED                 │ UNDER LIMIT
              ▼                               ▼
    ┌─────────────────┐            ┌─────────────────────────┐
    │ Show error:     │            │ Show create modal       │
    │ "Maximum        │            │ - Name (required)       │
    │ workspaces      │            │ - Description (optional)│
    │ reached"        │            └────────────┬────────────┘
    └─────────────────┘                         │
                                                ▼
                                  ┌─────────────────────────┐
                                  │ CREATE workspace        │
                                  │ - User = WORKSPACE_ADMIN│
                                  │ - Set as default        │
                                  └────────────┬────────────┘
                                               │
                                               ▼
                                  ┌─────────────────────────┐
                                  │ REDIRECT to workspace   │
                                  │ landing page            │
                                  └─────────────────────────┘
```

### 2. Switch Workspace Flow

```
┌──────────────────────────────────────────────────────────────┐
│ USER opens workspace dropdown in header                       │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌──────────────────────────────────────────────────────────────┐
│ DISPLAY list of user's workspaces                            │
│ - Show workspace name                                        │
│ - Show user's role badge (Admin/Lead/Support)                │
│ - Highlight current/default workspace                        │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌──────────────────────────────────────────────────────────────┐
│ USER clicks workspace                                        │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌──────────────────────────────────────────────────────────────┐
│ NAVIGATE to /?workspace={workspaceId}                        │
│ - Update URL with workspace query param                      │
│ - Load projects for selected workspace                       │
└─────────────────────────────────────────────────────────────┘
```

### 3. Add Member Flow

```
┌──────────────────────────────────────────────────────────────┐
│ WORKSPACE_ADMIN goes to Workspace Settings > Members         │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌──────────────────────────────────────────────────────────────┐
│ ENTER email address and select role                          │
│ - Email: user@example.com                                    │
│ - Role: WORKSPACE_ADMIN / PROJECT_LEAD / PROJECT_SUPPORT     │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌──────────────────────────────────────────────────────────────┐
│ SYSTEM checks if user exists                                 │
└─────────────────────────────────────────────────────────────┘
                              │
              ┌───────────────┴───────────────┐
              │ USER EXISTS                   │ USER NOT FOUND
              ▼                               ▼
    ┌─────────────────────────┐    ┌─────────────────────────┐
    │ ADD to workspace        │    │ CREATE invitation       │
    │ immediately             │    │ - Store email + role    │
    │ - Create membership     │    │ - Status: PENDING       │
    │ - Show in members list  │    │ - (Email notification   │
    └─────────────────────────┘    │   can be added later)   │
                                   └─────────────────────────┘
```

### 4. Project Creation Flow

```
┌──────────────────────────────────────────────────────────────┐
│ USER clicks "New Project" (must be ADMIN or LEAD)            │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌──────────────────────────────────────────────────────────────┐
│ CREATE PROJECT WIZARD                                        │
│ Step 1: Project Details                                      │
│ - Company Name (optional)                                    │
│ - Project Name (required)                                    │
│ - Company Size (optional)                                    │
│ - Industry (optional)                                        │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌──────────────────────────────────────────────────────────────┐
│ Step 2: Who We Are (optional, can skip)                      │
│ - 7 identity questions                                       │
│ - Auto-generates Who We Are statement                        │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌──────────────────────────────────────────────────────────────┐
│ CREATE project in database                                   │
│ - ownerId = current user                                     │
│ - workspaceId = current workspace                            │
│ - isVisibleToLeads = false (default)                         │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌──────────────────────────────────────────────────────────────┐
│ CREATOR becomes PROJECT_LEAD (owner)                         │
│ - Full edit access                                           │
│ - Can add project members                                    │
└─────────────────────────────────────────────────────────────┘
```

---

## Database Schema

### New Models

```prisma
// Platform-wide settings (singleton)
model PlatformSettings {
  id                      String   @id @default("platform")
  maxWorkspacesPerUser    Int      @default(2)
  maxMembersPerWorkspace  Int      @default(0)  // 0 = unlimited
  maxProjectsPerWorkspace Int      @default(0)  // 0 = unlimited
  requireAdminApproval    Boolean  @default(true)
  autoApproveDomains      String[] @default([])
  defaultAIModel          String   @default("gemini-2.5-flash")
  cacheDurationHrs        Int      @default(24)
  maxTokens               Int      @default(4096)
  createdAt               DateTime @default(now())
  updatedAt               DateTime @updatedAt
}

// Workspace container
model Workspace {
  id          String    @id @default(uuid())
  name        String
  description String?   @db.Text
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt
  archivedAt  DateTime? // Soft delete

  createdById String
  createdBy   User      @relation("WorkspaceCreator", ...)

  members     WorkspaceMember[]
  invitations WorkspaceInvitation[]
  projects    Project[]
  usersWithDefault User[] @relation("DefaultWorkspace")
}

// Workspace membership (many-to-many with role)
model WorkspaceMember {
  id          String        @id @default(uuid())
  workspaceId String
  userId      String
  role        WorkspaceRole @default(PROJECT_SUPPORT)
  joinedAt    DateTime      @default(now())

  workspace   Workspace     @relation(...)
  user        User          @relation(...)

  @@unique([workspaceId, userId])
}

// Pending invitations
model WorkspaceInvitation {
  id          String        @id @default(uuid())
  workspaceId String
  email       String
  role        WorkspaceRole @default(PROJECT_LEAD)
  status      InvitationStatus @default(PENDING)
  invitedById String
  createdAt   DateTime      @default(now())
  expiresAt   DateTime

  workspace   Workspace     @relation(...)
  invitedBy   User          @relation(...)

  @@unique([workspaceId, email])
}

// Enums
enum PlatformRole {
  SUPER_USER
  PLATFORM_ADMIN
  USER
}

enum WorkspaceRole {
  WORKSPACE_ADMIN
  PROJECT_LEAD
  PROJECT_SUPPORT
}

enum InvitationStatus {
  PENDING
  ACCEPTED
  EXPIRED
  CANCELLED
}
```

### Updated User Model

```prisma
model User {
  id                 String       @id @default(uuid())
  email              String       @unique
  name               String?
  // ...existing fields...

  // NEW: Platform role (independent of workspace)
  platformRole       PlatformRole @default(USER)

  // NEW: Default workspace for auto-selection
  defaultWorkspaceId String?
  defaultWorkspace   Workspace?   @relation("DefaultWorkspace", ...)

  // NEW: Filter preferences (persisted UI state)
  filterPreferences  Json?

  // NEW: Relations
  workspaceMemberships WorkspaceMember[]
  workspacesCreated    Workspace[]         @relation("WorkspaceCreator")
  invitationsSent      WorkspaceInvitation[]

  // KEEP: Legacy role for backward compatibility during migration
  role               Role         @default(PROJECT_LEAD)
}
```

### Updated Project Model

```prisma
model Project {
  id              String    @id @default(uuid())
  name            String
  description     String?   @db.Text
  status          String    @default("active")
  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt

  // NEW: Soft delete
  archivedAt      DateTime?

  // NEW: Workspace association
  workspaceId     String?
  workspace       Workspace? @relation(...)

  // NEW: Visibility toggle for PROJECT_LEADs
  isVisibleToLeads Boolean  @default(false)

  // Existing
  ownerId         String
  owner           User      @relation(...)
  members         ProjectMember[]
  // ...other relations...
}
```

---

## API Structure

### Workspace APIs

| Method | Endpoint | Description | Access |
|--------|----------|-------------|--------|
| GET | `/api/workspaces` | List user's workspaces | Authenticated |
| POST | `/api/workspaces` | Create new workspace | Authenticated (limit check) |
| GET | `/api/workspaces/[id]` | Get workspace details | Workspace member |
| PATCH | `/api/workspaces/[id]` | Update workspace | WORKSPACE_ADMIN |
| DELETE | `/api/workspaces/[id]` | Archive workspace | WORKSPACE_ADMIN |

### Member APIs

| Method | Endpoint | Description | Access |
|--------|----------|-------------|--------|
| GET | `/api/workspaces/[id]/members` | List members | Workspace member |
| POST | `/api/workspaces/[id]/members` | Add member/invite | WORKSPACE_ADMIN |
| PATCH | `/api/workspaces/[id]/members/[userId]` | Update role | WORKSPACE_ADMIN |
| DELETE | `/api/workspaces/[id]/members/[userId]` | Remove member | WORKSPACE_ADMIN |

### Project APIs (Workspace Context)

| Method | Endpoint | Description | Access |
|--------|----------|-------------|--------|
| GET | `/api/workspaces/[id]/projects` | List workspace projects | Workspace member |
| PATCH | `/api/workspaces/[id]/projects/[projectId]` | Toggle visibility | WORKSPACE_ADMIN |

### Existing Project APIs (Updated)

| Method | Endpoint | Description | Access |
|--------|----------|-------------|--------|
| GET | `/api/projects/[id]` | Get project | Access check |
| PATCH | `/api/projects/[id]` | Update project | Edit access |
| DELETE | `/api/projects/[id]` | Delete project | Delete access |
| POST | `/api/projects/[id]/duplicate` | Duplicate project | Edit access |

---

## UI Components

### Header Component

```
┌────────────────────────────────────────────────────────────────────────┐
│ [F] FOREFRONT    [Workspace ▼]    [Knowledge*]    [User ▼]            │
│                                                                        │
│                  Dropdown:         *SUPER_USER     Dropdown:          │
│                  - Workspace 1 ✓   only           - Profile           │
│                  - Workspace 2                    - Platform Settings*│
│                  ─────────────                    - Admin Dashboard*  │
│                  + Create New                     - Sign Out          │
│                                                   *Role dependent     │
└────────────────────────────────────────────────────────────────────────┘
```

### Landing Page (Workspace Context)

```
┌────────────────────────────────────────────────────────────────────────┐
│ Workspace Name                                    [⚙ Settings] [+ New]│
│ Description text...                               (Admin only)        │
│ ────────────────────────────────────────────────────────────────────  │
│ [My Projects] [All Projects]  □ Show Archived          3 projects    │
│ ────────────────────────────────────────────────────────────────────  │
│                                                                        │
│ ┌──────────────────┐ ┌──────────────────┐ ┌──────────────────┐       │
│ │ Project Name     │ │ Project Name     │ │ Project Name     │       │
│ │ [Owner]          │ │ [View Only]      │ │ [Support]        │       │
│ │ ══════════ 45%   │ │ ══════════ 80%   │ │ ══════════ 20%   │       │
│ │ Found Analysis...│ │ Found Analysis...│ │ Found Analysis...│       │
│ │ 👁 Public        │ │                  │ │ 👁 Private       │       │
│ │ Updated Jan 15   │ │ Updated Jan 20   │ │ Updated Jan 10   │       │
│ │ ────────────────│ │ ────────────────│ │ ────────────────│       │
│ │ [Open] [📋] [🗑] │ │ [View]          │ │ [Open] [📋]     │       │
│ └──────────────────┘ └──────────────────┘ └──────────────────┘       │
└────────────────────────────────────────────────────────────────────────┘
```

### Workspace Settings Page

```
┌────────────────────────────────────────────────────────────────────────┐
│ ← Back to Workspace                                                    │
│ Workspace Settings                                                     │
│ Workspace Name                                                         │
│ ────────────────────────────────────────────────────────────────────  │
│ [General]  [Members]  [Danger Zone]                                   │
│ ────────────────────────────────────────────────────────────────────  │
│                                                                        │
│ GENERAL TAB:                    MEMBERS TAB:                          │
│ ┌────────────────────────┐     ┌────────────────────────────────────┐│
│ │ Workspace Name         │     │ Add Member                         ││
│ │ [___________________]  │     │ [email@example.com] [Lead ▼] [Add] ││
│ │                        │     │                                    ││
│ │ Description            │     │ Members (3)                        ││
│ │ [___________________]  │     │ ┌──────────────────────────────┐  ││
│ │ [___________________]  │     │ │ 👤 John Doe       [Admin ▼]  │  ││
│ │                        │     │ │    john@example.com          │  ││
│ │ [Save Changes]         │     │ └──────────────────────────────┘  ││
│ └────────────────────────┘     │ ┌──────────────────────────────┐  ││
│                                │ │ 👤 Jane Smith     [Lead ▼] 🗑│  ││
│ DANGER ZONE TAB:               │ │    jane@example.com          │  ││
│ ┌────────────────────────┐     │ └──────────────────────────────┘  ││
│ │ ⚠️ Archive Workspace   │     └────────────────────────────────────┘│
│ │                        │                                            │
│ │ Type "Workspace Name"  │                                            │
│ │ to confirm:            │                                            │
│ │ [___________________]  │                                            │
│ │                        │                                            │
│ │ [Archive Workspace]    │                                            │
│ └────────────────────────┘                                            │
└────────────────────────────────────────────────────────────────────────┘
```

---

## Migration Strategy

### Automatic Migration Script

The migration script (`scripts/migrate-roles.mjs`) performs the following:

1. **Create "Forefront Workspace"** - Default workspace for existing data
2. **Migrate users** - All PROJECT_LEAD users become WORKSPACE_ADMIN in Forefront
3. **Migrate projects** - All existing projects move to Forefront workspace
4. **Create PlatformSettings** - Initialize with defaults
5. **Set defaults** - Forefront becomes default workspace for migrated users

### Migration Rules

| Old Role | New Platform Role | New Workspace Role |
|----------|-------------------|-------------------|
| SUPER_USER | SUPER_USER | N/A (auto-access) |
| PROJECT_LEAD | USER | WORKSPACE_ADMIN |
| PROJECT_SUPPORT | USER | PROJECT_SUPPORT |

### Backward Compatibility

- Legacy `role` field kept on User model during transition
- Old permission checks continue to work
- New permission system takes precedence when workspace context exists

---

## Implementation Files

### Core Files

| File | Purpose |
|------|---------|
| `prisma/schema.prisma` | Database schema with new models |
| `lib/auth/auth.ts` | Session types and platform role helpers |
| `lib/auth/permissions.ts` | Two-layer permission system |
| `scripts/migrate-roles.mjs` | Data migration script |

### API Routes

| File | Purpose |
|------|---------|
| `app/api/workspaces/route.ts` | List/create workspaces |
| `app/api/workspaces/[id]/route.ts` | Get/update/archive workspace |
| `app/api/workspaces/[id]/members/route.ts` | List/add members |
| `app/api/workspaces/[id]/members/[userId]/route.ts` | Update/remove member |
| `app/api/workspaces/[id]/projects/route.ts` | List workspace projects |
| `app/api/workspaces/[id]/projects/[projectId]/route.ts` | Toggle visibility |

### UI Components

| File | Purpose |
|------|---------|
| `components/layout/Header.tsx` | Updated header with workspace dropdown |
| `components/layout/WorkspaceDropdown.tsx` | Workspace selector component |
| `components/projects/ProjectDashboard.tsx` | Workspace-aware project list |
| `components/projects/CreateProjectWizard.tsx` | Project creation with workspace |
| `app/workspace/[id]/settings/page.tsx` | Workspace settings page |

---

## Future Enhancements

### Planned Features

1. **Email invitations** - Send actual emails for workspace invitations
2. **Invitation acceptance flow** - UI for accepting pending invitations
3. **Workspace transfer** - Transfer ownership to another admin
4. **Activity log** - Track workspace/project activities
5. **Workspace templates** - Pre-configured workspace setups
6. **Bulk member import** - CSV import for adding multiple members

### Potential Improvements

1. **Granular project permissions** - Read/write/admin per project
2. **Project folders** - Organize projects within workspace
3. **Workspace branding** - Custom colors/logos per workspace
4. **Cross-workspace sharing** - Share projects between workspaces

---

*Last Updated: February 2026*
