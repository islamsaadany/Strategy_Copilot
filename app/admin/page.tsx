'use client'

import { useState, useEffect, useRef } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { ConfirmationModal } from '@/components/ui/ConfirmationModal'
import { AlertModal } from '@/components/ui/AlertModal'
import { PromptModal } from '@/components/ui/PromptModal'

interface User {
  id: string
  email: string
  firstName: string | null
  lastName: string | null
  name: string | null
  company: string | null
  jobTitle: string | null
  role: string
  status: string
  emailVerified: string | null
  createdAt: string
  approvedAt: string | null
  _count: {
    ownedProjects: number
    projectMemberships: number
  }
}

interface StatusCounts {
  registered: number
  verified: number
  active: number
  suspended: number
  total: number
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

export default function AdminDashboard() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const statusFilter = searchParams.get('status') || ''

  const [users, setUsers] = useState<User[]>([])
  const [counts, setCounts] = useState<StatusCounts>({
    registered: 0,
    verified: 0,
    active: 0,
    suspended: 0,
    total: 0,
  })
  const [isLoading, setIsLoading] = useState(true)
  const [filter, setFilter] = useState(statusFilter)
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  const [openDropdown, setOpenDropdown] = useState<string | null>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)

  // Modal states
  const [confirmModal, setConfirmModal] = useState<ModalAction | null>(null)
  const [promptModal, setPromptModal] = useState<ModalAction | null>(null)
  const [alertModal, setAlertModal] = useState<AlertState>({
    isOpen: false,
    type: 'success',
    title: '',
    message: '',
  })

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setOpenDropdown(null)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const fetchUsers = async () => {
    try {
      const params = new URLSearchParams()
      if (filter) params.set('status', filter)

      const response = await fetch(`/api/admin/users?${params}`)
      const data = await response.json()

      if (response.ok) {
        setUsers(data.users)
        if (data.counts) {
          setCounts(data.counts)
        }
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

  const handleFilterChange = (newFilter: string) => {
    setFilter(newFilter)
    const url = newFilter ? `/admin?status=${newFilter}` : '/admin'
    router.push(url)
  }

  const showAlert = (type: 'success' | 'error', title: string, message: string) => {
    setAlertModal({ isOpen: true, type, title, message })
  }

  const closeConfirmModal = () => setConfirmModal(null)
  const closePromptModal = () => setPromptModal(null)
  const closeAlertModal = () => setAlertModal((prev) => ({ ...prev, isOpen: false }))

  // Action handlers
  const executeApprove = async (userId: string) => {
    closeConfirmModal()
    setOpenDropdown(null)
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
    } catch {
      showAlert('error', 'Approval Failed', 'Failed to approve user')
    } finally {
      setActionLoading(null)
    }
  }

  const executeReject = async (userId: string, reason: string) => {
    closePromptModal()
    setOpenDropdown(null)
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
    } catch {
      showAlert('error', 'Rejection Failed', 'Failed to reject user')
    } finally {
      setActionLoading(null)
    }
  }

  const executeSuspend = async (userId: string, currentStatus: string) => {
    closeConfirmModal()
    setOpenDropdown(null)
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
        showAlert(
          'success',
          action === 'suspend' ? 'User Suspended' : 'User Unsuspended',
          action === 'suspend' ? 'The user has been suspended.' : 'The user has been unsuspended.'
        )
      } else {
        const data = await response.json()
        showAlert(
          'error',
          `${action.charAt(0).toUpperCase() + action.slice(1)} Failed`,
          data.error || `Failed to ${action} user`
        )
      }
    } catch {
      showAlert(
        'error',
        `${action.charAt(0).toUpperCase() + action.slice(1)} Failed`,
        `Failed to ${action} user`
      )
    } finally {
      setActionLoading(null)
    }
  }

  const executeDelete = async (userId: string) => {
    closePromptModal()
    setOpenDropdown(null)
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
    } catch {
      showAlert('error', 'Deletion Failed', 'Failed to delete user')
    } finally {
      setActionLoading(null)
    }
  }

  const executeResendVerification = async (userId: string) => {
    closeConfirmModal()
    setOpenDropdown(null)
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
    } catch {
      showAlert('error', 'Send Failed', 'Failed to send verification email')
    } finally {
      setActionLoading(null)
    }
  }

  const executeManualVerify = async (userId: string) => {
    closeConfirmModal()
    setOpenDropdown(null)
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
    } catch {
      showAlert('error', 'Verification Failed', 'Failed to verify user')
    } finally {
      setActionLoading(null)
    }
  }

  const executeRoleChange = async (userId: string, newRole: string) => {
    closeConfirmModal()
    setOpenDropdown(null)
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
    } catch {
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
          variant: isSuspended ? ('success' as const) : ('warning' as const),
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
          message:
            "This will manually verify the user's email, bypassing the normal email verification process. Use this only if the user is having trouble receiving verification emails.",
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
    if (!promptModal)
      return {
        title: '',
        message: '',
        variant: 'default' as const,
        placeholder: '',
        confirmLabel: 'Confirm',
        requiredValue: undefined,
        inputLabel: undefined,
      }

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
        return {
          title: '',
          message: '',
          variant: 'default' as const,
          placeholder: '',
          confirmLabel: 'Confirm',
          requiredValue: undefined,
          inputLabel: undefined,
        }
    }
  }

  const confirmConfig = getConfirmModalConfig()
  const promptConfig = getPromptModalConfig()

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      REGISTERED: 'bg-slate-100 text-slate-700',
      VERIFIED: 'bg-blue-100 text-blue-700',
      ACTIVE: 'bg-green-100 text-green-700',
      SUSPENDED: 'bg-orange-100 text-orange-700',
      DEACTIVATED: 'bg-red-100 text-red-700',
    }
    const labels: Record<string, string> = {
      REGISTERED: 'Registered',
      VERIFIED: 'Verified',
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
      SUPER_USER: 'bg-purple-100 text-purple-700',
      PLATFORM_ADMIN: 'bg-blue-100 text-blue-700',
      USER: 'bg-gray-100 text-gray-700',
      // Legacy roles for backward compatibility
      ADMIN: 'bg-red-100 text-red-700',
      PROJECT_LEAD: 'bg-blue-100 text-blue-700',
      PROJECT_SUPPORT: 'bg-purple-100 text-purple-700',
    }
    const labels: Record<string, string> = {
      SUPER_USER: 'Super User',
      PLATFORM_ADMIN: 'Platform Admin',
      USER: 'User',
      // Legacy roles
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

  const getUserDisplayName = (user: User) => {
    if (user.firstName && user.lastName) {
      return `${user.firstName} ${user.lastName}`
    }
    return user.name || 'No name'
  }

  // Get available actions for a user
  const getAvailableActions = (user: User) => {
    const actions: { label: string; onClick: () => void; variant: 'default' | 'danger' | 'success' | 'warning' }[] = []

    // For REGISTERED status (not yet email verified)
    if (user.status === 'REGISTERED' && !user.emailVerified) {
      actions.push({
        label: 'Resend Verification Email',
        onClick: () => handleResendVerification(user.id),
        variant: 'default',
      })
      actions.push({
        label: 'Verify Email Manually',
        onClick: () => handleManualVerify(user.id),
        variant: 'warning',
      })
    }

    // For VERIFIED status (email verified, awaiting approval)
    if (user.status === 'VERIFIED') {
      actions.push({
        label: 'Approve',
        onClick: () => handleApprove(user.id),
        variant: 'success',
      })
      actions.push({
        label: 'Reject',
        onClick: () => handleReject(user.id),
        variant: 'danger',
      })
    }

    // For ACTIVE status
    if (user.status === 'ACTIVE' && user.role !== 'SUPER_USER') {
      actions.push({
        label: 'Suspend',
        onClick: () => handleSuspend(user.id, user.status),
        variant: 'warning',
      })
    }

    // For SUSPENDED status
    if (user.status === 'SUSPENDED') {
      actions.push({
        label: 'Unsuspend',
        onClick: () => handleSuspend(user.id, user.status),
        variant: 'success',
      })
    }

    // Delete action for non-super-users
    if (user.role !== 'SUPER_USER') {
      actions.push({
        label: 'Delete',
        onClick: () => handleDelete(user.id, user.email),
        variant: 'danger',
      })
    }

    return actions
  }

  // Stats for the summary cards
  const stats = [
    {
      label: 'Total Users',
      value: counts.total || users.length,
      color: 'bg-blue-500',
      filterValue: '',
    },
    {
      label: 'Registered',
      value: counts.registered,
      color: counts.registered > 0 ? 'bg-slate-500' : 'bg-slate-400',
      filterValue: 'REGISTERED',
      description: 'Email not verified',
    },
    {
      label: 'Verified',
      value: counts.verified,
      color: counts.verified > 0 ? 'bg-yellow-500' : 'bg-slate-400',
      filterValue: 'VERIFIED',
      urgent: counts.verified > 0,
      description: 'Awaiting approval',
    },
    {
      label: 'Active',
      value: counts.active,
      color: 'bg-green-500',
      filterValue: 'ACTIVE',
    },
    {
      label: 'Suspended',
      value: counts.suspended,
      color: counts.suspended > 0 ? 'bg-orange-500' : 'bg-slate-400',
      filterValue: 'SUSPENDED',
    },
  ]

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900 mb-8">Users Management</h1>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-8">
        {stats.map((stat) => (
          <button
            key={stat.label}
            onClick={() => handleFilterChange(stat.filterValue)}
            className={`bg-white rounded-xl shadow-sm border border-slate-200 p-4 hover:shadow-md transition-shadow text-left ${
              filter === stat.filterValue ? 'ring-2 ring-blue-500' : ''
            } ${stat.urgent ? 'ring-2 ring-yellow-400' : ''}`}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-600">{stat.label}</p>
                <p className="text-2xl font-bold text-slate-900 mt-1">{stat.value}</p>
                {stat.description && <p className="text-xs text-slate-500 mt-0.5">{stat.description}</p>}
              </div>
              <div className={`w-10 h-10 ${stat.color} rounded-lg flex items-center justify-center`}>
                <span className="text-white text-sm font-bold">{stat.value}</span>
              </div>
            </div>
            {stat.urgent && <p className="text-yellow-600 text-xs mt-2 font-medium">Action required</p>}
          </button>
        ))}
      </div>

      {/* Users Table Section */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200">
        {/* Header with filters */}
        <div className="p-4 border-b border-slate-200">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">User Management</h2>
              <p className="text-sm text-slate-600">
                {filter ? `Showing ${users.length} ${filter.toLowerCase().replace('_', ' ')} users` : `All ${users.length} users`}
              </p>
            </div>
            {/* Status filter badges */}
            <div className="flex flex-wrap gap-2">
              {[
                { value: '', label: 'All' },
                { value: 'REGISTERED', label: 'Registered' },
                { value: 'VERIFIED', label: 'Verified' }, // Also shows PENDING_APPROVAL users
                { value: 'ACTIVE', label: 'Active' },
                { value: 'SUSPENDED', label: 'Suspended' },
              ].map((status) => (
                <button
                  key={status.value}
                  onClick={() => handleFilterChange(status.value)}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                    filter === status.value
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {status.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Table */}
        {users.length === 0 ? (
          <div className="p-12 text-center text-slate-500">No users found</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                    User
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                    Role
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                    Projects
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                    Registered
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-slate-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-slate-200">
                {users.map((user) => {
                  const actions = getAvailableActions(user)
                  return (
                    <tr key={user.id} className="hover:bg-slate-50">
                      <td className="px-6 py-4">
                        <div>
                          <div className="font-medium text-slate-900">{getUserDisplayName(user)}</div>
                          <div className="text-sm text-slate-500">{user.email}</div>
                          {(user.company || user.jobTitle) && (
                            <div className="text-xs text-slate-400 mt-1">
                              {[user.jobTitle, user.company].filter(Boolean).join(' at ')}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        {user.role === 'SUPER_USER' ? (
                          getRoleBadge(user.role)
                        ) : (
                          <select
                            value={user.role}
                            onChange={(e) => handleRoleChange(user.id, e.target.value)}
                            disabled={actionLoading === user.id}
                            className="text-xs font-medium px-2 py-1 rounded border border-slate-300 bg-white disabled:opacity-50 cursor-pointer"
                          >
                            <option value="USER">User</option>
                            <option value="PLATFORM_ADMIN">Platform Admin</option>
                            <option value="SUPER_USER">Super User</option>
                          </select>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-col gap-1">
                          {getStatusBadge(user.status)}
                          {user.status === 'REGISTERED' && !user.emailVerified && (
                            <span className="text-xs text-orange-600">Email not verified</span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-600">{user._count.ownedProjects} projects</td>
                      <td className="px-6 py-4 text-sm text-slate-500">
                        {new Date(user.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-end" ref={openDropdown === user.id ? dropdownRef : null}>
                          <div className="relative">
                            <button
                              onClick={() => setOpenDropdown(openDropdown === user.id ? null : user.id)}
                              disabled={actionLoading === user.id || actions.length === 0}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm font-medium bg-slate-100 text-slate-700 hover:bg-slate-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            >
                              {actionLoading === user.id ? (
                                <div className="w-4 h-4 border-2 border-slate-400 border-t-transparent rounded-full animate-spin" />
                              ) : (
                                <>
                                  Actions
                                  <svg
                                    className={`w-4 h-4 transition-transform ${openDropdown === user.id ? 'rotate-180' : ''}`}
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                  >
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                  </svg>
                                </>
                              )}
                            </button>

                            {/* Dropdown menu */}
                            {openDropdown === user.id && actions.length > 0 && (
                              <div className="absolute right-0 mt-1 w-48 bg-white rounded-lg shadow-lg border border-slate-200 py-1 z-10">
                                {actions.map((action, idx) => (
                                  <button
                                    key={idx}
                                    onClick={action.onClick}
                                    className={`w-full text-left px-4 py-2 text-sm hover:bg-slate-50 ${
                                      action.variant === 'danger'
                                        ? 'text-red-600 hover:bg-red-50'
                                        : action.variant === 'success'
                                          ? 'text-green-600 hover:bg-green-50'
                                          : action.variant === 'warning'
                                            ? 'text-orange-600 hover:bg-orange-50'
                                            : 'text-slate-700'
                                    }`}
                                  >
                                    {action.label}
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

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
