'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { useState, useEffect, useCallback, useRef } from 'react'
import { FeedbackButton } from '@/components/feedback/FeedbackModal'
import { SecurityTipNotification } from '@/components/ui/SecurityTipNotification'
import { WorkspaceDropdown } from './WorkspaceDropdown'

export function Header() {
  const pathname = usePathname()
  const { data: session } = useSession()
  const [showUserMenu, setShowUserMenu] = useState(false)
  const [pendingCount, setPendingCount] = useState(0)
  const userMenuRef = useRef<HTMLDivElement>(null)

  // Close user menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setShowUserMenu(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Security tip state
  const [showSecurityTip, setShowSecurityTip] = useState(false)
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(true) // Default true to hide until we know
  const [tipDismissed, setTipDismissed] = useState(true) // Default true to hide until we know

  const user = session?.user
  // Use platformRole for permission checks (with fallback to legacy role)
  const platformRole = user?.platformRole || (user?.role === 'SUPER_USER' ? 'SUPER_USER' : 'USER')
  const isSuperUser = platformRole === 'SUPER_USER'
  const isPlatformAdmin = platformRole === 'SUPER_USER' || platformRole === 'PLATFORM_ADMIN'
  // Legacy alias for backward compatibility
  const isAdmin = isSuperUser

  // Fetch pending approval count for admin users
  useEffect(() => {
    if (isAdmin) {
      fetch('/api/admin/pending-count')
        .then(res => res.json())
        .then(data => {
          if (data.pendingCount !== undefined) {
            setPendingCount(data.pendingCount)
          }
        })
        .catch(() => {})
    }
  }, [isAdmin])

  // Fetch 2FA status to determine if we should show the security tip
  useEffect(() => {
    if (session?.user?.id) {
      fetch('/api/user/two-factor')
        .then(res => res.json())
        .then(data => {
          if (data.success) {
            setTwoFactorEnabled(data.data.twoFactorEnabled)
            setTipDismissed(data.data.twoFactorTipDismissed)
            // Show tip if 2FA is not enabled AND user hasn't dismissed it
            if (!data.data.twoFactorEnabled && !data.data.twoFactorTipDismissed) {
              // Check sessionStorage to avoid showing tip multiple times per session
              const sessionKey = `2fa_tip_shown_${session.user.id}`
              if (!sessionStorage.getItem(sessionKey)) {
                // Small delay to let user settle in after login
                setTimeout(() => {
                  setShowSecurityTip(true)
                  sessionStorage.setItem(sessionKey, 'true')
                }, 2000)
              }
            }
          }
        })
        .catch(() => {})
    }
  }, [session?.user?.id])

  // Handle dismissing the tip for this session only
  const handleDismissTip = useCallback(() => {
    setShowSecurityTip(false)
  }, [])

  // Handle permanently dismissing the tip
  const handleDismissPermanently = useCallback(async () => {
    setShowSecurityTip(false)
    setTipDismissed(true)
    try {
      await fetch('/api/user/dismiss-2fa-tip', { method: 'POST' })
    } catch (err) {
      console.error('Failed to dismiss 2FA tip:', err)
    }
  }, [])

  const getRoleLabel = () => {
    // Use platformRole for display
    switch (platformRole) {
      case 'SUPER_USER': return 'Super User'
      case 'PLATFORM_ADMIN': return 'Platform Admin'
      case 'USER': return 'User'
      default: return 'User'
    }
  }

  const getInitials = (name: string | null | undefined, email: string | undefined) => {
    if (name) {
      return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    }
    return email?.slice(0, 2).toUpperCase() || 'U'
  }

  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-14">
          {/* Logo and Title */}
          <div className="flex items-center">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="w-9 h-9 bg-[#0F2C69] rounded-xl flex items-center justify-center shadow-md">
                <svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M6 4h12v3.5H10v3h6v3.5h-6v6H6V4z"/>
                </svg>
              </div>
              <div>
                <h1 className="text-lg font-bold text-gray-900">FOREFRONT</h1>
                <p className="text-[10px] text-gray-500">Strategy Copilot</p>
              </div>
            </Link>
          </div>

          {/* Navigation */}
          <nav className="hidden md:flex items-center gap-1">
            {/* Workspace Dropdown - replaces Projects link */}
            <WorkspaceDropdown />

            {/* Knowledge Hub - Super User only - links directly to foundation phase */}
            {isSuperUser && (
              <Link
                href="/knowledge/foundation"
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 ${
                  pathname?.startsWith('/knowledge') && !pathname?.includes('/ai-instructions')
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                }`}
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                </svg>
                Knowledge
              </Link>
            )}


            {/* Super User Admin Links */}
            {isSuperUser && (
              <>
                <Link
                  href="/knowledge/ai-instructions"
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 ${
                    pathname === '/knowledge/ai-instructions'
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                  }`}
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                  </svg>
                  AI Instructions
                </Link>
                <Link
                  href="/admin/features-log"
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 ${
                    pathname === '/admin/features-log'
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                  }`}
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                  </svg>
                  Features Log
                </Link>
              </>
            )}
          </nav>

          {/* Right side actions */}
          <div className="flex items-center gap-2">
            {/* Feedback Button */}
            <FeedbackButton />

            {/* User Menu */}
            <div className="relative" ref={userMenuRef}>
            <button
              onClick={() => setShowUserMenu(!showUserMenu)}
              className="flex items-center gap-2 hover:bg-gray-50 rounded-lg p-1.5 transition-colors"
            >
              <div className="hidden sm:block text-right">
                <p className="text-xs font-medium text-gray-900">{user?.name || 'User'}</p>
                <p className="text-[10px] text-gray-500">{getRoleLabel()}</p>
              </div>
              <div className="relative">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${isAdmin ? 'bg-red-100' : 'bg-gray-200'}`}>
                  <span className={`text-xs font-medium ${isAdmin ? 'text-red-600' : 'text-gray-600'}`}>
                    {getInitials(user?.name, user?.email)}
                  </span>
                </div>
                {/* Pending approval badge */}
                {isAdmin && pendingCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                    {pendingCount > 9 ? '9+' : pendingCount}
                  </span>
                )}
              </div>
            </button>

            {/* Dropdown Menu */}
            {showUserMenu && (
              <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-50">
                <div className="px-4 py-2 border-b border-gray-100">
                  <p className="text-sm font-medium text-gray-900 truncate">{user?.email}</p>
                </div>
                <Link
                  href="/settings"
                  onClick={() => setShowUserMenu(false)}
                  className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  Account Settings
                </Link>
                {/* Platform Settings - for SUPER_USER and PLATFORM_ADMIN */}
                {isPlatformAdmin && (
                  <Link
                    href="/admin/platform"
                    onClick={() => setShowUserMenu(false)}
                    className="flex items-center justify-between px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                  >
                    <span>Platform Settings</span>
                    {pendingCount > 0 && (
                      <span className="bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                        {pendingCount} pending
                      </span>
                    )}
                  </Link>
                )}
                <form method="POST" action="/api/auth/logout">
                  <button
                    type="submit"
                    className="block w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                  >
                    Sign Out
                  </button>
                </form>
              </div>
            )}

            {/* Security Tip Notification */}
            <SecurityTipNotification
              show={showSecurityTip}
              onDismiss={handleDismissTip}
              onDismissPermanently={handleDismissPermanently}
            />
            </div>
          </div>
        </div>
      </div>
    </header>
  )
}
