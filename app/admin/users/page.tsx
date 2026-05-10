'use client'

import { useState, useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import { ConfirmationModal } from '@/components/ui/ConfirmationModal'
import { AlertModal } from '@/components/ui/AlertModal'
import { PromptModal } from '@/components/ui/PromptModal'

interface User {
  id: string
  email: string
  name: string | null
  company: string | null
  jobTitle: string | null
  role: string
  planTier?: 'SELF_SERVE' | 'INTERNAL_CONSULTANT'
  status: string
  emailVerified: string | null
  createdAt: string
  approvedAt: string | null
  _count: {
    ownedProjects: number
    projectMemberships: number
  }
}

// Modal state types
type ModalAction =
  | { type: 'approve'; userId: string }
  | { type: 'reject'; userId: string }
  | { type: 'suspend'; userId: string; currentStatus: string }
  | { type: 'delete'; userId: string; userEmail: string }
  | { type: 'resend'; userId: string }
  | { type: 'verify'; userId: string }
  | { type: 'role'; userId: string; newRole: string }

type AlertState = {
  isOpen: boolean
  type: 'success' | 'error'
  title: string
  message: string
}

export default function AdminUsersPage() {
  const searchParams = useSearchParams()
  const statusFilter = searchParams.get('status') || ''

  const [users, setUsers] = useState<User[]>([])
  const [pendingCount, setPendingCount] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [filter, setFilter] = useState(statusFilter)
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  // Modal states
  const [confirmModal, setConfirmModal] = useState<ModalAction | null>(null)
  const [promptModal, setPromptModal] = useState<ModalAction | null>(null)
  const [alertModal, setAlertModal] = useState<AlertState>({ isOpen: false, type: 'success', title: '', message: '' })

  const fetchUsers = async () => {
    try {
      const params = new URLSearchParams()
      if (filter) params.set('status', filter)

      const response = await fetch(`/api/admin/users?${params}`)
      const data = await response.json()

      if (response.ok) {
        setUsers(data.users)
        setPendingCount(data.pendingCount)
      }
    } catch (error) {
      console.error('Failed to fetch users:', error)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchUsers()
  }, [filter])

  const showAlert = (type: 'success' | 'error', title: string, message: string) => {
    setAlertModal({ isOpen: true, type, title, message })
  }

  const closeConfirmModal = () => setConfirmModal(null)
  const closePromptModal = () => setPromptModal(null)
  const closeAlertModal = () => setAlertModal(prev => ({ ...prev, isOpen: false }))

  // Action handlers
  const executeApprove = async (userId: string) => {
    closeConfirmModal()
    setActionLoading(userId)
    try {
      const response = await fetch(`/api/admin/users/${userId}/approve`, {
        method: 'POST',
      })

      if (response.ok) {
        await fetchUsers()
        showAlert('success', 'User Approved', 'The user has been approved successfully.')
      } else {
        const data = await response.json()
        showAlert('error', 'Approval Failed', data.error || 'Failed to approve user')
      }
    } catch (error) {
      showAlert('error', 'Approval Failed', 'Failed to approve user')
    } finally {
      setActionLoading(null)
    }
  }

  const executeReject = async (userId: string, reason: string) => {
    closePromptModal()
    setActionLoading(userId)
    try {
      const response = await fetch(`/api/admin/users/${userId}/reject`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason }),
      })

      if (response.ok) {
        await fetchUsers()
        showAlert('success', 'User Rejected', 'The user has been rejected.')
      } else {
        const data = await response.json()
        showAlert('error', 'Rejection Failed', data.error || 'Failed to reject user')
      }
    } catch (error) {
      showAlert('error', 'Rejection Failed', 'Failed to reject user')
    } finally {
      setActionLoading(null)
    }
  }

  const executeSuspend = async (userId: string, currentStatus: string) => {
    closeConfirmModal()
    const action = currentStatus === 'SUSPENDED' ? 'unsuspend' : 'suspend'
    setActionLoading(userId)
    try {
      const response = await fetch(`/api/admin/users/${userId}/suspend`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      })

      if (response.ok) {
        await fetchUsers()
        showAlert('success', action === 'suspend' ? 'User Suspended' : 'User Unsuspended',
          action === 'suspend' ? 'The user has been suspended.' : 'The user has been unsuspended.')
      } else {
        const data = await response.json()
        showAlert('error', `${action.charAt(0).toUpperCase() + action.slice(1)} Failed`, data.error || `Failed to ${action} user`)
      }
    } catch (error) {
      showAlert('error', `${action.charAt(0).toUpperCase() + action.slice(1)} Failed`, `Failed to ${action} user`)
    } finally {
      setActionLoading(null)
    }
  }

  const executeDelete = async (userId: string) => {
    closePromptModal()
    setActionLoading(userId)
    try {
      const response = await fetch(`/api/admin/users/${userId}/delete`, {
        method: 'DELETE',
      })

      if (response.ok) {
        await fetchUsers()
        showAlert('success', 'User Deleted', 'The user has been permanently deleted.')
      } else {
        const data = await response.json()
        showAlert('error', 'Deletion Failed', data.error || 'Failed to delete user')
      }
    } catch (error) {
      showAlert('error', 'Deletion Failed', 'Failed to delete user')
    } finally {
      setActionLoading(null)
    }
  }

  const executeResendVerification = async (userId: string) => {
    closeConfirmModal()
    setActionLoading(userId)
    try {
      const response = await fetch(`/api/admin/users/${userId}/resend-verification`, {
        method: 'POST',
      })

      const data = await response.json()
      if (response.ok) {
        showAlert('success', 'Email Sent', 'Verification email has been sent successfully.')
      } else {
        showAlert('error', 'Send Failed', data.error || 'Failed to send verification email')
      }
    } catch (error) {
      showAlert('error', 'Send Failed', 'Failed to send verification email')
    } finally {
      setActionLoading(null)
    }
  }

  const executeManualVerify = async (userId: string) => {
    closeConfirmModal()
    setActionLoading(userId)
    try {
      const response = await fetch(`/api/admin/users/${userId}/verify`, {
        method: 'POST',
      })

      const data = await response.json()
      if (response.ok) {
        showAlert('success', 'Email Verified', 'User email has been verified successfully.')
        await fetchUsers()
      } else {
        showAlert('error', 'Verification Failed', data.error || 'Failed to verify user')
      }
    } catch (error) {
      showAlert('error', 'Verification Failed', 'Failed to verify user')
    } finally {
      setActionLoading(null)
    }
  }

  const executeRoleChange = async (userId: string, newRole: string) => {
    closeConfirmModal()
    setActionLoading(userId)
    try {
      const response = await fetch(`/api/admin/users/${userId}/role`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: newRole }),
      })

      if (response.ok) {
        await fetchUsers()
        showAlert('success', 'Role Changed', `User role has been changed to ${newRole.replace('_', ' ')}.`)
      } else {
        const data = await response.json()
        showAlert('error', 'Role Change Failed', data.error || 'Failed to change user role')
      }
    } catch (error) {
      showAlert('error', 'Role Change Failed', 'Failed to change user role')
    } finally {
      setActionLoading(null)
    }
  }

  // Button click handlers - open modals
  const handleApprove = (userId: string) => {
    setConfirmModal({ type: 'approve', userId })
  }

  const handleReject = (userId: string) => {
    setPromptModal({ type: 'reject', userId })
  }

  const handleSuspend = (userId: string, currentStatus: string) => {
    setConfirmModal({ type: 'suspend', userId, currentStatus })
  }

  const handleDelete = (userId: string, userEmail: string) => {
    setPromptModal({ type: 'delete', userId, userEmail })
  }

  const handleResendVerification = (userId: string) => {
    setConfirmModal({ type: 'resend', userId })
  }

  const handleManualVerify = (userId: string) => {
    setConfirmModal({ type: 'verify', userId })
  }

  const handleRoleChange = (userId: string, newRole: string) => {
    setConfirmModal({ type: 'role', userId, newRole })
  }

  // Plan tier (orthogonal feature-gating dimension — fires immediately, no
  // confirm modal since the change is fully reversible and not destructive).
  const handlePlanTierChange = async (userId: string, newTier: string) => {
    setActionLoading(userId)
    try {
      const response = await fetch(`/api/admin/users/${userId}/plan-tier`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planTier: newTier }),
      })
      if (response.ok) {
        await fetchUsers()
        showAlert('success', 'Plan Tier Changed', `Plan tier set to ${newTier.replace('_', ' ').toLowerCase()}.`)
      } else {
        const data = await response.json()
        showAlert('error', 'Plan Tier Change Failed', data.error || 'Failed to change plan tier')
      }
    } catch {
      showAlert('error', 'Plan Tier Change Failed', 'Failed to change plan tier')
    } finally {
      setActionLoading(null)
    }
  }

  // Modal confirm handlers
  const handleConfirmModalConfirm = () => {
    if (!confirmModal) return
    switch (confirmModal.type) {
      case 'approve':
        executeApprove(confirmModal.userId)
        break
      case 'suspend':
        executeSuspend(confirmModal.userId, confirmModal.currentStatus)
        break
      case 'resend':
        executeResendVerification(confirmModal.userId)
        break
      case 'verify':
        executeManualVerify(confirmModal.userId)
        break
      case 'role':
        executeRoleChange(confirmModal.userId, confirmModal.newRole)
        break
    }
  }

  const handlePromptModalConfirm = (value: string) => {
    if (!promptModal) return
    switch (promptModal.type) {
      case 'reject':
        executeReject(promptModal.userId, value)
        break
      case 'delete':
        executeDelete(promptModal.userId)
        break
    }
  }

  // Get modal configuration based on current action
  const getConfirmModalConfig = () => {
    if (!confirmModal) return { title: '', message: '', variant: 'default' as const, confirmLabel: 'Confirm' }

    switch (confirmModal.type) {
      case 'approve':
        return {
          title: 'Approve User',
          message: 'Are you sure you want to approve this user? They will gain access to the platform.',
          variant: 'success' as const,
          confirmLabel: 'Approve',
        }
      case 'suspend':
        const isSuspended = confirmModal.currentStatus === 'SUSPENDED'
        return {
          title: isSuspended ? 'Unsuspend User' : 'Suspend User',
          message: isSuspended
            ? 'Are you sure you want to unsuspend this user? They will regain access to the platform.'
            : 'Are you sure you want to suspend this user? They will lose access to the platform.',
          variant: isSuspended ? 'success' as const : 'warning' as const,
          confirmLabel: isSuspended ? 'Unsuspend' : 'Suspend',
        }
      case 'resend':
        return {
          title: 'Resend Verification Email',
          message: 'A new verification email will be sent to this user.',
          variant: 'default' as const,
          confirmLabel: 'Send Email',
        }
      case 'verify':
        return {
          title: 'Manual Email Verification',
          message: 'This will manually verify the user\'s email, bypassing the normal email verification process. Use this only if the user is having trouble receiving verification emails.',
          variant: 'warning' as const,
          confirmLabel: 'Verify Email',
        }
      case 'role':
        return {
          title: 'Change User Role',
          message: `Are you sure you want to change this user's role to ${confirmModal.newRole.replace('_', ' ')}?`,
          variant: 'default' as const,
          confirmLabel: 'Change Role',
        }
      default:
        return { title: '', message: '', variant: 'default' as const, confirmLabel: 'Confirm' }
    }
  }

  const getPromptModalConfig = () => {
    if (!promptModal) return { title: '', message: '', variant: 'default' as const, placeholder: '', confirmLabel: 'Confirm', requiredValue: undefined, inputLabel: undefined }

    switch (promptModal.type) {
      case 'reject':
        return {
          title: 'Reject User',
          message: 'Please provide a reason for rejection (optional). The user will be notified.',
          variant: 'danger' as const,
          placeholder: 'Reason for rejection...',
          confirmLabel: 'Reject User',
          requiredValue: undefined,
          inputLabel: 'Reason (optional)',
        }
      case 'delete':
        return {
          title: 'Delete User',
          message: `This action is PERMANENT and cannot be undone. The user will need to re-register. Type the user's email to confirm:`,
          variant: 'danger' as const,
          placeholder: promptModal.userEmail,
          confirmLabel: 'Delete User',
          requiredValue: promptModal.userEmail,
          inputLabel: `Type "${promptModal.userEmail}" to confirm`,
        }
      default:
        return { title: '', message: '', variant: 'default' as const, placeholder: '', confirmLabel: 'Confirm', requiredValue: undefined, inputLabel: undefined }
    }
  }

  const confirmConfig = getConfirmModalConfig()
  const promptConfig = getPromptModalConfig()

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      PENDING_APPROVAL: 'bg-yellow-100 text-yellow-700',
      ACTIVE: 'bg-green-100 text-green-700',
      SUSPENDED: 'bg-orange-100 text-orange-700',
      DEACTIVATED: 'bg-red-100 text-red-700',
    }
    const labels: Record<string, string> = {
      PENDING_APPROVAL: 'Pending',
      ACTIVE: 'Active',
      SUSPENDED: 'Suspended',
      DEACTIVATED: 'Deactivated',
    }
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${styles[status] || 'bg-gray-100 text-gray-700'}`}>
        {labels[status] || status}
      </span>
    )
  }

  const getRoleBadge = (role: string) => {
    const styles: Record<string, string> = {
      ADMIN: 'bg-red-100 text-red-700',
      PROJECT_LEAD: 'bg-blue-100 text-blue-700',
      PROJECT_SUPPORT: 'bg-purple-100 text-purple-700',
    }
    const labels: Record<string, string> = {
      ADMIN: 'Admin',
      PROJECT_LEAD: 'Lead',
      PROJECT_SUPPORT: 'Support',
    }
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${styles[role] || 'bg-gray-100 text-gray-700'}`}>
        {labels[role] || role}
      </span>
    )
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">User Management</h1>
          <p className="text-slate-600 text-sm mt-1">
            Manage user registrations and access
          </p>
        </div>
        {pendingCount > 0 && (
          <div className="bg-yellow-50 border border-yellow-200 text-yellow-700 px-4 py-2 rounded-lg text-sm">
            <strong>{pendingCount}</strong> user(s) pending approval
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg border border-slate-200 p-4 mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
          <span className="text-sm font-medium text-slate-700 whitespace-nowrap">Filter by status:</span>
          <div className="flex flex-wrap gap-2">
            {['', 'PENDING_APPROVAL', 'ACTIVE', 'SUSPENDED', 'DEACTIVATED'].map((status) => (
              <button
                key={status}
                onClick={() => setFilter(status)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  filter === status
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {status === '' ? 'All' : status.replace('_', ' ').toLowerCase().replace(/\b\w/g, l => l.toUpperCase())}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Users - Card layout for mobile/tablet, Table for desktop */}
      {users.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-12 text-center text-slate-500">
          No users found
        </div>
      ) : (
        <>
          {/* Mobile/Tablet Card Layout */}
          <div className="xl:hidden space-y-4">
            {users.map((user) => (
              <div key={user.id} className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
                {/* Header: Name, Status, Role */}
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-slate-900 truncate">{user.name || 'No name'}</h3>
                    <p className="text-sm text-slate-500 truncate">{user.email}</p>
                    {(user.company || user.jobTitle) && (
                      <p className="text-xs text-slate-400 mt-0.5 truncate">
                        {[user.jobTitle, user.company].filter(Boolean).join(' at ')}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-col items-end gap-1.5">
                    {getStatusBadge(user.status)}
                    {!user.emailVerified && user.status === 'PENDING_APPROVAL' && (
                      <span className="text-xs text-orange-600">Not verified</span>
                    )}
                  </div>
                </div>

                {/* Info Row */}
                <div className="flex flex-wrap items-center gap-3 text-sm text-slate-600 mb-4 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-1.5">
                    <span className="text-slate-400">Role:</span>
                    {user.role === 'ADMIN' ? (
                      getRoleBadge(user.role)
                    ) : (
                      <select
                        value={user.role}
                        onChange={(e) => handleRoleChange(user.id, e.target.value)}
                        disabled={actionLoading === user.id}
                        className="text-xs font-medium px-2 py-1 rounded border border-slate-300 bg-white disabled:opacity-50"
                      >
                        <option value="PROJECT_LEAD">Lead</option>
                        <option value="PROJECT_SUPPORT">Support</option>
                        <option value="ADMIN">Admin</option>
                      </select>
                    )}
                  </div>
                  <span className="text-slate-300">|</span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-slate-400">Plan:</span>
                    <select
                      value={user.planTier || 'SELF_SERVE'}
                      onChange={(e) => handlePlanTierChange(user.id, e.target.value)}
                      disabled={actionLoading === user.id}
                      className="text-xs font-medium px-2 py-1 rounded border border-slate-300 bg-white disabled:opacity-50"
                      title="Plan tier — gates which roads (upload/template/import) appear in the unified chat shell"
                    >
                      <option value="SELF_SERVE">Self-serve</option>
                      <option value="INTERNAL_CONSULTANT">Internal consultant</option>
                    </select>
                  </div>
                  <span className="text-slate-300">|</span>
                  <span>{user._count.ownedProjects} projects</span>
                  <span className="text-slate-300">|</span>
                  <span>{new Date(user.createdAt).toLocaleDateString()}</span>
                </div>

                {/* Actions */}
                <div className="flex flex-wrap gap-2">
                  {!user.emailVerified && (
                    <>
                      <button
                        onClick={() => handleResendVerification(user.id)}
                        disabled={actionLoading === user.id}
                        className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded text-sm font-medium disabled:opacity-50"
                      >
                        Resend Email
                      </button>
                      <button
                        onClick={() => handleManualVerify(user.id)}
                        disabled={actionLoading === user.id}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded text-sm font-medium disabled:opacity-50"
                      >
                        Verify
                      </button>
                    </>
                  )}
                  {user.status === 'PENDING_APPROVAL' && user.emailVerified && (
                    <>
                      <button
                        onClick={() => handleApprove(user.id)}
                        disabled={actionLoading === user.id}
                        className="bg-green-600 hover:bg-green-700 text-white px-3 py-1.5 rounded text-sm font-medium disabled:opacity-50"
                      >
                        Approve
                      </button>
                      <button
                        onClick={() => handleReject(user.id)}
                        disabled={actionLoading === user.id}
                        className="bg-red-600 hover:bg-red-700 text-white px-3 py-1.5 rounded text-sm font-medium disabled:opacity-50"
                      >
                        Reject
                      </button>
                    </>
                  )}
                  {user.status === 'ACTIVE' && user.role !== 'ADMIN' && (
                    <button
                      onClick={() => handleSuspend(user.id, user.status)}
                      disabled={actionLoading === user.id}
                      className="bg-orange-600 hover:bg-orange-700 text-white px-3 py-1.5 rounded text-sm font-medium disabled:opacity-50"
                    >
                      Suspend
                    </button>
                  )}
                  {user.status === 'SUSPENDED' && (
                    <button
                      onClick={() => handleSuspend(user.id, user.status)}
                      disabled={actionLoading === user.id}
                      className="bg-green-600 hover:bg-green-700 text-white px-3 py-1.5 rounded text-sm font-medium disabled:opacity-50"
                    >
                      Unsuspend
                    </button>
                  )}
                  {user.role !== 'ADMIN' && (
                    <button
                      onClick={() => handleDelete(user.id, user.email)}
                      disabled={actionLoading === user.id}
                      className="bg-slate-600 hover:bg-slate-700 text-white px-3 py-1.5 rounded text-sm font-medium disabled:opacity-50"
                    >
                      Delete
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table Layout */}
          <div className="hidden xl:block bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">User</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Role</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Projects</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Registered</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-slate-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-slate-200">
                {users.map((user) => (
                  <tr key={user.id} className="hover:bg-slate-50">
                    <td className="px-6 py-4">
                      <div>
                        <div className="font-medium text-slate-900">{user.name || 'No name'}</div>
                        <div className="text-sm text-slate-500">{user.email}</div>
                        {(user.company || user.jobTitle) && (
                          <div className="text-xs text-slate-400 mt-1">
                            {[user.jobTitle, user.company].filter(Boolean).join(' at ')}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col gap-1">
                        {user.role === 'ADMIN' ? (
                          getRoleBadge(user.role)
                        ) : (
                          <select
                            value={user.role}
                            onChange={(e) => handleRoleChange(user.id, e.target.value)}
                            disabled={actionLoading === user.id}
                            className="text-xs font-medium px-2 py-1 rounded border border-slate-300 bg-white disabled:opacity-50 cursor-pointer"
                          >
                            <option value="PROJECT_LEAD">Lead Consultant</option>
                            <option value="PROJECT_SUPPORT">Support Consultant</option>
                            <option value="ADMIN">Admin</option>
                          </select>
                        )}
                        <select
                          value={user.planTier || 'SELF_SERVE'}
                          onChange={(e) => handlePlanTierChange(user.id, e.target.value)}
                          disabled={actionLoading === user.id}
                          className="text-xs font-medium px-2 py-1 rounded border border-slate-300 bg-white disabled:opacity-50 cursor-pointer"
                          title="Plan tier — gates which roads (upload/template/import) appear in the unified chat shell"
                        >
                          <option value="SELF_SERVE">Self-serve</option>
                          <option value="INTERNAL_CONSULTANT">Internal consultant</option>
                        </select>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col gap-1">
                        {getStatusBadge(user.status)}
                        {!user.emailVerified && user.status === 'PENDING_APPROVAL' && (
                          <span className="text-xs text-orange-600">Email not verified</span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600">
                      {user._count.ownedProjects} owned, {user._count.projectMemberships} member
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-500">
                      {new Date(user.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-2 flex-wrap">
                        {!user.emailVerified && (
                          <>
                            <button
                              onClick={() => handleResendVerification(user.id)}
                              disabled={actionLoading === user.id}
                              className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded text-sm font-medium disabled:opacity-50"
                            >
                              Resend Email
                            </button>
                            <button
                              onClick={() => handleManualVerify(user.id)}
                              disabled={actionLoading === user.id}
                              className="bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded text-sm font-medium disabled:opacity-50"
                            >
                              Verify
                            </button>
                          </>
                        )}
                        {user.status === 'PENDING_APPROVAL' && user.emailVerified && (
                          <>
                            <button
                              onClick={() => handleApprove(user.id)}
                              disabled={actionLoading === user.id}
                              className="bg-green-600 hover:bg-green-700 text-white px-3 py-1.5 rounded text-sm font-medium disabled:opacity-50"
                            >
                              {actionLoading === user.id ? '...' : 'Approve'}
                            </button>
                            <button
                              onClick={() => handleReject(user.id)}
                              disabled={actionLoading === user.id}
                              className="bg-red-600 hover:bg-red-700 text-white px-3 py-1.5 rounded text-sm font-medium disabled:opacity-50"
                            >
                              Reject
                            </button>
                          </>
                        )}
                        {user.status === 'ACTIVE' && user.role !== 'ADMIN' && (
                          <button
                            onClick={() => handleSuspend(user.id, user.status)}
                            disabled={actionLoading === user.id}
                            className="bg-orange-600 hover:bg-orange-700 text-white px-3 py-1.5 rounded text-sm font-medium disabled:opacity-50"
                          >
                            Suspend
                          </button>
                        )}
                        {user.status === 'SUSPENDED' && (
                          <button
                            onClick={() => handleSuspend(user.id, user.status)}
                            disabled={actionLoading === user.id}
                            className="bg-green-600 hover:bg-green-700 text-white px-3 py-1.5 rounded text-sm font-medium disabled:opacity-50"
                          >
                            Unsuspend
                          </button>
                        )}
                        {user.role !== 'ADMIN' && (
                          <button
                            onClick={() => handleDelete(user.id, user.email)}
                            disabled={actionLoading === user.id}
                            className="bg-slate-600 hover:bg-slate-700 text-white px-3 py-1.5 rounded text-sm font-medium disabled:opacity-50"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Confirmation Modal */}
      <ConfirmationModal
        isOpen={!!confirmModal}
        onClose={closeConfirmModal}
        onConfirm={handleConfirmModalConfirm}
        title={confirmConfig.title}
        message={confirmConfig.message}
        variant={confirmConfig.variant}
        confirmLabel={confirmConfig.confirmLabel}
        isLoading={!!actionLoading}
      />

      {/* Prompt Modal (for reject reason and delete confirmation) */}
      <PromptModal
        isOpen={!!promptModal}
        onClose={closePromptModal}
        onConfirm={handlePromptModalConfirm}
        title={promptConfig.title}
        message={promptConfig.message}
        variant={promptConfig.variant}
        placeholder={promptConfig.placeholder}
        confirmLabel={promptConfig.confirmLabel}
        requiredValue={promptConfig.requiredValue}
        inputLabel={promptConfig.inputLabel}
        isLoading={!!actionLoading}
      />

      {/* Alert Modal (for success/error messages) */}
      <AlertModal
        isOpen={alertModal.isOpen}
        onClose={closeAlertModal}
        title={alertModal.title}
        message={alertModal.message}
        type={alertModal.type}
      />
    </div>
  )
}
