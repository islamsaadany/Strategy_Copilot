'use client'

import { useState, useEffect, use } from 'react'
import { ProjectLayout } from '@/components/layout/ProjectLayout'
import { usePhaseAccess } from '@/lib/hooks/usePhaseAccess'
import { Alert } from '@/components/ui/Alert'
import { TacticalPlans } from '@/components/plans/TacticalPlans'
import { CorporateObjectives } from '@/components/plans/CorporateObjectives'
import { FunctionalObjectives } from '@/components/plans/FunctionalObjectives'
import { ChatPanel, ChatButton } from '@/components/comments/ChatPanel'

type PlansTab = 'tactical' | 'objectives'
type ObjectivesSubTab = 'company' | 'functional'

export function PlansPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: projectId } = use(params)
  const { checked: phaseAccessChecked } = usePhaseAccess(projectId, 'plans')

  const [project, setProject] = useState<any>(null)
  const [activeTab, setActiveTab] = useState<PlansTab>('tactical')
  const [objectivesSubTab, setObjectivesSubTab] = useState<ObjectivesSubTab>('company')
  const [companyFormat, setCompanyFormat] = useState<'smart' | 'bsc' | 'okr'>('smart')
  const [error, setError] = useState<string | null>(null)

  // Chat panel state - separate counts for each section
  const [showChatPanel, setShowChatPanel] = useState(false)
  const [commentCounts, setCommentCounts] = useState<Record<PlansTab, number>>({
    tactical: 0,
    objectives: 0,
  })

  useEffect(() => {
    fetchProjectData()
    fetchCompanyObjectivesFormat()
    fetchAllCommentCounts()
  }, [projectId])

  // Fetch unresolved comment counts for all sections
  const fetchAllCommentCounts = async () => {
    const sections: PlansTab[] = ['tactical', 'objectives']
    const counts: Record<PlansTab, number> = { tactical: 0, objectives: 0 }

    for (const section of sections) {
      try {
        const params = new URLSearchParams({ projectId, phase: `execution-${section}` })
        const response = await fetch(`/api/comments?${params}`)
        const data = await response.json()
        if (data.success) {
          counts[section] = data.data.filter((c: { resolved: boolean }) => !c.resolved).length
        }
      } catch (error) {
        console.error(`Failed to fetch comment count for ${section}:`, error)
      }
    }
    setCommentCounts(counts)
  }

  const fetchProjectData = async () => {
    try {
      const response = await fetch(`/api/projects/${projectId}`)
      const data = await response.json()
      if (data.success) {
        setProject(data.data)
      }
    } catch (err) {
      console.error('Failed to fetch project:', err)
    }
  }

  const fetchCompanyObjectivesFormat = async () => {
    try {
      const response = await fetch(`/api/objectives/corporate/${projectId}`)
      const data = await response.json()
      if (data.success && data.data.latestIteration?.format) {
        setCompanyFormat(data.data.latestIteration.format)
      }
    } catch (err) {
      console.error('Failed to fetch company objectives format:', err)
    }
  }

  if (!project) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  const tabs: { id: PlansTab; label: string; icon: React.ReactNode }[] = [
    {
      id: 'tactical',
      label: 'Tactical Plans',
      icon: (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
        </svg>
      )
    },
    {
      id: 'objectives',
      label: 'Objectives',
      icon: (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
        </svg>
      )
    },
  ]

  const tabLabels: Record<PlansTab, string> = {
    tactical: 'Tactical Plans',
    objectives: 'Objectives',
  }

  return (
    <ProjectLayout projectId={projectId} projectName={project.name}>
      <ChatPanel
        isOpen={showChatPanel}
        onClose={() => {
          setShowChatPanel(false)
          fetchAllCommentCounts()
        }}
        projectId={projectId}
        phase={`execution-${activeTab}`}
        title={`${tabLabels[activeTab]} Comments`}
      />

      <div className="flex flex-col">
        {/* Sticky Header Section */}
        <div className="sticky top-0 z-20 bg-slate-50 shadow-sm">
          <div className="p-4 lg:px-8 lg:pt-6 lg:pb-4">
            <div className="max-w-7xl mx-auto">
              {/* Header */}
              <header className="flex justify-between items-start mb-6">
                <div>
                  <h1 className="text-4xl font-black text-slate-900 tracking-tight">Execution & Objectives</h1>
                  <p className="text-slate-500 font-medium mt-3">Transform strategies into actionable plans and measurable objectives</p>
                </div>
                <ChatButton
                  onClick={() => setShowChatPanel(true)}
                  unresolvedCount={commentCounts[activeTab]}
                  label={tabLabels[activeTab]}
                />
              </header>

              {/* Tab Navigation */}
              <div className="flex flex-wrap gap-2">
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`
                      px-4 py-2 rounded-xl font-medium text-sm transition-all flex items-center gap-2
                      ${
                        activeTab === tab.id
                          ? 'bg-indigo-600 text-white shadow-md'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }
                    `}
                  >
                    {tab.icon}
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
          {/* Bottom border for sticky header */}
          <div className="h-px bg-slate-200" />
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 p-8 lg:px-12 lg:pb-12">
          <div className="max-w-7xl mx-auto">
            {/* Alerts */}
            {error && <Alert type="error" message={error} onClose={() => setError(null)} />}

            {/* Tab Content */}
            <div className="min-h-[400px]">
              {activeTab === 'tactical' && <TacticalPlans projectId={projectId} />}
              {activeTab === 'objectives' && (
                <div className="space-y-4">
                  {/* Objectives Sub-tabs */}
                  <div className="flex border-b border-gray-200">
                    <button
                      onClick={() => setObjectivesSubTab('company')}
                      className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors flex items-center gap-2 ${
                        objectivesSubTab === 'company'
                          ? 'border-indigo-500 text-indigo-600'
                          : 'border-transparent text-gray-500 hover:text-gray-700'
                      }`}
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                      </svg>
                      Company Objectives
                    </button>
                    <button
                      onClick={() => setObjectivesSubTab('functional')}
                      className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors flex items-center gap-2 ${
                        objectivesSubTab === 'functional'
                          ? 'border-indigo-500 text-indigo-600'
                          : 'border-transparent text-gray-500 hover:text-gray-700'
                      }`}
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                      </svg>
                      Functional Objectives
                    </button>
                  </div>

                  {/* Sub-tab Content */}
                  {objectivesSubTab === 'company' && <CorporateObjectives projectId={projectId} />}
                  {objectivesSubTab === 'functional' && (
                    <FunctionalObjectives projectId={projectId} companyFormat={companyFormat} />
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </ProjectLayout>
  )
}
