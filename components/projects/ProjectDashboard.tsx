'use client'

import { useState, useCallback, useEffect, useRef } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import Link from 'next/link'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { DeleteConfirmationModal } from '@/components/ui/DeleteConfirmationModal'
import { Modal } from '@/components/ui/Modal'
import { Alert } from '@/components/ui/Alert'
import { CreateProjectWizard } from './CreateProjectWizard'
import {
  useWorkspace,
  useWorkspaceProjects,
  useArchiveProject,
  useRestoreProject,
  useDeleteProject,
  useDuplicateProject,
  useToggleVisibility,
  type WorkspaceProject,
  type FilterType
} from '@/lib/hooks/useWorkspaceProjects'

// Progress badge component — pill with filling bar background
function ProgressBadge({ label, value }: { label: string; value: number }) {
  const isComplete = value === 100
  const hasProgress = value > 0

  // Bar fill color based on status
  const fillColor = isComplete
    ? 'bg-emerald-400'
    : hasProgress
    ? 'bg-blue-400'
    : 'bg-transparent'

  // Text color based on status
  const textColor = isComplete
    ? 'text-emerald-700'
    : hasProgress
    ? 'text-blue-700'
    : 'text-slate-500'

  return (
    <span className="relative inline-flex items-center cursor-default group/tip">
      {/* Pill with fill bar */}
      <span className="relative inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium overflow-hidden bg-slate-100 pointer-events-none">
        <span
          className={`absolute inset-0 ${fillColor} opacity-25 transition-all duration-500 ease-out`}
          style={{ width: `${value}%` }}
        />
        <span className={`relative ${textColor}`}>{label}</span>
      </span>
      {/* Tooltip — outside overflow-hidden */}
      <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 px-2 py-1 text-[10px] font-medium text-white bg-gray-800 rounded whitespace-nowrap opacity-0 group-hover/tip:opacity-100 transition-opacity pointer-events-none z-10">
        {value}%
      </span>
    </span>
  )
}

// Role badge component
function RoleBadge({ role, isViewOnly }: { role: string | null; isViewOnly: boolean }) {
  if (!role) return null

  const getStyle = () => {
    if (isViewOnly) return 'bg-gray-100 text-gray-600 border-gray-200'
    if (role === 'Owner') return 'bg-blue-100 text-blue-700 border-blue-200'
    if (role === 'Admin') return 'bg-purple-100 text-purple-700 border-purple-200'
    if (role === 'Support') return 'bg-amber-100 text-amber-700 border-amber-200'
    return 'bg-gray-100 text-gray-600 border-gray-200'
  }

  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium border ${getStyle()}`}>
      {isViewOnly ? 'View Only' : role}
    </span>
  )
}

// Helper to validate filter param from URL
function isValidFilter(filter: string | null): filter is FilterType {
  return filter === 'all' || filter === 'my' || filter === 'others' || filter === 'archived'
}

export function ProjectDashboard() {
  const { data: session, update: updateSession } = useSession()
  const searchParams = useSearchParams()
  const router = useRouter()
  const workspaceIdParam = searchParams.get('workspace')
  const filterParam = searchParams.get('filter')

  // Filter state from URL, defaults to 'my'
  const activeFilter: FilterType = isValidFilter(filterParam) ? filterParam : 'my'

  // Computed workspace ID: URL param takes priority, then session default
  const workspaceId = workspaceIdParam || session?.user?.defaultWorkspaceId

  // React Query hooks for data fetching with caching
  const {
    data: workspace,
    isLoading: isLoadingWorkspace,
    error: workspaceError
  } = useWorkspace(workspaceId)

  const {
    data: projectsData,
    isLoading: isLoadingProjects,
    error: projectsError
  } = useWorkspaceProjects(workspaceId, activeFilter)

  // Mutation hooks
  const archiveMutation = useArchiveProject(workspaceId)
  const restoreMutation = useRestoreProject(workspaceId)
  const deleteMutation = useDeleteProject(workspaceId)
  const duplicateMutation = useDuplicateProject(workspaceId)
  const toggleVisibilityMutation = useToggleVisibility(workspaceId)

  // Local UI state
  const [isCreateWizardOpen, setIsCreateWizardOpen] = useState(false)
  const [projectToArchive, setProjectToArchive] = useState<WorkspaceProject | null>(null)
  const [projectToDelete, setProjectToDelete] = useState<WorkspaceProject | null>(null)
  const [projectToDuplicate, setProjectToDuplicate] = useState<WorkspaceProject | null>(null)
  const [duplicateName, setDuplicateName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isResolving, setIsResolving] = useState(false)

  // Update filter by updating URL (preserves workspace param)
  const setActiveFilter = useCallback((newFilter: FilterType) => {
    const params = new URLSearchParams(searchParams.toString())
    if (newFilter === 'my') {
      params.delete('filter') // 'my' is default, no need to show in URL
    } else {
      params.set('filter', newFilter)
    }
    router.push(`/?${params.toString()}`, { scroll: false })
  }, [searchParams, router])

  // Computed values
  const projects = projectsData?.projects || []
  const workspaceRole = workspace?.userRole
  const isWorkspaceAdmin = workspaceRole === 'WORKSPACE_ADMIN'
  const isSuperUser = session?.user?.platformRole === 'SUPER_USER'
  const canManageProjects = isWorkspaceAdmin || isSuperUser

  const loading = isLoadingWorkspace || isLoadingProjects

  // Workspace resolution: uses refs to avoid re-render loops.
  // IMPORTANT: isResolvingRef prevents re-entrance without being in useCallback deps,
  // which would cause infinite re-renders (state change → new callback ref → effect re-fires → loop).
  const isResolvingRef = useRef(false)
  const resolveTriggered = useRef(false)

  const resolveWorkspace = useCallback(async () => {
    if (isResolvingRef.current) return
    isResolvingRef.current = true
    setIsResolving(true)
    setError(null)

    try {
      const res = await fetch('/api/workspaces/resolve')

      if (res.status === 401) {
        setError('Your session has expired. Please log out and log back in.')
        return
      }

      if (!res.ok) {
        const data = await res.json().catch(() => ({ error: `HTTP ${res.status}` }))
        setError(`Failed to load workspaces: ${data.error || 'Server error'}. Try refreshing the page or logging out and back in.`)
        return
      }

      const data = await res.json()
      if (data.workspaceId) {
        // Update session so future JWT tokens have this workspace
        await updateSession({ defaultWorkspaceId: data.workspaceId })
        // Navigate with workspace in URL - bypasses stale JWT on next render
        router.push(`/?workspace=${data.workspaceId}`)
      }
    } catch (err) {
      console.error('[Resolve] Failed:', err)
      setError('Failed to connect to server. Please check your internet connection and try refreshing the page.')
    } finally {
      isResolvingRef.current = false
      setIsResolving(false)
    }
  }, [router, updateSession]) // No isResolving in deps - uses ref instead

  // Case 1: No workspace ID at all - trigger resolution
  useEffect(() => {
    if (session?.user && !workspaceId && !isResolvingRef.current && !resolveTriggered.current) {
      resolveTriggered.current = true
      resolveWorkspace()
    }
  }, [session?.user, workspaceId, resolveWorkspace])

  // Case 2: Workspace ID exists but failed to load (404/403) - strip invalid param and re-resolve
  const errorHandled = useRef(false)
  useEffect(() => {
    if (!workspaceError || errorHandled.current) return
    errorHandled.current = true

    const errorMsg = workspaceError instanceof Error ? workspaceError.message : ''
    const isNotFoundOrForbidden = errorMsg.includes('not found') ||
      errorMsg.includes('archived') ||
      errorMsg.includes('Access denied')

    if (isNotFoundOrForbidden && workspaceIdParam) {
      // Strip the invalid workspace param from URL so resolution can take over
      console.log('[Dashboard] Workspace invalid, clearing URL param and resolving')
      resolveTriggered.current = false
      router.replace('/')
    } else if (isNotFoundOrForbidden && !workspaceIdParam) {
      // Session had a stale workspace ID - resolve
      resolveTriggered.current = false
      resolveWorkspace()
    }
  }, [workspaceError, workspaceIdParam, router, resolveWorkspace])

  const handleProjectCreated = (newProject: WorkspaceProject) => {
    router.push(`/projects/${newProject.id}/foundation`)
  }

  const handleArchive = async () => {
    if (!projectToArchive) return
    try {
      await archiveMutation.mutateAsync(projectToArchive.id)
      setProjectToArchive(null)
    } catch (err) {
      setError('Failed to archive project')
    }
  }

  const handleRestore = async (project: WorkspaceProject) => {
    try {
      await restoreMutation.mutateAsync(project.id)
    } catch (err) {
      setError('Failed to restore project')
    }
  }

  const handleDelete = async () => {
    if (!projectToDelete) return
    try {
      await deleteMutation.mutateAsync(projectToDelete.id)
      setProjectToDelete(null)
    } catch (err) {
      setError('Failed to delete project')
    }
  }

  const handleDuplicateClick = (project: WorkspaceProject) => {
    setProjectToDuplicate(project)
    setDuplicateName(`${project.name} (Copy)`)
  }

  const handleDuplicateConfirm = async () => {
    if (!projectToDuplicate || !duplicateName.trim()) return
    try {
      await duplicateMutation.mutateAsync({ projectId: projectToDuplicate.id, name: duplicateName.trim() })
      setProjectToDuplicate(null)
      setDuplicateName('')
    } catch (err) {
      setError('Failed to duplicate project')
    }
  }

  const handleToggleVisibility = async (project: WorkspaceProject) => {
    if (!canManageProjects) return
    try {
      await toggleVisibilityMutation.mutateAsync({
        projectId: project.id,
        isVisibleToLeads: !project.isVisibleToLeads
      })
    } catch (err) {
      setError('Failed to update visibility')
    }
  }

  // No workspace selected - show resolving state or error
  if (!workspaceId && !loading) {
    // If we have an error from a failed resolution, show it
    if (error) {
      return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="mb-6">
            <Alert type="error" message={error} onClose={() => setError(null)} />
          </div>
          <Card className="text-center py-12 px-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-2">Unable to Load Workspace</h2>
            <p className="text-gray-600 mb-6 max-w-md mx-auto">
              We couldn&apos;t connect to your workspace. This is usually a temporary issue.
            </p>
            <div className="flex justify-center gap-3">
              <Button
                onClick={() => {
                  setError(null)
                  resolveTriggered.current = false
                  errorHandled.current = false
                  resolveWorkspace()
                }}
                disabled={isResolving}
              >
                {isResolving ? 'Resolving...' : 'Try Again'}
              </Button>
            </div>
          </Card>
        </div>
      )
    }

    // Otherwise we're actively resolving - show spinner
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Setting up your workspace...</p>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading projects...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Workspace Header */}
      <div className="mb-6">
        <div className="flex justify-between items-start">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-2xl font-bold text-gray-900">{workspace?.name || 'Projects'}</h1>
              {workspaceRole && (
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700">
                  {workspaceRole === 'WORKSPACE_ADMIN' ? 'Admin' :
                   workspaceRole === 'PROJECT_LEAD' ? 'Lead' : 'Support'}
                </span>
              )}
            </div>
            <p className="text-sm text-gray-600">
              {workspace?.description || 'Manage and track your strategic planning projects'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {/* Workspace Settings - Admin only */}
            {canManageProjects && (
              <Link href={`/workspace/${workspaceId}/settings`}>
                <Button variant="outline" size="sm" className="flex items-center gap-1.5">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  Settings
                </Button>
              </Link>
            )}

            {/* New Project Button */}
            <Button onClick={() => setIsCreateWizardOpen(true)} className="flex items-center gap-2 whitespace-nowrap">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              <span>New Project</span>
            </Button>
          </div>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-4 mt-4 pt-4 border-t border-gray-200">
          <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-1">
            <button
              onClick={() => setActiveFilter('my')}
              className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
                activeFilter === 'my'
                  ? 'bg-white text-blue-700 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              My Projects
            </button>
            <button
              onClick={() => setActiveFilter('others')}
              className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
                activeFilter === 'others'
                  ? 'bg-white text-blue-700 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Others Projects
            </button>
            <button
              onClick={() => setActiveFilter('all')}
              className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
                activeFilter === 'all'
                  ? 'bg-white text-blue-700 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              All Projects
            </button>
            <button
              onClick={() => setActiveFilter('archived')}
              className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
                activeFilter === 'archived'
                  ? 'bg-white text-amber-700 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Archived
            </button>
          </div>

          <div className="ml-auto text-sm text-gray-500">
            {projects.length} project{projects.length !== 1 ? 's' : ''}
          </div>
        </div>
      </div>

      {/* Error Alert */}
      {(error || projectsError) && (
        <div className="mb-6">
          <Alert
            type="error"
            message={error || (projectsError instanceof Error ? projectsError.message : 'Failed to load projects')}
            onClose={() => setError(null)}
          />
        </div>
      )}

      {/* Projects Grid */}
      {projects.length === 0 ? (
        <Card className="text-center py-10">
          <svg className="w-14 h-14 text-gray-300 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 13h6m-3-3v6m5 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <h3 className="text-base font-medium text-gray-900 mb-1.5">
            {activeFilter === 'archived' ? 'No archived projects' :
             activeFilter === 'my' ? 'No projects assigned to you' :
             activeFilter === 'others' ? 'No other projects' : 'No projects yet'}
          </h3>
          <p className="text-sm text-gray-600 mb-5">
            {activeFilter === 'archived'
              ? 'Archived projects will appear here'
              : activeFilter === 'my'
              ? 'Projects where you are owner or member will appear here'
              : activeFilter === 'others'
              ? 'Projects owned by others in this workspace will appear here'
              : 'Get started by creating your first strategic planning project'}
          </p>
          {activeFilter !== 'archived' && (
            <Button onClick={() => setIsCreateWizardOpen(true)}>
              Create Your First Project
            </Button>
          )}
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {projects.map((project) => (
            <Card
              key={project.id}
              className={`hover:shadow-lg transition-shadow ${project.archivedAt ? 'opacity-75' : ''}`}
            >
              <div className="flex flex-col h-full">
                <div className="flex-1">
                  {/* Header with role badge */}
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <h3 className="text-base font-semibold text-gray-900 flex-1">
                      {project.name}
                    </h3>
                    <RoleBadge role={project.userRole} isViewOnly={project.isViewOnly} />
                  </div>

                  {/* Owner info */}
                  {project.owner && (
                    <div className="flex items-center gap-2 text-xs text-gray-500 mb-2">
                      <div className="w-5 h-5 rounded-full bg-gray-200 flex items-center justify-center text-[10px] font-medium text-gray-600">
                        {project.owner.name?.[0]?.toUpperCase() || project.owner.email?.[0]?.toUpperCase() || '?'}
                      </div>
                      <span>{project.owner.name || project.owner.email || 'Unknown'}</span>
                    </div>
                  )}

                  {/* Progress Section */}
                  {project.progress && (
                    <div className="mb-3 space-y-1.5">
                      {/* Overall Progress Bar */}
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-blue-500 rounded-full transition-all duration-300"
                            style={{ width: `${project.progress.overall || 0}%` }}
                          />
                        </div>
                        <span className="text-[11px] font-semibold text-gray-500 min-w-[32px] text-right">
                          {project.progress.overall || 0}%
                        </span>
                      </div>

                      {/* Phase Progress Badges */}
                      <div className="flex flex-wrap gap-1.5">
                        <ProgressBadge label="Foundation" value={project.progress.foundation || 0} />
                        <ProgressBadge label="Analysis" value={project.progress.analysis || 0} />
                        <ProgressBadge label="Strategy" value={project.progress.strategy || 0} />
                        <ProgressBadge label="Plans" value={project.progress.plans || 0} />
                      </div>
                    </div>
                  )}

                  {/* Visibility indicator for admins */}
                  {canManageProjects && (
                    <div className="flex items-center gap-2 text-xs text-gray-500 mb-2">
                      <button
                        onClick={() => handleToggleVisibility(project)}
                        disabled={toggleVisibilityMutation.isPending}
                        className="flex items-center gap-1.5 hover:text-gray-700 transition-colors"
                        title={project.isVisibleToLeads ? 'Visible to all leads' : 'Only visible to members'}
                      >
                        {toggleVisibilityMutation.isPending ? (
                          <svg className="w-3.5 h-3.5 animate-spin" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                          </svg>
                        ) : project.isVisibleToLeads ? (
                          <svg className="w-3.5 h-3.5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                          </svg>
                        ) : (
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                          </svg>
                        )}
                        <span>{project.isVisibleToLeads ? 'Public' : 'Private'}</span>
                      </button>
                    </div>
                  )}

                  <div className="flex items-center gap-2 text-xs text-gray-500">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    <span>
                      {project.archivedAt
                        ? `Archived ${new Date(project.archivedAt).toLocaleDateString()}`
                        : `Updated ${new Date(project.updatedAt).toLocaleDateString()}`}
                    </span>
                  </div>
                </div>

                <div className="flex gap-2 mt-4 pt-3 border-t border-gray-200">
                  <Button
                    variant={project.isViewOnly ? 'outline' : 'primary'}
                    size="sm"
                    className="w-full flex-1"
                    onClick={async () => {
                      // If project has progress, mark onboarding as completed before navigating
                      // This prevents the welcome screen from showing on projects with existing work
                      if (project.progress && project.progress.overall > 0) {
                        try {
                          await fetch(`/api/projects/${project.id}`, {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ onboardingCompleted: true })
                          })
                        } catch {
                          // Continue navigating even if PATCH fails
                        }
                      }
                      router.push(`/projects/${project.id}/foundation`)
                    }}
                  >
                    {project.isViewOnly ? 'View Project' : 'Open Project'}
                  </Button>

                  {/* Only show action buttons for non-view-only */}
                  {!project.isViewOnly && (
                    <>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDuplicateClick(project)}
                        disabled={duplicateMutation.isPending}
                        title="Duplicate project"
                      >
                        {duplicateMutation.isPending ? (
                          <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                          </svg>
                        ) : (
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                          </svg>
                        )}
                      </Button>
                      {canManageProjects && !project.archivedAt && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setProjectToArchive(project)}
                          title="Archive project"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
                          </svg>
                        </Button>
                      )}
                      {project.archivedAt && (
                        <>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleRestore(project)}
                            disabled={restoreMutation.isPending}
                            title="Restore project"
                            className="text-green-600 hover:text-green-700"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                            </svg>
                          </Button>
                          {canManageProjects && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setProjectToDelete(project)}
                              title="Permanently delete project"
                              className="text-red-600 hover:text-red-700 hover:border-red-300"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                              </svg>
                            </Button>
                          )}
                        </>
                      )}
                    </>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Create Project Wizard */}
      <CreateProjectWizard
        isOpen={isCreateWizardOpen}
        onClose={() => setIsCreateWizardOpen(false)}
        onSuccess={handleProjectCreated}
        workspaceId={workspaceId || undefined}
      />

      {/* Archive Confirmation Modal */}
      <DeleteConfirmationModal
        isOpen={!!projectToArchive}
        onClose={() => setProjectToArchive(null)}
        onConfirm={handleArchive}
        itemName={projectToArchive?.name || ''}
        itemType="project"
        isDeleting={archiveMutation.isPending}
        actionLabel="Archive"
        description="This project will be archived and can be restored later from the Archived tab."
      />

      {/* Delete Confirmation Modal */}
      <DeleteConfirmationModal
        isOpen={!!projectToDelete}
        onClose={() => setProjectToDelete(null)}
        onConfirm={handleDelete}
        itemName={projectToDelete?.name || ''}
        itemType="project"
        isDeleting={deleteMutation.isPending}
        actionLabel="Delete"
        description="⚠️ WARNING: This action cannot be reversed! All project data including foundation, analysis, strategies, and plans will be permanently deleted. This cannot be undone."
      />

      {/* Duplicate Project Modal */}
      {projectToDuplicate && (
        <Modal
          isOpen={!!projectToDuplicate}
          onClose={() => { setProjectToDuplicate(null); setDuplicateName('') }}
          title="Duplicate Project"
          size="sm"
          footer={
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => { setProjectToDuplicate(null); setDuplicateName('') }}
                disabled={duplicateMutation.isPending}
              >
                Cancel
              </Button>
              <Button
                onClick={handleDuplicateConfirm}
                isLoading={duplicateMutation.isPending}
                disabled={!duplicateName.trim()}
              >
                Duplicate
              </Button>
            </div>
          }
        >
          <div className="space-y-3">
            <p className="text-sm text-gray-600">
              Create a copy of <span className="font-medium text-gray-900">"{projectToDuplicate.name}"</span> with all its data.
            </p>
            <div>
              <label htmlFor="duplicate-name" className="block text-sm font-medium text-gray-700 mb-1">
                Project Name
              </label>
              <input
                id="duplicate-name"
                type="text"
                value={duplicateName}
                onChange={(e) => setDuplicateName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && duplicateName.trim() && !duplicateMutation.isPending) {
                    handleDuplicateConfirm()
                  }
                }}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Enter project name"
                autoFocus
              />
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
