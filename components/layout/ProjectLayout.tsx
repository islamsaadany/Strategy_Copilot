'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ReactNode, useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { ActivityPanel, ActivityBellButton } from '@/components/activity/ActivityPanel'
import { FeedbackButton } from '@/components/feedback/FeedbackModal'

interface ProjectLayoutProps {
  projectId: string
  projectName: string
  children: ReactNode
}

export function ProjectLayout({ projectId, projectName, children }: ProjectLayoutProps) {
  const pathname = usePathname()
  const { data: session } = useSession()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    // Initialize from localStorage (only on client)
    if (typeof window !== 'undefined') {
      return localStorage.getItem('sidebarCollapsed') === 'true'
    }
    return false
  })
  const [showActivityPanel, setShowActivityPanel] = useState(false)
  const [activityCount, setActivityCount] = useState(0)
  const [allowedPhases, setAllowedPhases] = useState<string[]>(['foundation', 'analysis', 'strategy', 'plans'])

  // Persist sidebar collapsed state to localStorage
  useEffect(() => {
    localStorage.setItem('sidebarCollapsed', String(sidebarCollapsed))
  }, [sidebarCollapsed])

  // Track if sidebar was auto-collapsed (to restore later)
  const [wasAutoCollapsed, setWasAutoCollapsed] = useState(false)
  const previousCollapsedState = useState(false)

  // Listen for sidebar collapse/restore events from child components
  useEffect(() => {
    const handleCollapseSidebar = () => {
      // Only auto-collapse if not already collapsed
      if (!sidebarCollapsed) {
        setWasAutoCollapsed(true)
        setSidebarCollapsed(true)
      }
    }

    const handleRestoreSidebar = () => {
      // Only restore if we auto-collapsed it
      if (wasAutoCollapsed) {
        setSidebarCollapsed(false)
        setWasAutoCollapsed(false)
      }
    }

    window.addEventListener('sidebar:collapse', handleCollapseSidebar)
    window.addEventListener('sidebar:restore', handleRestoreSidebar)

    return () => {
      window.removeEventListener('sidebar:collapse', handleCollapseSidebar)
      window.removeEventListener('sidebar:restore', handleRestoreSidebar)
    }
  }, [sidebarCollapsed, wasAutoCollapsed])

  // Get localStorage key for last viewed timestamp (per project)
  const lastViewedKey = `activityLastViewed_${projectId}`

  // Clear notification when panel is opened
  const handleOpenActivityPanel = () => {
    setShowActivityPanel(true)
    setActivityCount(0)
    // Store the current time as "last viewed"
    localStorage.setItem(lastViewedKey, new Date().toISOString())
  }

  // Fetch recent activity count (only activities since last viewed)
  useEffect(() => {
    const fetchActivityCount = async () => {
      try {
        const response = await fetch(`/api/activity?projectId=${projectId}&limit=50`)
        const data = await response.json()
        if (data.success) {
          // Get last viewed timestamp from localStorage
          const lastViewed = localStorage.getItem(lastViewedKey)
          const lastViewedDate = lastViewed ? new Date(lastViewed) : new Date(0)

          // Count only activities that are newer than when the user last viewed
          const newCount = data.data.activities.filter(
            (a: { createdAt: string }) => new Date(a.createdAt) > lastViewedDate
          ).length
          setActivityCount(newCount)
        }
      } catch (error) {
        console.error('Failed to fetch activity count:', error)
      }
    }

    fetchActivityCount()
    // Refresh every 5 minutes
    const interval = setInterval(fetchActivityCount, 5 * 60 * 1000)
    return () => clearInterval(interval)
  }, [projectId, lastViewedKey])

  // Fetch workspace allowed phases for this project
  useEffect(() => {
    const fetchAllowedPhases = async () => {
      try {
        const res = await fetch(`/api/projects/${projectId}`)
        if (res.ok) {
          const data = await res.json()
          const workspace = data.data?.workspace || data.workspace
          if (workspace?.allowedPhases?.length > 0) {
            setAllowedPhases(workspace.allowedPhases)
          }
        }
      } catch {
        // Silently fall back to all phases allowed
      }
    }
    fetchAllowedPhases()
  }, [projectId])

  // SVG icon components for phases (compact size)
  const PhaseIcons = {
    foundation: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
      </svg>
    ),
    analysis: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
      </svg>
    ),
    strategy: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
      </svg>
    ),
    plans: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
      </svg>
    ),
  }

  const LockIcon = (
    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
    </svg>
  )

  const phases = [
    {
      key: 'foundation',
      name: '1. Foundation',
      href: `/projects/${projectId}/foundation`,
      icon: PhaseIcons.foundation,
    },
    {
      key: 'analysis',
      name: '2. Situational Analysis',
      href: `/projects/${projectId}/analysis`,
      icon: PhaseIcons.analysis,
    },
    {
      key: 'strategy',
      name: '3. Strategy Selection',
      href: `/projects/${projectId}/strategy`,
      icon: PhaseIcons.strategy,
    },
    {
      key: 'plans',
      name: '4. Execution & Objectives',
      href: `/projects/${projectId}/plans`,
      icon: PhaseIcons.plans,
    },
  ]

  const closeSidebar = () => setSidebarOpen(false)

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Mobile Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={closeSidebar}
        />
      )}

      {/* Mobile Header */}
      <div className="fixed top-0 left-0 right-0 h-14 bg-slate-900 lg:hidden z-30 flex items-center px-4 gap-3">
        <button
          onClick={() => setSidebarOpen(true)}
          className="p-2 text-white hover:bg-slate-800 rounded-lg"
          aria-label="Open menu"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-[#0F2C69] rounded-lg flex items-center justify-center shadow-md">
            <svg className="w-4 h-4 text-white" viewBox="0 0 24 24" fill="currentColor">
              <path d="M6 4h12v3.5H10v3h6v3.5h-6v6H6V4z"/>
            </svg>
          </div>
          <span className="text-white font-semibold text-sm truncate max-w-[200px]">{projectName}</span>
        </div>
      </div>

      {/* Sidebar */}
      <aside
        className={`
          fixed lg:sticky top-0 left-0 h-screen bg-slate-900 text-white flex flex-col shadow-2xl z-50
          transform transition-all duration-300 ease-in-out
          ${sidebarCollapsed ? 'lg:w-16' : 'w-56'}
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}
      >
        {/* Close button (mobile only) */}
        <button
          onClick={closeSidebar}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white lg:hidden"
          aria-label="Close menu"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {/* Collapse button (desktop only) */}
        <button
          onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          className="hidden lg:flex absolute -right-3 top-8 w-6 h-6 bg-slate-700 hover:bg-slate-600 rounded-full items-center justify-center text-slate-400 hover:text-white transition-colors shadow-lg border border-slate-600"
          aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          <svg
            className={`w-3.5 h-3.5 transition-transform duration-300 ${sidebarCollapsed ? 'rotate-180' : ''}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>

        {/* Brand Header */}
        <div className={`p-4 ${sidebarCollapsed ? 'lg:p-2 lg:flex lg:flex-col lg:items-center' : ''}`}>
          <Link href="/" className={`flex items-center gap-2 mb-4 group ${sidebarCollapsed ? 'lg:mb-2 lg:justify-center' : ''}`} onClick={closeSidebar}>
            <div className="w-8 h-8 bg-[#0F2C69] rounded-lg flex items-center justify-center shadow-md">
              <svg className="w-4 h-4 text-white" viewBox="0 0 24 24" fill="currentColor">
                <path d="M6 4h12v3.5H10v3h6v3.5h-6v6H6V4z"/>
              </svg>
            </div>
            <div className={sidebarCollapsed ? 'lg:hidden' : ''}>
              <h2 className="text-sm font-bold tracking-tight group-hover:text-indigo-300 transition-colors">FOREFRONT</h2>
              <p className="text-[9px] text-slate-400 tracking-widest uppercase">Strategy Copilot</p>
            </div>
          </Link>

          {/* Project Name */}
          <div className={`bg-slate-800/50 rounded-lg p-2.5 border border-slate-700/50 ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
            <p className="text-[9px] text-slate-500 uppercase tracking-widest mb-0.5">Project</p>
            <p className="text-xs font-semibold text-slate-200 truncate">{projectName}</p>
          </div>
        </div>

        {/* Phase Navigation */}
        <nav className={`flex-1 space-y-1 overflow-y-auto ${sidebarCollapsed ? 'lg:px-1' : 'px-3'}`}>
          {phases.map((phase) => {
            const isActive = pathname.startsWith(phase.href)
            const isLocked = !allowedPhases.includes(phase.key)

            if (isLocked) {
              return (
                <Link
                  key={phase.href}
                  href={`/projects/${projectId}/phase-locked?phase=${phase.key}`}
                  onClick={closeSidebar}
                  title={sidebarCollapsed ? `${phase.name} (Locked)` : undefined}
                  className={`
                    w-full flex items-center gap-2 p-2.5 rounded-lg transition-all duration-200 text-left opacity-40 cursor-not-allowed
                    ${sidebarCollapsed ? 'lg:justify-center lg:p-2' : ''}
                    text-slate-500
                  `}
                >
                  <span className="flex-shrink-0">{phase.icon}</span>
                  <span className={`font-medium text-xs ${sidebarCollapsed ? 'lg:hidden' : ''}`}>{phase.name}</span>
                  {!sidebarCollapsed && (
                    <span className="ml-auto text-slate-500">{LockIcon}</span>
                  )}
                </Link>
              )
            }

            return (
              <Link
                key={phase.href}
                href={phase.href}
                onClick={closeSidebar}
                title={sidebarCollapsed ? phase.name : undefined}
                className={`
                  w-full flex items-center gap-2 p-2.5 rounded-lg transition-all duration-200 text-left
                  ${sidebarCollapsed ? 'lg:justify-center lg:p-2' : ''}
                  ${isActive
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                  }
                `}
              >
                <span className="flex-shrink-0">{phase.icon}</span>
                <span className={`font-medium text-xs ${sidebarCollapsed ? 'lg:hidden' : ''}`}>{phase.name}</span>
                {isActive && !sidebarCollapsed && (
                  <div className="ml-auto w-1.5 h-1.5 bg-white rounded-full animate-pulse" />
                )}
              </Link>
            )
          })}
        </nav>

        {/* Bottom Section */}
        <div className={`mt-auto border-t border-slate-800 space-y-1 ${sidebarCollapsed ? 'lg:p-1' : 'p-3'}`}>
          {/* Feedback Button */}
          <div className={`${sidebarCollapsed ? 'lg:flex lg:justify-center' : ''}`}>
            <FeedbackButton variant="sidebar" collapsed={sidebarCollapsed} />
          </div>

          {/* Activity Bell */}
          <ActivityBellButton
            onClick={handleOpenActivityPanel}
            activityCount={activityCount}
            collapsed={sidebarCollapsed}
          />

          {/* Settings */}
          <Link
            href={`/projects/${projectId}/settings`}
            onClick={closeSidebar}
            title={sidebarCollapsed ? 'Settings' : undefined}
            className={`
              w-full flex items-center gap-2 p-2.5 rounded-lg transition-all duration-200 text-left
              ${sidebarCollapsed ? 'lg:justify-center lg:p-2' : ''}
              ${pathname.startsWith(`/projects/${projectId}/settings`)
                ? 'bg-slate-700 text-white'
                : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
              }
            `}
          >
            <span className="flex-shrink-0">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </span>
            <span className={`font-medium text-xs ${sidebarCollapsed ? 'lg:hidden' : ''}`}>Settings</span>
          </Link>

          {/* User Profile */}
          <Link
            href="/settings"
            onClick={closeSidebar}
            title={sidebarCollapsed ? 'Account Settings' : undefined}
            className={`flex items-center gap-2 p-2 rounded-lg transition-colors hover:bg-slate-800 ${sidebarCollapsed ? 'lg:justify-center lg:p-1' : ''}`}
          >
            {session?.user?.image ? (
              <img
                src={session.user.image}
                alt={session.user.name || 'User'}
                className="w-7 h-7 rounded-full object-cover"
              />
            ) : (
              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-indigo-400 to-purple-500 flex items-center justify-center text-white font-bold text-[10px]">
                {session?.user?.name
                  ? session.user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
                  : session?.user?.email?.slice(0, 2).toUpperCase() || 'U'}
              </div>
            )}
            <div className={`overflow-hidden ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
              <p className="text-xs font-semibold text-slate-200 truncate">{session?.user?.name || 'User'}</p>
              <p className="text-[8px] text-slate-500 truncate">{session?.user?.email || ''}</p>
            </div>
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 h-screen overflow-y-auto pt-14 lg:pt-0">
        {children}
      </main>

      {/* Activity Panel */}
      <ActivityPanel
        isOpen={showActivityPanel}
        onClose={() => setShowActivityPanel(false)}
        projectId={projectId}
      />
    </div>
  )
}
