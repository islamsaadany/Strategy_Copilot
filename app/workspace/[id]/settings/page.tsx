'use client'

import { useState, useEffect, use } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { Header } from '@/components/layout/Header'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { Alert } from '@/components/ui/Alert'

interface Member {
  id: string
  userId: string
  user: {
    id: string
    name: string | null
    email: string
    image: string | null
  }
  role: string
  joinedAt: string
}

interface WorkspaceProject {
  id: string
  name: string
  description: string | null
  createdAt: string
  archivedAt: string | null
  isVisibleToLeads: boolean
  owner: {
    id: string
    name: string | null
    email: string
  } | null
  progress: {
    overall: number
  }
}

interface Workspace {
  id: string
  name: string
  description: string | null
  createdAt: string
  userRole: string
  memberCount: number
  projectCount: number
  maxProjectsPerUser: number
  allowedPhases: string[]
  createdBy: {
    name: string | null
    email: string
  }
}

type Tab = 'general' | 'members' | 'permissions' | 'projects' | 'danger'

export default function WorkspaceSettingsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: workspaceId } = use(params)
  const router = useRouter()
  const { data: session } = useSession()

  // State
  const [workspace, setWorkspace] = useState<Workspace | null>(null)
  const [members, setMembers] = useState<Member[]>([])
  const [projects, setProjects] = useState<WorkspaceProject[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<Tab>('general')
  const [togglingVisibility, setTogglingVisibility] = useState<string | null>(null)
  const [archivingProject, setArchivingProject] = useState<string | null>(null)

  // Form state
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [saving, setSaving] = useState(false)

  // Member management state
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteRole, setInviteRole] = useState<'WORKSPACE_ADMIN' | 'PROJECT_LEAD' | 'PROJECT_SUPPORT'>('PROJECT_LEAD')
  const [inviting, setInviting] = useState(false)
  const [updatingMember, setUpdatingMember] = useState<string | null>(null)
  const [removingMember, setRemovingMember] = useState<string | null>(null)

  // Permissions state
  const [maxProjectsPerUser, setMaxProjectsPerUser] = useState(0)
  const [allowedPhases, setAllowedPhases] = useState<string[]>(['foundation', 'analysis', 'strategy', 'plans'])
  const [savingPermissions, setSavingPermissions] = useState(false)

  // Archive state
  const [archiveConfirm, setArchiveConfirm] = useState('')
  const [archiving, setArchiving] = useState(false)

  const isSuperUser = session?.user?.platformRole === 'SUPER_USER'
  const isWorkspaceAdmin = workspace?.userRole === 'WORKSPACE_ADMIN'
  const canManage = isSuperUser || isWorkspaceAdmin

  // Fetch workspace data
  useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetch workspace details
        const wsRes = await fetch(`/api/workspaces/${workspaceId}`)
        const wsData = await wsRes.json()

        if (!wsRes.ok) {
          setError(wsData.error || 'Failed to load workspace')
          setLoading(false)
          return
        }

        setWorkspace(wsData.workspace)
        setName(wsData.workspace.name)
        setDescription(wsData.workspace.description || '')
        setMaxProjectsPerUser(wsData.workspace.maxProjectsPerUser ?? 0)
        setAllowedPhases(wsData.workspace.allowedPhases ?? ['foundation', 'analysis', 'strategy', 'plans'])

        // Fetch members
        const membersRes = await fetch(`/api/workspaces/${workspaceId}/members`)
        const membersData = await membersRes.json()

        if (membersRes.ok) {
          setMembers(membersData.members || [])
        }

        // Fetch projects (all projects including archived for admin view)
        const projectsRes = await fetch(`/api/workspaces/${workspaceId}/projects?showMyProjects=false&showArchived=false`)
        const projectsData = await projectsRes.json()

        if (projectsRes.ok) {
          setProjects(projectsData.projects || [])
        }
      } catch (err) {
        setError('Failed to connect to server')
      } finally {
        setLoading(false)
      }
    }

    if (session?.user) {
      fetchData()
    }
  }, [workspaceId, session?.user])

  const handleSaveGeneral = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return

    setSaving(true)
    setError(null)
    setSuccess(null)

    try {
      const res = await fetch(`/api/workspaces/${workspaceId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim() || null
        })
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Failed to save changes')
      } else {
        setWorkspace(prev => prev ? { ...prev, name: name.trim(), description: description.trim() || null } : null)
        setSuccess('Settings saved successfully')
      }
    } catch (err) {
      setError('Failed to save changes')
    } finally {
      setSaving(false)
    }
  }

  const handleInviteMember = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!inviteEmail.trim()) return

    setInviting(true)
    setError(null)
    setSuccess(null)

    try {
      const res = await fetch(`/api/workspaces/${workspaceId}/members`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: inviteEmail.trim(),
          role: inviteRole
        })
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Failed to add member')
      } else {
        if (data.member) {
          setMembers(prev => [...prev, data.member])
          setSuccess('Member added successfully')
        } else if (data.invitation) {
          setSuccess('Invitation sent successfully')
        }
        setInviteEmail('')
      }
    } catch (err) {
      setError('Failed to add member')
    } finally {
      setInviting(false)
    }
  }

  const handleUpdateMemberRole = async (memberId: string, userId: string, newRole: string) => {
    setUpdatingMember(memberId)
    setError(null)

    try {
      const res = await fetch(`/api/workspaces/${workspaceId}/members/${userId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: newRole })
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Failed to update role')
      } else {
        setMembers(prev => prev.map(m =>
          m.id === memberId ? { ...m, role: newRole } : m
        ))
      }
    } catch (err) {
      setError('Failed to update role')
    } finally {
      setUpdatingMember(null)
    }
  }

  const handleRemoveMember = async (memberId: string, userId: string) => {
    if (!confirm('Are you sure you want to remove this member?')) return

    setRemovingMember(memberId)
    setError(null)

    try {
      const res = await fetch(`/api/workspaces/${workspaceId}/members/${userId}`, {
        method: 'DELETE'
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Failed to remove member')
      } else {
        setMembers(prev => prev.filter(m => m.id !== memberId))
        setSuccess('Member removed successfully')
      }
    } catch (err) {
      setError('Failed to remove member')
    } finally {
      setRemovingMember(null)
    }
  }

  const handleArchiveWorkspace = async () => {
    if (archiveConfirm !== workspace?.name) return

    setArchiving(true)
    setError(null)

    try {
      const res = await fetch(`/api/workspaces/${workspaceId}`, {
        method: 'DELETE'
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Failed to archive workspace')
      } else {
        router.push('/')
      }
    } catch (err) {
      setError('Failed to archive workspace')
    } finally {
      setArchiving(false)
    }
  }

  const handleToggleVisibility = async (projectId: string, currentVisibility: boolean) => {
    setTogglingVisibility(projectId)
    setError(null)

    try {
      const res = await fetch(`/api/workspaces/${workspaceId}/projects/${projectId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isVisibleToLeads: !currentVisibility })
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Failed to update visibility')
      } else {
        setProjects(prev => prev.map(p =>
          p.id === projectId ? { ...p, isVisibleToLeads: !currentVisibility } : p
        ))
      }
    } catch (err) {
      setError('Failed to update visibility')
    } finally {
      setTogglingVisibility(null)
    }
  }

  const handleArchiveProject = async (projectId: string) => {
    if (!confirm('Are you sure you want to archive this project?')) return

    setArchivingProject(projectId)
    setError(null)

    try {
      const res = await fetch(`/api/projects/${projectId}/archive`, {
        method: 'POST'
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Failed to archive project')
      } else {
        setProjects(prev => prev.filter(p => p.id !== projectId))
        setSuccess('Project archived successfully')
      }
    } catch (err) {
      setError('Failed to archive project')
    } finally {
      setArchivingProject(null)
    }
  }

  const handleSavePermissions = async () => {
    setSavingPermissions(true)
    setError(null)
    setSuccess(null)

    try {
      const res = await fetch(`/api/workspaces/${workspaceId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          maxProjectsPerUser,
          allowedPhases,
        })
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Failed to save permissions')
      } else {
        setWorkspace(prev => prev ? {
          ...prev,
          maxProjectsPerUser: data.workspace.maxProjectsPerUser,
          allowedPhases: data.workspace.allowedPhases,
        } : null)
        setSuccess('Permissions saved successfully')
      }
    } catch (err) {
      setError('Failed to save permissions')
    } finally {
      setSavingPermissions(false)
    }
  }

  const togglePhase = (phase: string) => {
    setAllowedPhases(prev =>
      prev.includes(phase)
        ? prev.filter(p => p !== phase)
        : [...prev, phase]
    )
  }

  const getRoleLabel = (role: string) => {
    switch (role) {
      case 'WORKSPACE_ADMIN': return 'Admin'
      case 'PROJECT_LEAD': return 'Lead'
      case 'PROJECT_SUPPORT': return 'Support'
      default: return role
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading settings...</p>
          </div>
        </div>
      </div>
    )
  }

  if (!workspace) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="max-w-4xl mx-auto px-4 py-12">
          <Alert type="error" message={error || 'Workspace not found'} />
        </div>
      </div>
    )
  }

  if (!canManage) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="max-w-4xl mx-auto px-4 py-12">
          <Alert type="error" message="You don't have permission to access workspace settings" />
        </div>
      </div>
    )
  }

  const tabs: { id: Tab; label: string }[] = [
    { id: 'general', label: 'General' },
    { id: 'members', label: 'Members' },
    { id: 'permissions', label: 'Permissions' },
    { id: 'projects', label: 'Projects' },
    { id: 'danger', label: 'Danger Zone' }
  ]

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex items-center gap-4 mb-6">
          <button
            onClick={() => router.push(`/?workspace=${workspaceId}`)}
            className="text-gray-500 hover:text-gray-700"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Workspace Settings</h1>
            <p className="text-sm text-gray-600">{workspace.name}</p>
          </div>
        </div>

        {/* Alerts */}
        {error && (
          <div className="mb-6">
            <Alert type="error" message={error} onClose={() => setError(null)} />
          </div>
        )}
        {success && (
          <div className="mb-6">
            <Alert type="success" message={success} onClose={() => setSuccess(null)} />
          </div>
        )}

        {/* Tabs */}
        <div className="border-b border-gray-200 mb-6">
          <nav className="-mb-px flex gap-6">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-3 border-b-2 text-sm font-medium transition-colors ${
                  activeTab === tab.id
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                } ${tab.id === 'danger' ? 'text-red-600 hover:text-red-700' : ''}`}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Tab Content */}
        {activeTab === 'general' && (
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">General Settings</h2>

            <form onSubmit={handleSaveGeneral} className="space-y-4">
              <div>
                <Input
                  label="Workspace Name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter workspace name"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description (optional)
                </label>
                <Textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Brief description of this workspace"
                  rows={3}
                />
              </div>

              <div className="pt-4 border-t border-gray-200">
                <div className="flex items-center gap-4 text-sm text-gray-500">
                  <span>Created by {workspace.createdBy.name || workspace.createdBy.email}</span>
                  <span>•</span>
                  <span>{new Date(workspace.createdAt).toLocaleDateString()}</span>
                </div>
              </div>

              <div className="flex justify-end pt-4">
                <Button type="submit" isLoading={saving} disabled={!name.trim()}>
                  Save Changes
                </Button>
              </div>
            </form>
          </div>
        )}

        {activeTab === 'members' && (
          <div className="space-y-6">
            {/* Invite Form */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Add Member</h2>

              <form onSubmit={handleInviteMember} className="flex gap-3">
                <div className="flex-1">
                  <Input
                    type="email"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="Enter email address"
                    required
                  />
                </div>

                <select
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value as typeof inviteRole)}
                  className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="WORKSPACE_ADMIN">Admin</option>
                  <option value="PROJECT_LEAD">Lead</option>
                  <option value="PROJECT_SUPPORT">Support</option>
                </select>

                <Button type="submit" isLoading={inviting}>
                  Add
                </Button>
              </form>

              <p className="mt-2 text-xs text-gray-500">
                If the user exists, they'll be added immediately. Otherwise, an invitation will be sent.
              </p>
            </div>

            {/* Members List */}
            <div className="bg-white rounded-lg border border-gray-200">
              <div className="px-6 py-4 border-b border-gray-200">
                <h2 className="text-lg font-semibold text-gray-900">
                  Members ({members.length})
                </h2>
              </div>

              <div className="divide-y divide-gray-100">
                {members.map(member => (
                  <div key={member.id} className="px-6 py-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center text-sm font-medium text-gray-600">
                        {member.user.name?.[0]?.toUpperCase() || member.user.email[0].toUpperCase()}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-900">
                          {member.user.name || member.user.email}
                          {member.userId === session?.user?.id && (
                            <span className="ml-2 text-xs text-gray-500">(you)</span>
                          )}
                        </p>
                        <p className="text-xs text-gray-500">{member.user.email}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <select
                        value={member.role}
                        onChange={(e) => handleUpdateMemberRole(member.id, member.userId, e.target.value)}
                        disabled={updatingMember === member.id || member.userId === session?.user?.id}
                        className="px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
                      >
                        <option value="WORKSPACE_ADMIN">Admin</option>
                        <option value="PROJECT_LEAD">Lead</option>
                        <option value="PROJECT_SUPPORT">Support</option>
                      </select>

                      {member.userId !== session?.user?.id && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleRemoveMember(member.id, member.userId)}
                          disabled={removingMember === member.id}
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        >
                          {removingMember === member.id ? (
                            <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                            </svg>
                          ) : (
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          )}
                        </Button>
                      )}
                    </div>
                  </div>
                ))}

                {members.length === 0 && (
                  <div className="px-6 py-8 text-center text-gray-500">
                    No members yet. Add someone using the form above.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'permissions' && (
          <div className="space-y-6">
            {/* Project Limit */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-1">Project Limit Per User</h2>
              <p className="text-sm text-gray-500 mb-4">
                Set the maximum number of projects each user can create in this workspace. Set to 0 for unlimited.
                Workspace admins and super users are exempt from this limit.
              </p>

              <div className="flex items-center gap-3">
                <input
                  type="number"
                  min={0}
                  value={maxProjectsPerUser}
                  onChange={(e) => setMaxProjectsPerUser(Math.max(0, parseInt(e.target.value) || 0))}
                  className="w-24 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <span className="text-sm text-gray-500">
                  {maxProjectsPerUser === 0 ? 'Unlimited' : `${maxProjectsPerUser} project${maxProjectsPerUser === 1 ? '' : 's'} per user`}
                </span>
              </div>
            </div>

            {/* Phase Access Control */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-1">Phase Access</h2>
              <p className="text-sm text-gray-500 mb-4">
                Choose which planning phases users in this workspace can access.
                Disabled phases will appear locked in the project sidebar.
              </p>

              <div className="space-y-3">
                {[
                  { id: 'foundation', label: '1. Strategic Foundation', description: 'Who We Are, Purpose, Winning Aspiration, North Star, Core Values', icon: '🏗️' },
                  { id: 'analysis', label: '2. Situational Analysis', description: 'SWOT Analysis, Document Upload, Department Analysis', icon: '📊' },
                  { id: 'strategy', label: '3. Strategy Selection', description: 'Corporate, Competitive, Directional Strategy, Core Capabilities', icon: '🎯' },
                  { id: 'plans', label: '4. Execution & Objectives', description: 'Tactical Plans, Corporate & Functional Objectives', icon: '📋' },
                ].map(phase => (
                  <label
                    key={phase.id}
                    className={`flex items-start gap-3 p-4 rounded-lg border cursor-pointer transition-colors ${
                      allowedPhases.includes(phase.id)
                        ? 'border-blue-200 bg-blue-50'
                        : 'border-gray-200 bg-gray-50'
                    }`}
                  >
                    <div className="pt-0.5">
                      <input
                        type="checkbox"
                        checked={allowedPhases.includes(phase.id)}
                        onChange={() => togglePhase(phase.id)}
                        className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                      />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-base">{phase.icon}</span>
                        <span className="text-sm font-medium text-gray-900">{phase.label}</span>
                      </div>
                      <p className="text-xs text-gray-500 mt-0.5">{phase.description}</p>
                    </div>
                  </label>
                ))}
              </div>

              {allowedPhases.length === 0 && (
                <div className="mt-3 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                  <p className="text-sm text-amber-700">
                    At least one phase should be enabled, otherwise users won&apos;t be able to do any work.
                  </p>
                </div>
              )}
            </div>

            {/* Save Button */}
            <div className="flex justify-end">
              <Button onClick={handleSavePermissions} isLoading={savingPermissions}>
                Save Permissions
              </Button>
            </div>
          </div>
        )}

        {activeTab === 'projects' && (
          <div className="bg-white rounded-lg border border-gray-200">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-900">
                Workspace Projects ({projects.length})
              </h2>
              <p className="text-sm text-gray-500 mt-1">
                Manage project visibility and status
              </p>
            </div>

            {projects.length === 0 ? (
              <div className="px-6 py-12 text-center text-gray-500">
                <svg className="w-12 h-12 mx-auto mb-3 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <p>No projects in this workspace yet.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Project
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Owner
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Progress
                      </th>
                      <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Visible to Leads
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {projects.map(project => (
                      <tr key={project.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4">
                          <div>
                            <p className="text-sm font-medium text-gray-900">{project.name}</p>
                            {project.description && (
                              <p className="text-xs text-gray-500 truncate max-w-xs">{project.description}</p>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          {project.owner ? (
                            <div className="flex items-center gap-2">
                              <div className="w-7 h-7 rounded-full bg-gray-200 flex items-center justify-center text-xs font-medium text-gray-600">
                                {project.owner.name?.[0]?.toUpperCase() || project.owner.email[0].toUpperCase()}
                              </div>
                              <span className="text-sm text-gray-700">
                                {project.owner.name || project.owner.email}
                              </span>
                            </div>
                          ) : (
                            <span className="text-sm text-gray-400">No owner</span>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <div className="flex-1 max-w-[80px] h-2 bg-gray-100 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-blue-500 rounded-full"
                                style={{ width: `${project.progress?.overall || 0}%` }}
                              />
                            </div>
                            <span className="text-xs text-gray-500">{project.progress?.overall || 0}%</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <button
                            onClick={() => handleToggleVisibility(project.id, project.isVisibleToLeads)}
                            disabled={togglingVisibility === project.id}
                            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                              project.isVisibleToLeads ? 'bg-green-500' : 'bg-gray-300'
                            } ${togglingVisibility === project.id ? 'opacity-50' : ''}`}
                          >
                            <span
                              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                                project.isVisibleToLeads ? 'translate-x-6' : 'translate-x-1'
                              }`}
                            />
                          </button>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button
                            onClick={() => handleArchiveProject(project.id)}
                            disabled={archivingProject === project.id}
                            className="text-xs text-amber-600 hover:text-amber-700 font-medium disabled:opacity-50"
                          >
                            {archivingProject === project.id ? 'Archiving...' : 'Archive'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeTab === 'danger' && (
          <div className="bg-white rounded-lg border border-red-200 p-6">
            <h2 className="text-lg font-semibold text-red-600 mb-2">Archive Workspace</h2>
            <p className="text-sm text-gray-600 mb-4">
              Archiving a workspace will hide it from view but preserve all data.
              Archived workspaces can be restored by a super user.
            </p>

            <div className="bg-red-50 rounded-lg p-4 mb-4">
              <p className="text-sm text-red-700">
                <strong>Warning:</strong> This will archive all projects within this workspace.
                Members will lose access until the workspace is restored.
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Type <span className="font-mono text-red-600">{workspace.name}</span> to confirm
                </label>
                <Input
                  value={archiveConfirm}
                  onChange={(e) => setArchiveConfirm(e.target.value)}
                  placeholder="Type workspace name to confirm"
                  className="max-w-md"
                />
              </div>

              <Button
                variant="outline"
                onClick={handleArchiveWorkspace}
                disabled={archiveConfirm !== workspace.name || archiving}
                isLoading={archiving}
                className="text-red-600 border-red-300 hover:bg-red-50"
              >
                Archive Workspace
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
