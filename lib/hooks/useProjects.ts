import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'

interface PhaseProgress {
  complete: number
  total: number
}

interface ProjectProgress {
  overall: number
  phases: {
    foundation: PhaseProgress
    analysis: PhaseProgress
    strategy: PhaseProgress
    plans: PhaseProgress
  }
}

export interface Project {
  id: string
  name: string
  description: string | null
  status: string
  createdAt: string
  updatedAt: string
  progress?: ProjectProgress
}

interface Pagination {
  page: number
  limit: number
  total: number
  totalPages: number
  hasMore: boolean
}

interface ProjectsResponse {
  projects: Project[]
  pagination: Pagination
}

// Fetch projects with pagination
async function fetchProjects(page: number, limit: number): Promise<ProjectsResponse> {
  const response = await fetch(`/api/projects?page=${page}&limit=${limit}`)
  const data = await response.json()

  if (!data.success) {
    throw new Error(data.error || 'Failed to fetch projects')
  }

  return data.data
}

// Create a new project
async function createProject(data: { name: string; description?: string }): Promise<Project> {
  const response = await fetch('/api/projects', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })

  const result = await response.json()

  if (!result.success) {
    throw new Error(result.error || 'Failed to create project')
  }

  return result.data
}

// Delete a project
async function deleteProject(projectId: string): Promise<void> {
  const response = await fetch(`/api/projects/${projectId}`, {
    method: 'DELETE',
  })

  const result = await response.json()

  if (!result.success) {
    throw new Error(result.error || 'Failed to delete project')
  }
}

/**
 * Hook to fetch projects with pagination
 */
export function useProjects(page = 1, limit = 20) {
  return useQuery({
    queryKey: ['projects', page, limit],
    queryFn: () => fetchProjects(page, limit),
  })
}

/**
 * Hook to create a new project
 */
export function useCreateProject() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: createProject,
    onSuccess: () => {
      // Invalidate projects query to refetch the list
      queryClient.invalidateQueries({ queryKey: ['projects'] })
    },
  })
}

/**
 * Hook to delete a project
 */
export function useDeleteProject() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: deleteProject,
    onSuccess: () => {
      // Invalidate projects query to refetch the list
      queryClient.invalidateQueries({ queryKey: ['projects'] })
    },
  })
}
