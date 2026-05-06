'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
// StickyLogo removed - main Header already has the logo

// Tab components
import TestingLogTab from './tabs/TestingLogTab'
import FeedbackTab from './tabs/FeedbackTab'

type TabType = 'testing' | 'bugs' | 'enhancements' | 'ideas'

const TABS: { id: TabType; label: string; icon: string }[] = [
  { id: 'testing', label: 'Testing Log', icon: '🧪' },
  { id: 'bugs', label: 'Bugs', icon: '🐛' },
  { id: 'enhancements', label: 'Enhancements', icon: '✨' },
  { id: 'ideas', label: 'Ideas', icon: '💡' },
]

export default function FeaturesLogPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const searchParams = useSearchParams()

  const initialTab = (searchParams.get('tab') as TabType) || 'testing'
  const [activeTab, setActiveTab] = useState<TabType>(initialTab)

  // Check if user is super user
  useEffect(() => {
    if (status === 'authenticated' && session?.user?.role !== 'SUPER_USER') {
      router.push('/')
    }
  }, [status, session, router])

  // Update URL when tab changes
  const handleTabChange = (tab: TabType) => {
    setActiveTab(tab)
    router.push(`/admin/features-log?tab=${tab}`, { scroll: false })
  }

  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (session?.user?.role !== 'SUPER_USER') {
    return null
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center h-14 gap-3 pl-14">
            <span className="text-sm font-medium text-gray-600">Features Log</span>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Page Title */}
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Features Log</h1>
            <p className="text-sm text-gray-600 mt-1">
              Track features, bugs, enhancements, and ideas
            </p>
          </div>
          <Link
            href="/"
            className="px-4 py-2 text-sm text-gray-600 hover:text-gray-900 border border-gray-200 rounded-lg hover:bg-gray-50"
          >
            Back to Projects
          </Link>
        </div>

        {/* Tab Navigation */}
        <div className="mb-6 border-b border-gray-200">
          <nav className="flex gap-1">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => handleTabChange(tab.id)}
                className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors flex items-center gap-2 ${
                  activeTab === tab.id
                    ? 'border-indigo-500 text-indigo-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <span>{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Tab Content */}
        {activeTab === 'testing' && <TestingLogTab />}
        {activeTab === 'bugs' && <FeedbackTab type="BUG" />}
        {activeTab === 'enhancements' && <FeedbackTab type="ENHANCEMENT" />}
        {activeTab === 'ideas' && <FeedbackTab type="IDEA" />}
      </div>
    </div>
  )
}
