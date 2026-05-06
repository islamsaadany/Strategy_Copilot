# Role and Workspace Structure - Future Implementation

> This document captures the full role and workspace concept for future implementation.
> Created: January 2026
> Status: PLANNED (not yet implemented)

---

## Full Role Structure

### 1. SUPER_USER
**Description:** Full platform control, highest level
**Permissions:**
- View/Edit AI Instructions
- Approve users
- View all users
- View all projects (across ALL workspaces)
- Create projects (must select which workspace, then acts as Project Lead on that project)

### 2. PLATFORM_ADMIN
**Description:** User management only, no project access
**Permissions:**
- Approve users
- View all users
- **CANNOT** view/edit AI instructions
- **CANNOT** view all projects
- **CANNOT** create projects

### 3. WORKSPACE_ADMIN
**Description:** Manages a specific workspace
**Permissions:**
- View users of their workspace only
- View all projects in their workspace only
- Create projects in their workspace (acts as Project Lead on those projects)
- Control project visibility setting (workspace-level)
- **CANNOT** view/edit AI instructions

### 4. PROJECT_LEAD (renamed from LEAD_CONSULTANT)
**Description:** Creates and manages own projects
**Permissions:**
- Create projects
- View/manage own projects only
- Invite Project Support to their projects

### 5. PROJECT_SUPPORT (renamed from SUPPORT_CONSULTANT)
**Description:** Assists on invited projects only
**Permissions:**
- View invited projects only
- **CANNOT** create projects

---

## Workspace Concept

### What is a Workspace?
- A container/organization unit that groups users and projects
- Each workspace has its own settings
- Users belong to ONE workspace
- Projects belong to ONE workspace

### Workspace Model (Database)
```prisma
model Workspace {
  id          String   @id @default(uuid())
  name        String
  description String?

  // Settings
  settings    Json?    // Includes projectVisibility setting

  // Timestamps
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  // Relations
  users       User[]
  projects    Project[]
}
```

### Workspace Settings
```typescript
interface WorkspaceSettings {
  // If true, Project Leads can see other projects in the workspace
  // If false, Project Leads only see their own projects
  projectVisibilityForLeads: boolean
}
```

---

## Dual Role Handling

**Approach:** Option A - Automatic Project Lead on creation

When an admin-level user (Super User, Platform Admin, Workspace Admin) creates a project:
- They automatically become the Project Lead on that project
- No need to assign multiple roles to the user
- The project ownership is tracked via the existing `Project.ownerId` field

---

## Access Matrix (Full Version)

| Permission | SUPER_USER | PLATFORM_ADMIN | WORKSPACE_ADMIN | PROJECT_LEAD | PROJECT_SUPPORT |
|------------|------------|----------------|-----------------|--------------|-----------------|
| View AI Instructions | Yes | No | No | No | No |
| Edit AI Instructions | Yes | No | No | No | No |
| Approve Users | Yes | Yes | No | No | No |
| View All Users | Yes | Yes | No (workspace only) | No | No |
| View All Projects | Yes (all workspaces) | No | Yes (workspace only) | No (own only) | No (invited only) |
| Create Projects | Yes (select workspace) | No | Yes (own workspace) | Yes | No |
| Access Admin Dashboard | Yes | Yes | Yes | No | No |

---

## Current Simplified Version (Implemented)

For now, using simplified roles:
- **SUPER_USER** - Full control
- **PROJECT_LEAD** - Create and manage own projects
- **PROJECT_SUPPORT** - Assist on invited projects

The full workspace and multi-admin structure will be implemented later.

---

## Migration Path

When implementing the full version:
1. Create Workspace model
2. Create default workspace and assign all existing users/projects
3. Add PLATFORM_ADMIN and WORKSPACE_ADMIN roles
4. Update permissions system
5. Add workspace selection to project creation
6. Add workspace settings UI

---

*Last Updated: January 2026*
