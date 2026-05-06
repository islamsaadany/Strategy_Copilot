import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'

interface ProjectProgress {
  overall: number
  foundation: number
  analysis: number
  strategy: number
  plans: number
}

interface ProjectOwner {
  id: string
  name: string | null
  email: string
  image: string | null
}

export interface WorkspaceProject {
  id: string
  name: string
  description: string | null
  createdAt: string
  updatedAt: string
  archivedAt: string | null
  isVisibleToLeads: boolean
  owner?: ProjectOwner | null
  userRole: string | null
  isViewOnly: boolean
  progress?: ProjectProgress | null
}

export interface Workspace {
  id: string
  name: string
  description: string | null
  userRole: string
}

export type FilterType = 'all' | 'my' | 'others' | 'archived'

interface WorkspaceProjectsResponse {
  projects: WorkspaceProject[]
  workspaceRole: string | null
  totalCount: number
}

interface WorkspaceResponse {
  workspace: Workspace
}

// Fetch workspace details
async function fetchWorkspace(workspaceId: string): Promise<Workspace> {
  const response = await fetch(`/api/workspaces/${workspaceId}`)
  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.error || 'Failed to fetch workspace')
  }

  return {
    id: data.workspace.id,
    name: data.workspace.name,
    description: data.workspace.description,
    userRole: data.workspace.userRole
  }
}

// Fetch workspace projects with filters
async function fetchWorkspaceProjects(
  workspaceId: string,
  filter: FilterType
): Promise<WorkspaceProjectsResponse> {
  const params = new URLSearchParams({
    showMyProjects: String(filter === 'my'),
    showArchived: String(filter === 'archived'),
    showOthers: String(filter === 'others')
  })

  const response = await fetch(`/api/workspaces/${workspaceId}/projects?${params}`)
  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.error || 'Failed to fetch projects')
  }

  return data
}

// Archive a project
async function archiveProject(projectId: string): Promise<void> {
  const response = await fetch(`/api/projects/${projectId}/archive`, {
    method: 'POST',
  })
  const data = await response.json()
  if (!data.success) {
    throw new Error(data.error || 'Failed to archive project')
  }
}

// Restore a project
async function restoreProject(projectId: string): Promise<void> {
  const response = await fetch(`/api/projects/${projectId}/archive`, {
    method: 'DELETE',
  })
  const data = await response.json()
  if (!data.success) {
    throw new Error(data.error || 'Failed to restore project')
  }
}

// Delete a project permanently
async function deleteProject(projectId: string): Promise<void> {
  const response = await fetch(`/api/projects/${projectId}`, {
    method: 'DELETE',
  })
  const data = await response.json()
  if (!data.success) {
    throw new Error(data.error || 'Failed to delete project')
  }
}

// Duplicate a project
async function duplicateProject({ projectId, name }: { projectId: string; name?: string }): Promise<WorkspaceProject> {
  const response = await fetch(`/api/projects/${projectId}/duplicate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name }),
  })
  const data = await response.json()
  if (!data.success) {
    throw new Error(data.error || 'Failed to duplicate project')
  }
  return data.data
}

// Toggle project visibility
async function toggleVisibility(
  workspaceId: string,
  projectId: string,
  isVisibleToLeads: boolean
): Promise<void> {
  const response = await fetch(`/api/workspaces/${workspaceId}/projects/${projectId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ isVisibleToLeads })
  })
  const data = await response.json()
  if (!data.success) {
    throw new Error(data.error || 'Failed to update visibility')
  }
}

/**
 * Hook to fetch workspace details with caching
 * Includes retry logic (2 retries) to handle transient DB/network failures
 */
export function useWorkspace(workspaceId: string | null | undefined) {
  return useQuery({
    queryKey: ['workspace', workspaceId],
    queryFn: () => fetchWorkspace(workspaceId!),
    enabled: !!workspaceId,
    staleTime: 2 * 60 * 1000, // 2 minutes (reduced from 5 to catch stale workspaces faster)
    retry: 2, // Retry twice on failure (handles transient DB connection issues)
    retryDelay: (attemptIndex) => Math.min(1000 * (attemptIndex + 1), 3000), // 1s, 2s, 3s
  })
}

/**
 * Hook to fetch workspace projects with caching
 * Data persists across navigation - no more loading on every page visit
 */
export function useWorkspaceProjects(
  workspaceId: string | null | undefined,
  filter: FilterType = 'my'
) {
  return useQuery({
    queryKey: ['workspaceProjects', workspaceId, filter],
    queryFn: () => fetchWorkspaceProjects(workspaceId!, filter),
    enabled: !!workspaceId,
    staleTime: 30 * 1000, // 30 seconds - data considered fresh
    gcTime: 5 * 60 * 1000, // 5 minutes - keep in cache
    retry: 2, // Retry twice on failure
    retryDelay: (attemptIndex) => Math.min(1000 * (attemptIndex + 1), 3000),
  })
}

/**
 * Hook to archive a project
 */
export function useArchiveProject(workspaceId: string | null | undefined) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: archiveProject,
    onSuccess: () => {
      // Invalidate all workspace project queries to refetch
      queryClient.invalidateQueries({ queryKey: ['workspaceProjects', workspaceId] })
    },
  })
}

/**
 * Hook to restore a project
 */
export function useRestoreProject(workspaceId: string | null | undefined) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: restoreProject,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workspaceProjects', workspaceId] })
    },
  })
}

/**
 * Hook to permanently delete a project
 */
export function useDeleteProject(workspaceId: string | null | undefined) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: deleteProject,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workspaceProjects', workspaceId] })
    },
  })
}

/**
 * Hook to duplicate a project
 */
export function useDuplicateProject(workspaceId: string | null | undefined) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: duplicateProject,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workspaceProjects', workspaceId] })
    },
  })
}

/**
 * Hook to toggle project visibility
 */
export function useToggleVisibility(workspaceId: string | null | undefined) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ projectId, isVisibleToLeads }: { projectId: string; isVisibleToLeads: boolean }) =>
      toggleVisibility(workspaceId!, projectId, isVisibleToLeads),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workspaceProjects', workspaceId] })
    },
  })
}
