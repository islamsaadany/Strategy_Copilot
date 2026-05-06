import { useQuery } from '@tanstack/react-query'

interface ActivityUser {
  id: string
  name: string | null
  email: string
  image: string | null
}

export interface ActivityLog {
  id: string
  projectId: string
  userId: string
  action: string
  targetType: string
  targetId: string | null
  targetName: string | null
  details: Record<string, unknown> | null
  createdAt: string
  user: ActivityUser
}

interface ActivityPagination {
  total: number
  limit: number
  offset: number
  hasMore: boolean
}

interface ActivityResponse {
  activities: ActivityLog[]
  pagination: ActivityPagination
}

// Fetch activity logs for a project
async function fetchActivityLogs(
  projectId: string,
  limit: number,
  offset: number
): Promise<ActivityResponse> {
  const response = await fetch(
    `/api/activity?projectId=${projectId}&limit=${limit}&offset=${offset}`
  )
  const data = await response.json()

  if (!data.success) {
    throw new Error(data.error || 'Failed to fetch activity logs')
  }

  return data.data
}

/**
 * Hook to fetch activity logs for a project
 */
export function useActivityLogs(
  projectId: string | undefined,
  options?: { limit?: number; offset?: number }
) {
  const limit = options?.limit ?? 20
  const offset = options?.offset ?? 0

  return useQuery({
    queryKey: ['activityLogs', projectId, limit, offset],
    queryFn: () => fetchActivityLogs(projectId!, limit, offset),
    enabled: !!projectId,
  })
}
