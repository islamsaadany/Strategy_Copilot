import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'

interface FoundationContent {
  whoWeAre: string
  purpose: string
  winningAspiration: string
  northStar: string
  coreValues: string
}

interface FoundationIteration {
  id: string
  projectId: string
  version: number
  whoWeAre: string | null
  purpose: string | null
  winningAspiration: string | null
  northStar: string | null
  coreValues: string | null
  createdAt: string
}

interface FoundationActive {
  whoWeAreVersion: number
  purposeVersion: number
  winningAspirationVersion: number
  northStarVersion: number
  coreValuesVersion: number
}

interface FoundationData {
  currentContent: FoundationContent
  iterations: FoundationIteration[]
  active: FoundationActive
}

// Fetch foundation data for a project
async function fetchFoundation(projectId: string): Promise<FoundationData> {
  const response = await fetch(`/api/foundation/${projectId}`)
  const data = await response.json()

  if (!data.success) {
    throw new Error(data.error || 'Failed to fetch foundation')
  }

  return data.data
}

// Save foundation draft
async function saveFoundationDraft(
  projectId: string,
  content: FoundationContent
): Promise<FoundationIteration> {
  const response = await fetch('/api/foundation/save', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ projectId, ...content }),
  })

  const data = await response.json()

  if (!data.success) {
    throw new Error(data.error || 'Failed to save foundation')
  }

  return data.data
}

// Refine foundation with AI
async function refineFoundation(
  projectId: string,
  content: FoundationContent,
  fresh = false
): Promise<FoundationIteration> {
  const response = await fetch('/api/foundation/refine', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ projectId, ...content, fresh }),
  })

  const data = await response.json()

  if (!data.success) {
    throw new Error(data.error || 'Failed to refine foundation')
  }

  return data.data
}

// Apply a specific version to a component
async function applyFoundationVersion(
  projectId: string,
  component: keyof FoundationContent,
  version: number
): Promise<void> {
  const response = await fetch('/api/foundation/apply', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ projectId, component, version }),
  })

  const data = await response.json()

  if (!data.success) {
    throw new Error(data.error || 'Failed to apply version')
  }
}

/**
 * Hook to fetch foundation data for a project
 */
export function useFoundation(projectId: string | undefined) {
  return useQuery({
    queryKey: ['foundation', projectId],
    queryFn: () => fetchFoundation(projectId!),
    enabled: !!projectId,
  })
}

/**
 * Hook to save foundation draft
 */
export function useSaveFoundationDraft() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ projectId, content }: { projectId: string; content: FoundationContent }) =>
      saveFoundationDraft(projectId, content),
    onSuccess: (_, variables) => {
      // Invalidate foundation query to refetch
      queryClient.invalidateQueries({ queryKey: ['foundation', variables.projectId] })
    },
  })
}

/**
 * Hook to refine foundation with AI
 */
export function useRefineFoundation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      projectId,
      content,
      fresh,
    }: {
      projectId: string
      content: FoundationContent
      fresh?: boolean
    }) => refineFoundation(projectId, content, fresh),
    onSuccess: (_, variables) => {
      // Invalidate foundation query to refetch
      queryClient.invalidateQueries({ queryKey: ['foundation', variables.projectId] })
    },
  })
}

/**
 * Hook to apply a specific version to a component
 */
export function useApplyFoundationVersion() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      projectId,
      component,
      version,
    }: {
      projectId: string
      component: keyof FoundationContent
      version: number
    }) => applyFoundationVersion(projectId, component, version),
    onSuccess: (_, variables) => {
      // Invalidate foundation query to refetch
      queryClient.invalidateQueries({ queryKey: ['foundation', variables.projectId] })
    },
  })
}
