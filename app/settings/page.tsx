'use client'

import { useState, useEffect, useRef } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Card } from '@/components/ui/Card'
import { Alert } from '@/components/ui/Alert'

interface UserProfile {
  id: string
  email: string
  name: string | null
  image: string | null
  company: string | null
  jobTitle: string | null
  role: string
  createdAt: string
  twoFactorEnabled: boolean
}

interface TrustedDevice {
  id: string
  deviceName: string | null
  lastUsedAt: string
  createdAt: string
}

export default function SettingsPage() {
  const { data: session, update: updateSession } = useSession()
  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploadingImage, setUploadingImage] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  // Form state
  const [name, setName] = useState('')
  const [image, setImage] = useState('')
  const [company, setCompany] = useState('')
  const [jobTitle, setJobTitle] = useState('')

  // 2FA state
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false)
  const [toggling2FA, setToggling2FA] = useState(false)
  const [trustedDevices, setTrustedDevices] = useState<TrustedDevice[]>([])
  const [loadingDevices, setLoadingDevices] = useState(false)
  const [removingDeviceId, setRemovingDeviceId] = useState<string | null>(null)

  // Fetch user profile
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await fetch('/api/user/profile')
        const data = await response.json()

        if (data.success) {
          setProfile(data.data)
          setName(data.data.name || '')
          setImage(data.data.image || '')
          setCompany(data.data.company || '')
          setJobTitle(data.data.jobTitle || '')
          setTwoFactorEnabled(data.data.twoFactorEnabled || false)
        } else {
          setError(data.error || 'Failed to load profile')
        }
      } catch (err) {
        setError('Failed to connect to server')
      } finally {
        setLoading(false)
      }
    }

    if (session?.user) {
      fetchProfile()
    }
  }, [session])

  // Fetch trusted devices when 2FA is enabled
  useEffect(() => {
    const fetchTrustedDevices = async () => {
      if (!twoFactorEnabled) {
        setTrustedDevices([])
        return
      }

      setLoadingDevices(true)
      try {
        const response = await fetch('/api/user/trusted-devices')
        const data = await response.json()
        if (data.success) {
          setTrustedDevices(data.data || [])
        }
      } catch (err) {
        console.error('Failed to fetch trusted devices:', err)
      } finally {
        setLoadingDevices(false)
      }
    }

    fetchTrustedDevices()
  }, [twoFactorEnabled])

  // Toggle 2FA
  const handleToggle2FA = async () => {
    setToggling2FA(true)
    setError(null)

    try {
      const response = await fetch('/api/user/two-factor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled: !twoFactorEnabled }),
      })

      const data = await response.json()

      if (data.success) {
        setTwoFactorEnabled(data.data.twoFactorEnabled)
        setSuccess(data.data.twoFactorEnabled
          ? 'Two-factor authentication enabled! You will receive a code via email on new devices.'
          : 'Two-factor authentication disabled.'
        )
        // Clear trusted devices if disabling
        if (!data.data.twoFactorEnabled) {
          setTrustedDevices([])
        }
      } else {
        setError(data.error || 'Failed to update 2FA settings')
      }
    } catch (err) {
      setError('Failed to update 2FA settings')
    } finally {
      setToggling2FA(false)
    }
  }

  // Remove trusted device
  const handleRemoveDevice = async (deviceId: string) => {
    setRemovingDeviceId(deviceId)
    setError(null)

    try {
      const response = await fetch(`/api/user/trusted-devices?id=${deviceId}`, {
        method: 'DELETE',
      })

      const data = await response.json()

      if (data.success) {
        setTrustedDevices(prev => prev.filter(d => d.id !== deviceId))
        setSuccess('Device removed. You will need to verify with OTP on that device next time.')
      } else {
        setError(data.error || 'Failed to remove device')
      }
    } catch (err) {
      setError('Failed to remove device')
    } finally {
      setRemovingDeviceId(null)
    }
  }

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp']
    if (!allowedTypes.includes(file.type)) {
      setError('Invalid file type. Allowed: JPG, PNG, GIF, WebP')
      return
    }

    // Validate file size (5MB max)
    if (file.size > 5 * 1024 * 1024) {
      setError('File too large. Maximum size is 5MB')
      return
    }

    setError(null)
    setUploadingImage(true)

    try {
      const formData = new FormData()
      formData.append('file', file)

      const response = await fetch('/api/user/upload-image', {
        method: 'POST',
        body: formData,
      })

      const data = await response.json()

      if (data.success) {
        setImage(data.data.imageUrl)
        setProfile(prev => prev ? { ...prev, image: data.data.imageUrl } : null)
        setSuccess('Profile picture uploaded successfully')
        // Update the session
        await updateSession({
          ...session,
          user: {
            ...session?.user,
            image: data.data.imageUrl,
          },
        })
      } else {
        setError(data.error || 'Failed to upload image')
      }
    } catch (err) {
      setError('Failed to upload image')
    } finally {
      setUploadingImage(false)
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  const handleRemoveImage = async () => {
    setError(null)
    setUploadingImage(true)

    try {
      const response = await fetch('/api/user/upload-image', {
        method: 'DELETE',
      })

      const data = await response.json()

      if (data.success) {
        setImage('')
        setProfile(prev => prev ? { ...prev, image: null } : null)
        setSuccess('Profile picture removed')
        // Update the session
        await updateSession({
          ...session,
          user: {
            ...session?.user,
            image: null,
          },
        })
      } else {
        setError(data.error || 'Failed to remove image')
      }
    } catch (err) {
      setError('Failed to remove image')
    } finally {
      setUploadingImage(false)
    }
  }

  const handleSave = async () => {
    setError(null)
    setSuccess(null)
    setSaving(true)

    try {
      const response = await fetch('/api/user/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim() || null,
          company: company.trim() || null,
          jobTitle: jobTitle.trim() || null,
        }),
      })

      const data = await response.json()

      if (data.success) {
        setProfile(data.data)
        setSuccess('Profile updated successfully')
        // Update the session to reflect the new name
        await updateSession({
          ...session,
          user: {
            ...session?.user,
            name: data.data.name,
          },
        })
      } else {
        setError(data.error || 'Failed to update profile')
      }
    } catch (err) {
      setError('Failed to save changes')
    } finally {
      setSaving(false)
    }
  }

  const hasChanges = profile && (
    name !== (profile.name || '') ||
    company !== (profile.company || '') ||
    jobTitle !== (profile.jobTitle || '')
  )

  const getRoleLabel = (role: string) => {
    switch (role) {
      case 'ADMIN': return 'Administrator'
      case 'PROJECT_LEAD': return 'Lead Consultant'
      case 'PROJECT_SUPPORT': return 'Support Consultant'
      default: return role
    }
  }

  const getInitials = (name: string | null, email: string) => {
    if (name) {
      return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    }
    return email.slice(0, 2).toUpperCase()
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-3 text-sm text-gray-600">Loading settings...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center h-14 gap-3">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="w-8 h-8 bg-[#0F2C69] rounded-xl flex items-center justify-center shadow-md">
                <svg className="w-4 h-4 text-white" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M6 4h12v3.5H10v3h6v3.5h-6v6H6V4z"/>
                </svg>
              </div>
              <div>
                <h1 className="text-base font-bold text-gray-900">FOREFRONT</h1>
                <p className="text-[9px] text-gray-500">Strategy Copilot</p>
              </div>
            </Link>
            <span className="text-gray-300">|</span>
            <span className="text-sm text-gray-600">Account Settings</span>
          </div>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 py-8">
        {/* Page Title */}
        <div className="mb-6">
          <h1 className="text-xl font-bold text-gray-900">Account Settings</h1>
          <p className="text-sm text-gray-600 mt-1">Manage your profile information</p>
        </div>

        {/* Alerts */}
        {error && (
          <div className="mb-4">
            <Alert type="error" message={error} onClose={() => setError(null)} />
          </div>
        )}
        {success && (
          <div className="mb-4">
            <Alert type="success" message={success} onClose={() => setSuccess(null)} />
          </div>
        )}

        {/* Profile Card */}
        <Card className="mb-6">
          <div className="p-5">
            <h2 className="text-base font-semibold text-gray-900 mb-4">Profile Information</h2>

            {/* Profile Picture Section */}
            <div className="flex items-start gap-4 mb-5 pb-5 border-b border-gray-100">
              <div className="relative">
                {image ? (
                  <img
                    src={image}
                    alt="Profile"
                    className="w-20 h-20 rounded-full object-cover border-2 border-gray-200"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = 'none'
                      const fallback = (e.target as HTMLImageElement).nextElementSibling as HTMLElement
                      if (fallback) fallback.style.display = 'flex'
                    }}
                  />
                ) : null}
                <div
                  className={`w-20 h-20 rounded-full bg-gray-200 flex items-center justify-center ${image ? 'hidden' : ''}`}
                >
                  <span className="text-xl font-medium text-gray-600">
                    {getInitials(name || profile?.name || null, profile?.email || '')}
                  </span>
                </div>
                {uploadingImage && (
                  <div className="absolute inset-0 bg-black/50 rounded-full flex items-center justify-center">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white"></div>
                  </div>
                )}
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-900 mb-1">{name || profile?.name || 'No name set'}</p>
                <p className="text-xs text-gray-500 mb-3">{profile?.email}</p>

                {/* Hidden file input */}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/gif,image/webp"
                  onChange={handleImageUpload}
                  className="hidden"
                />

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadingImage}
                    className="px-3 py-1.5 text-xs font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors disabled:opacity-50"
                  >
                    {uploadingImage ? 'Uploading...' : 'Upload Photo'}
                  </button>
                  {image && (
                    <button
                      type="button"
                      onClick={handleRemoveImage}
                      disabled={uploadingImage}
                      className="px-3 py-1.5 text-xs font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-colors disabled:opacity-50"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <p className="text-[10px] text-gray-400 mt-2">
                  JPG, PNG, GIF or WebP. Max 5MB.
                </p>
              </div>
            </div>

            {/* Form Fields */}
            <div className="space-y-4">
              <Input
                label="Display Name"
                placeholder="Enter your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={100}
              />

              <Input
                label="Company"
                placeholder="Your company name"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                maxLength={100}
              />

              <Input
                label="Job Title"
                placeholder="Your job title"
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                maxLength={100}
              />
            </div>
          </div>
        </Card>

        {/* Account Info Card */}
        <Card className="mb-6">
          <div className="p-5">
            <h2 className="text-base font-semibold text-gray-900 mb-4">Account Information</h2>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">Email</span>
                <span className="text-gray-900 truncate max-w-[200px]">{profile?.email}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Role</span>
                <span className="text-gray-900">{getRoleLabel(profile?.role || '')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Member Since</span>
                <span className="text-gray-900">
                  {profile?.createdAt ? new Date(profile.createdAt).toLocaleDateString() : '-'}
                </span>
              </div>
            </div>
          </div>
        </Card>

        {/* Security Settings Card */}
        <Card className="mb-6">
          <div className="p-5">
            <h2 className="text-base font-semibold text-gray-900 mb-1">Security Settings</h2>
            <p className="text-xs text-gray-500 mb-4">Manage your account security</p>

            {/* 2FA Toggle */}
            <div className="flex items-center justify-between py-3 border-b border-gray-100">
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <svg className="w-5 h-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                  <span className="text-sm font-medium text-gray-900">Two-Factor Authentication</span>
                </div>
                <p className="text-xs text-gray-500 mt-1 ml-7">
                  Add an extra layer of security by requiring a verification code sent to your email when signing in on new devices.
                </p>
              </div>
              <button
                onClick={handleToggle2FA}
                disabled={toggling2FA}
                className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 ${
                  twoFactorEnabled ? 'bg-blue-600' : 'bg-gray-200'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                    twoFactorEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Trusted Devices Section - only show when 2FA is enabled */}
            {twoFactorEnabled && (
              <div className="mt-4">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h3 className="text-sm font-medium text-gray-900">Trusted Devices</h3>
                    <p className="text-xs text-gray-500">
                      Devices that won&apos;t require verification codes for 30 days
                    </p>
                  </div>
                </div>

                {loadingDevices ? (
                  <div className="text-center py-4">
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600 mx-auto"></div>
                  </div>
                ) : trustedDevices.length === 0 ? (
                  <div className="text-center py-4 bg-gray-50 rounded-lg">
                    <svg className="w-8 h-8 text-gray-300 mx-auto mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                    <p className="text-xs text-gray-500">No trusted devices yet</p>
                    <p className="text-[10px] text-gray-400 mt-1">
                      When you log in and check &quot;Trust this device&quot;, it will appear here
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {trustedDevices.map((device) => (
                      <div
                        key={device.id}
                        className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-gray-200 rounded-lg flex items-center justify-center">
                            <svg className="w-4 h-4 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                            </svg>
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-900">
                              {device.deviceName || 'Unknown Device'}
                            </p>
                            <p className="text-xs text-gray-500">
                              Last used: {new Date(device.lastUsedAt).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                        <button
                          onClick={() => handleRemoveDevice(device.id)}
                          disabled={removingDeviceId === device.id}
                          className="text-xs text-red-600 hover:text-red-700 font-medium disabled:opacity-50"
                        >
                          {removingDeviceId === device.id ? 'Removing...' : 'Remove'}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Change Password Link */}
            <div className="mt-4 pt-4 border-t border-gray-100">
              <Link
                href="/change-password"
                className="flex items-center justify-between text-sm text-gray-700 hover:text-blue-600 transition-colors"
              >
                <div className="flex items-center gap-2">
                  <svg className="w-5 h-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                  </svg>
                  <span>Change Password</span>
                </div>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </Link>
            </div>
          </div>
        </Card>

        {/* Action Buttons */}
        <div className="flex items-center justify-between">
          <Link href="/">
            <Button variant="outline" size="sm">
              Back to Projects
            </Button>
          </Link>
          <div className="flex gap-3">
            <form method="POST" action="/api/auth/logout" className="inline">
              <Button
                type="submit"
                variant="outline"
                size="sm"
                className="text-red-600 hover:bg-red-50 border-red-200"
              >
                Sign Out
              </Button>
            </form>
            <Button
              onClick={handleSave}
              isLoading={saving}
              disabled={!hasChanges}
              size="sm"
            >
              Save Changes
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
