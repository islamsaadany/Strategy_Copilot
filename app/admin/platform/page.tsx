'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Alert } from '@/components/ui/Alert'

interface PlatformSettings {
  maxWorkspacesPerUser: number
  maxMembersPerWorkspace: number
  maxProjectsPerWorkspace: number
  requireAdminApproval: boolean
  autoApproveDomains: string[]
  defaultAIModel: string
  cacheDurationHrs: number
  maxTokens: number
}

export default function PlatformSettingsPage() {
  const { data: session } = useSession()

  // State
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  // Settings state
  const [settings, setSettings] = useState<PlatformSettings | null>(null)
  const [saving, setSaving] = useState(false)

  // Form state for settings
  const [maxWorkspacesPerUser, setMaxWorkspacesPerUser] = useState(2)
  const [maxMembersPerWorkspace, setMaxMembersPerWorkspace] = useState(0)
  const [maxProjectsPerWorkspace, setMaxProjectsPerWorkspace] = useState(0)
  const [requireAdminApproval, setRequireAdminApproval] = useState(true)
  const [autoApproveDomains, setAutoApproveDomains] = useState('')

  // Fetch platform settings
  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const res = await fetch('/api/admin/platform-settings')
        const data = await res.json()

        if (res.ok && data.settings) {
          setSettings(data.settings)
          setMaxWorkspacesPerUser(data.settings.maxWorkspacesPerUser)
          setMaxMembersPerWorkspace(data.settings.maxMembersPerWorkspace)
          setMaxProjectsPerWorkspace(data.settings.maxProjectsPerWorkspace)
          setRequireAdminApproval(data.settings.requireAdminApproval)
          setAutoApproveDomains(data.settings.autoApproveDomains?.join(', ') || '')
        }
      } catch (err) {
        setError('Failed to load platform settings')
      } finally {
        setLoading(false)
      }
    }

    if (session?.user) {
      fetchSettings()
    }
  }, [session?.user])

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError(null)
    setSuccess(null)

    try {
      const res = await fetch('/api/admin/platform-settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          maxWorkspacesPerUser,
          maxMembersPerWorkspace,
          maxProjectsPerWorkspace,
          requireAdminApproval,
          autoApproveDomains: autoApproveDomains
            .split(',')
            .map(d => d.trim())
            .filter(d => d.length > 0)
        })
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Failed to save settings')
      } else {
        setSettings(data.settings)
        setSuccess('Settings saved successfully')
      }
    } catch (err) {
      setError('Failed to save settings')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[40vh]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading platform settings...</p>
        </div>
      </div>
    )
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900 mb-8">General Settings</h1>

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

      <div className="space-y-6">
        {/* Workspace Limits */}
        <div className="bg-white rounded-lg border border-slate-200 p-6">
          <h2 className="text-lg font-semibold text-slate-900 mb-4">Workspace Limits</h2>

          <form onSubmit={handleSaveSettings} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Max Workspaces per User
                </label>
                <Input
                  type="number"
                  min="1"
                  max="100"
                  value={maxWorkspacesPerUser}
                  onChange={(e) => setMaxWorkspacesPerUser(parseInt(e.target.value) || 2)}
                />
                <p className="mt-1 text-xs text-slate-500">Limit on workspaces a user can create</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Max Members per Workspace
                </label>
                <Input
                  type="number"
                  min="0"
                  value={maxMembersPerWorkspace}
                  onChange={(e) => setMaxMembersPerWorkspace(parseInt(e.target.value) || 0)}
                />
                <p className="mt-1 text-xs text-slate-500">0 = unlimited</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Max Projects per Workspace
                </label>
                <Input
                  type="number"
                  min="0"
                  value={maxProjectsPerWorkspace}
                  onChange={(e) => setMaxProjectsPerWorkspace(parseInt(e.target.value) || 0)}
                />
                <p className="mt-1 text-xs text-slate-500">0 = unlimited</p>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200">
              <h3 className="text-md font-medium text-slate-900 mb-3">User Registration</h3>

              <div className="space-y-4">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={requireAdminApproval}
                    onChange={(e) => setRequireAdminApproval(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <div>
                    <span className="text-sm font-medium text-slate-700">Require Admin Approval</span>
                    <p className="text-xs text-slate-500">New users must be approved before accessing the platform</p>
                  </div>
                </label>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Auto-Approve Domains
                  </label>
                  <Input
                    type="text"
                    value={autoApproveDomains}
                    onChange={(e) => setAutoApproveDomains(e.target.value)}
                    placeholder="@forefront.com, @partner.co"
                  />
                  <p className="mt-1 text-xs text-slate-500">
                    Comma-separated email domains that are auto-approved (e.g., @company.com)
                  </p>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-4">
              <Button type="submit" isLoading={saving}>
                Save Settings
              </Button>
            </div>
          </form>
        </div>

        {/* Current Settings Summary */}
        {settings && (
          <div className="bg-slate-50 rounded-lg border border-slate-200 p-4">
            <h3 className="text-sm font-medium text-slate-700 mb-2">Current Configuration</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div>
                <span className="text-slate-500">AI Model:</span>
                <p className="font-medium">{settings.defaultAIModel}</p>
              </div>
              <div>
                <span className="text-slate-500">Cache Duration:</span>
                <p className="font-medium">{settings.cacheDurationHrs} hours</p>
              </div>
              <div>
                <span className="text-slate-500">Max Tokens:</span>
                <p className="font-medium">{settings.maxTokens}</p>
              </div>
              <div>
                <span className="text-slate-500">Approval Required:</span>
                <p className="font-medium">{settings.requireAdminApproval ? 'Yes' : 'No'}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
