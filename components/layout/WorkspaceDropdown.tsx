'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { useSession } from 'next-auth/react'

interface Workspace {
  id: string
  name: string
  userRole: string | null
  memberCount: number
  projectCount: number
}

export function WorkspaceDropdown() {
  const router = useRouter()
  const pathname = usePathname()
  const { data: session, update: updateSession } = useSession()
  const [isOpen, setIsOpen] = useState(false)
  const [workspaces, setWorkspaces] = useState<Workspace[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [newWorkspaceName, setNewWorkspaceName] = useState('')
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)

  const currentWorkspaceId = session?.user?.defaultWorkspaceId
  const currentWorkspace = workspaces.find(w => w.id === currentWorkspaceId) || workspaces[0]

  // Fetch workspaces
  useEffect(() => {
    const fetchWorkspaces = async () => {
      try {
        const res = await fetch('/api/workspaces')
        const data = await res.json()
        if (data.workspaces) {
          setWorkspaces(data.workspaces)
        }
      } catch (err) {
        console.error('Failed to fetch workspaces:', err)
      } finally {
        setLoading(false)
      }
    }

    if (session?.user) {
      fetchWorkspaces()
    }
  }, [session?.user])

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleWorkspaceSelect = async (workspace: Workspace) => {
    setIsOpen(false)

    // Update the user's default workspace in the session and backend
    try {
      await fetch('/api/user/default-workspace', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workspaceId: workspace.id })
      })

      // Update local session
      await updateSession({ defaultWorkspaceId: workspace.id })
    } catch (err) {
      console.error('Failed to update default workspace:', err)
    }

    // Navigate to the workspace's projects page
    router.push(`/?workspace=${workspace.id}`)
  }

  const handleCreateWorkspace = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newWorkspaceName.trim()) return

    setCreating(true)
    setError(null)

    try {
      const res = await fetch('/api/workspaces', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newWorkspaceName.trim() })
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Failed to create workspace')
        return
      }

      // Add new workspace to list
      setWorkspaces(prev => [...prev, {
        id: data.workspace.id,
        name: data.workspace.name,
        userRole: 'WORKSPACE_ADMIN',
        memberCount: 1,
        projectCount: 0
      }])

      // Update session with new default workspace if needed
      if (!currentWorkspaceId) {
        await updateSession({ defaultWorkspaceId: data.workspace.id })
      }

      setShowCreateModal(false)
      setNewWorkspaceName('')

      // Navigate to new workspace
      router.push(`/?workspace=${data.workspace.id}`)
    } catch (err) {
      setError('Failed to create workspace')
    } finally {
      setCreating(false)
    }
  }

  const getRoleLabel = (role: string | null) => {
    switch (role) {
      case 'WORKSPACE_ADMIN': return 'Admin'
      case 'PROJECT_LEAD': return 'Lead'
      case 'PROJECT_SUPPORT': return 'Support'
      default: return ''
    }
  }

  const isActive = pathname === '/' || pathname.startsWith('/?workspace')

  if (loading) {
    return (
      <div className="px-3 py-1.5 text-xs font-medium text-gray-400">
        Loading...
      </div>
    )
  }

  // No workspaces - show create button
  if (workspaces.length === 0) {
    return (
      <>
        <button
          onClick={() => setShowCreateModal(true)}
          className="px-3 py-1.5 rounded-lg text-xs font-medium transition-colors bg-blue-600 text-white hover:bg-blue-700"
        >
          Create Workspace
        </button>
        {showCreateModal && (
          <CreateWorkspaceModal
            show={showCreateModal}
            onClose={() => setShowCreateModal(false)}
            name={newWorkspaceName}
            setName={setNewWorkspaceName}
            onSubmit={handleCreateWorkspace}
            creating={creating}
            error={error}
            workspaceCount={workspaces.length}
          />
        )}
      </>
    )
  }

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
          isActive
            ? 'bg-blue-50 text-blue-700'
            : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
        }`}
      >
        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
        </svg>
        <span className="max-w-[120px] truncate">{currentWorkspace?.name || 'Workspaces'}</span>
        <svg className={`w-3 h-3 transition-transform ${isOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute left-0 mt-1 w-64 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-50">
          {/* Switch workspace section */}
          {workspaces.length > 1 && (
            <div className="px-3 py-2">
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">
                Switch Workspace
              </p>
            </div>
          )}

          {/* Workspace list */}
          <div className="max-h-48 overflow-y-auto">
            {workspaces.filter(w => w.id !== currentWorkspaceId).map(workspace => (
              <button
                key={workspace.id}
                onClick={() => handleWorkspaceSelect(workspace)}
                className="w-full flex items-center justify-between px-3 py-2 text-left hover:bg-gray-50"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium truncate text-gray-900">
                      {workspace.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mt-0.5">
                    {workspace.userRole && (
                      <span className="text-[10px] text-gray-500">{getRoleLabel(workspace.userRole)}</span>
                    )}
                    <span className="text-[10px] text-gray-400">
                      {workspace.projectCount} project{workspace.projectCount !== 1 ? 's' : ''}
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>

          {/* Divider */}
          <div className="border-t border-gray-100 my-1" />

          {/* Create workspace button */}
          <button
            onClick={() => {
              setIsOpen(false)
              setShowCreateModal(true)
            }}
            className="w-full flex items-center gap-2 px-3 py-2 text-left text-sm text-blue-600 hover:bg-blue-50"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Create Workspace
          </button>
        </div>
      )}

      {/* Create Workspace Modal */}
      {showCreateModal && (
        <CreateWorkspaceModal
          show={showCreateModal}
          onClose={() => {
            setShowCreateModal(false)
            setError(null)
            setNewWorkspaceName('')
          }}
          name={newWorkspaceName}
          setName={setNewWorkspaceName}
          onSubmit={handleCreateWorkspace}
          creating={creating}
          error={error}
          workspaceCount={workspaces.length}
        />
      )}
    </div>
  )
}

interface CreateWorkspaceModalProps {
  show: boolean
  onClose: () => void
  name: string
  setName: (name: string) => void
  onSubmit: (e: React.FormEvent) => void
  creating: boolean
  error: string | null
  workspaceCount: number
}

function CreateWorkspaceModal({
  show,
  onClose,
  name,
  setName,
  onSubmit,
  creating,
  error,
  workspaceCount
}: CreateWorkspaceModalProps) {
  if (!show) return null

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md mx-4">
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Create New Workspace</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={onSubmit} className="p-4 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="workspace-name" className="block text-sm font-medium text-gray-700 mb-1">
              Workspace Name *
            </label>
            <input
              id="workspace-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Acme Consulting"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              disabled={creating}
              autoFocus
            />
          </div>

          <p className="text-xs text-gray-500">
            You will be the Workspace Admin and can invite team members after creation.
          </p>

          <p className="text-xs text-gray-400">
            Workspaces created: {workspaceCount} of 2
          </p>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
              disabled={creating}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!name.trim() || creating}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {creating ? 'Creating...' : 'Create Workspace'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
