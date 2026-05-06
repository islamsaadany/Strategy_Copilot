'use client'

import { useState, useEffect, use } from 'react'
import { useSearchParams } from 'next/navigation'
import { ProjectLayout } from '@/components/layout/ProjectLayout'
import { Button } from '@/components/ui/Button'
import { Alert } from '@/components/ui/Alert'
import { SearchableSelect } from '@/components/ui/SearchableSelect'
import { INDUSTRIES } from '@/lib/constants/industries'
import {
  generateIndividualSwotTemplate,
  generateCollectiveSwotTemplate,
  generateIndividualCompetitiveTemplate,
  generateCollectiveCompetitiveTemplate,
  generateIndividualDirectionalTemplate,
  generateCollectiveDirectionalTemplate,
  type SwotData,
  type CompetitiveFactor,
  type DirectionForScoring,
} from '@/lib/exports/committeeScoringExports'

interface Department {
  id: string
  name: string
  description: string
}

interface CommitteeMember {
  id: string
  name: string
  title: string
}

interface BrandSettings {
  logo?: string
  logoDark?: string
  primaryColor: string
  secondaryColor: string
  accentColor: string
  fontFamily: string
  logoPosition: 'top-left' | 'top-right'
}

interface WhoWeAreAnswers {
  companyType: string
  whatWeProvide: string
  targetSegment: string
  geographicLocation: string
  howWeGetClients: string
  howWeOperate: string
  competitiveProposition: string
}

interface ProjectSettingsData {
  // Company Info fields
  companyName: string
  industry: string
  companySize: string
  whoWeAreAnswers: WhoWeAreAnswers | null
  // Project Context
  companyDescription: string
  industryContext: string
  language: string
  tone: string
  customTerminology: string[]
  minDirections: number
  maxDirections: number
  includeInternalDirections: boolean
  topicsToEmphasize: string[]
  topicsToExclude: string[]
  departments: Department[]
  committeeMembers: CommitteeMember[]
  branding: BrandSettings
}

const COMPANY_SIZES = [
  { value: 'startup', label: 'Startup (1-10 employees)' },
  { value: 'small', label: 'Small (11-50 employees)' },
  { value: 'medium', label: 'Medium (51-200 employees)' },
  { value: 'large', label: 'Large (201-1000 employees)' },
  { value: 'enterprise', label: 'Enterprise (1000+ employees)' },
]

const COMMON_DEPARTMENTS: Omit<Department, 'id'>[] = [
  { name: 'Human Resources', description: 'Employee recruitment, training, performance management, compensation, and organizational development' },
  { name: 'Finance', description: 'Financial planning, accounting, budgeting, treasury, and financial reporting' },
  { name: 'Operations', description: 'Production, supply chain management, quality control, and operational efficiency' },
  { name: 'Sales', description: 'Sales strategy, customer acquisition, account management, and revenue generation' },
  { name: 'Marketing', description: 'Brand management, digital marketing, market research, and customer engagement' },
  { name: 'Information Technology', description: 'IT infrastructure, software development, cybersecurity, and digital transformation' },
  { name: 'Customer Service', description: 'Customer support, service delivery, complaint handling, and customer satisfaction' },
  { name: 'Research & Development', description: 'Product innovation, research initiatives, and new technology development' },
  { name: 'Legal & Compliance', description: 'Legal affairs, regulatory compliance, contracts, and risk management' },
  { name: 'Procurement', description: 'Vendor management, purchasing, contract negotiations, and supply sourcing' },
]

const defaultBranding: BrandSettings = {
  primaryColor: '#0F2C69',
  secondaryColor: '#3B82F6',
  accentColor: '#10B981',
  fontFamily: 'Inter',
  logoPosition: 'top-right',
}

const defaultSettings: ProjectSettingsData = {
  // Company Info fields
  companyName: '',
  industry: '',
  companySize: '',
  whoWeAreAnswers: null,
  // Project Context
  companyDescription: '',
  industryContext: '',
  language: 'English',
  tone: 'Professional',
  customTerminology: [],
  minDirections: 8,
  maxDirections: 12,
  includeInternalDirections: true,
  topicsToEmphasize: [],
  topicsToExclude: [],
  departments: [],
  committeeMembers: [],
  branding: defaultBranding,
}

type SettingsTab = 'company-info' | 'branding' | 'departments' | 'committee' | 'exports'

const settingsTabs: { id: SettingsTab; label: string }[] = [
  { id: 'company-info', label: 'Company Info' },
  { id: 'branding', label: 'Branding' },
  { id: 'departments', label: 'Departments' },
  { id: 'committee', label: 'Committee' },
  { id: 'exports', label: 'Exports' },
]

export function SettingsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: projectId } = use(params)
  const searchParams = useSearchParams()

  const [project, setProject] = useState<{ name: string } | null>(null)
  const [projectName, setProjectName] = useState('')
  const [isSavingProjectName, setIsSavingProjectName] = useState(false)
  const [settings, setSettings] = useState<ProjectSettingsData>(defaultSettings)
  const [isSaving, setIsSaving] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [isDownloading, setIsDownloading] = useState<string | null>(null)
  const tabParam = searchParams.get('tab') as SettingsTab | null
  const validTabs: SettingsTab[] = ['company-info', 'branding', 'departments', 'committee', 'exports']
  const [activeTab, setActiveTab] = useState<SettingsTab>(
    tabParam && validTabs.includes(tabParam) ? tabParam : 'company-info'
  )

  useEffect(() => {
    fetchProjectSettings()
  }, [projectId])

  const fetchProjectSettings = async () => {
    try {
      setIsLoading(true)
      const response = await fetch(`/api/project-settings/${projectId}`)
      const data = await response.json()

      if (data.success) {
        setProject({ name: data.data.projectName })
        setProjectName(data.data.projectName || '')
        const apiSettings = data.data.settings || {}
        setSettings({
          ...defaultSettings,
          ...apiSettings,
          // Ensure array fields are never null (API returns null for unset JSON fields)
          departments: Array.isArray(apiSettings.departments) ? apiSettings.departments : defaultSettings.departments,
          committeeMembers: Array.isArray(apiSettings.committeeMembers) ? apiSettings.committeeMembers : defaultSettings.committeeMembers,
          customTerminology: Array.isArray(apiSettings.customTerminology) ? apiSettings.customTerminology : defaultSettings.customTerminology,
          topicsToEmphasize: Array.isArray(apiSettings.topicsToEmphasize) ? apiSettings.topicsToEmphasize : defaultSettings.topicsToEmphasize,
          topicsToExclude: Array.isArray(apiSettings.topicsToExclude) ? apiSettings.topicsToExclude : defaultSettings.topicsToExclude,
          branding: { ...defaultBranding, ...apiSettings.branding },
        })
      } else {
        setError(data.error || 'Failed to load settings')
      }
    } catch (err) {
      console.error('Failed to fetch project settings:', err)
      setError('Failed to load settings')
    } finally {
      setIsLoading(false)
    }
  }

  const saveProjectName = async () => {
    if (!projectName.trim() || projectName.trim() === project?.name) return
    try {
      setIsSavingProjectName(true)
      setError(null)
      const response = await fetch(`/api/projects/${projectId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: projectName.trim() }),
      })
      const data = await response.json()
      if (data.success) {
        setProject({ name: data.data.name })
        setProjectName(data.data.name)
        setSuccess('Project name updated')
        setTimeout(() => setSuccess(null), 3000)
      } else {
        setError(data.error || 'Failed to update project name')
      }
    } catch {
      setError('Failed to update project name')
    } finally {
      setIsSavingProjectName(false)
    }
  }

  const saveSettings = async () => {
    try {
      setIsSaving(true)
      setError(null)

      const response = await fetch(`/api/project-settings/${projectId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      })

      const data = await response.json()

      if (data.success) {
        setSuccess('Settings saved successfully')
        setTimeout(() => setSuccess(null), 3000)
      } else {
        setError(data.error || 'Failed to save settings')
      }
    } catch {
      setError('Failed to save settings')
    } finally {
      setIsSaving(false)
    }
  }

  const updateSetting = <K extends keyof ProjectSettingsData>(
    key: K,
    value: ProjectSettingsData[K]
  ) => {
    setSettings(prev => ({ ...prev, [key]: value }))
  }

  const updateBranding = <K extends keyof BrandSettings>(
    key: K,
    value: BrandSettings[K]
  ) => {
    setSettings(prev => ({
      ...prev,
      branding: { ...prev.branding, [key]: value },
    }))
  }

  const addArrayItem = (key: 'customTerminology' | 'topicsToEmphasize' | 'topicsToExclude') => {
    setSettings(prev => ({
      ...prev,
      [key]: [...(prev[key] || []), ''],
    }))
  }

  const updateArrayItem = (
    key: 'customTerminology' | 'topicsToEmphasize' | 'topicsToExclude',
    index: number,
    value: string
  ) => {
    setSettings(prev => ({
      ...prev,
      [key]: prev[key].map((item, i) => (i === index ? value : item)),
    }))
  }

  const removeArrayItem = (
    key: 'customTerminology' | 'topicsToEmphasize' | 'topicsToExclude',
    index: number
  ) => {
    setSettings(prev => ({
      ...prev,
      [key]: prev[key].filter((_, i) => i !== index),
    }))
  }

  const addCommonDepartment = (dept: Omit<Department, 'id'>) => {
    if (settings.departments.some(d => d.name.toLowerCase() === dept.name.toLowerCase())) {
      return
    }
    const newDept: Department = {
      id: `dept_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      ...dept,
    }
    setSettings(prev => ({
      ...prev,
      departments: [...prev.departments, newDept],
    }))
  }

  const addCustomDepartment = () => {
    const newDept: Department = {
      id: `dept_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      name: '',
      description: '',
    }
    setSettings(prev => ({
      ...prev,
      departments: [...prev.departments, newDept],
    }))
  }

  const updateDepartment = (id: string, updates: Partial<Department>) => {
    setSettings(prev => ({
      ...prev,
      departments: prev.departments.map(d =>
        d.id === id ? { ...d, ...updates } : d
      ),
    }))
  }

  const removeDepartment = (id: string) => {
    setSettings(prev => ({
      ...prev,
      departments: prev.departments.filter(d => d.id !== id),
    }))
  }

  const isDepartmentAdded = (name: string) => {
    return settings.departments.some(d => d.name.toLowerCase() === name.toLowerCase())
  }

  const addCommitteeMember = () => {
    const newMember: CommitteeMember = {
      id: `member_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      name: '',
      title: '',
    }
    setSettings(prev => ({
      ...prev,
      committeeMembers: [...prev.committeeMembers, newMember],
    }))
  }

  const updateCommitteeMember = (id: string, updates: Partial<CommitteeMember>) => {
    setSettings(prev => ({
      ...prev,
      committeeMembers: prev.committeeMembers.map(m =>
        m.id === id ? { ...m, ...updates } : m
      ),
    }))
  }

  const removeCommitteeMember = (id: string) => {
    setSettings(prev => ({
      ...prev,
      committeeMembers: prev.committeeMembers.filter(m => m.id !== id),
    }))
  }

  // Sample data for template testing
  const getSampleSwotData = (): SwotData => ({
    strengths: [
      { item: 'Strong brand recognition in the market' },
      { item: 'Experienced and skilled workforce' },
      { item: 'Robust financial position' },
    ],
    weaknesses: [
      { item: 'Limited digital presence' },
      { item: 'Outdated technology infrastructure' },
    ],
    opportunities: [
      { item: 'Emerging markets expansion potential' },
      { item: 'Digital transformation initiatives' },
      { item: 'Strategic partnership opportunities' },
    ],
    threats: [
      { item: 'Increasing competition from new entrants' },
      { item: 'Regulatory changes in key markets' },
    ],
  })

  const getSampleCompetitiveFactors = (): { external: CompetitiveFactor[]; internal: CompetitiveFactor[] } => ({
    external: [
      {
        id: '1',
        name: 'Market Growth Rate',
        descriptions: {
          btc: 'Market is stable with focus on cost efficiency and operational excellence',
          bts: 'Market growth driven by customized solutions and customer relationships',
          bp: 'Market growth driven by innovation, new products, and technological advancement',
        },
      },
    ],
    internal: [
      {
        id: '1',
        name: 'Operational Efficiency',
        descriptions: {
          btc: 'Excellence in streamlined, low-cost operations and process optimization',
          bts: 'Flexible operations adapted to individual customer needs',
          bp: 'Operations focused on rapid R&D and product iteration',
        },
      },
    ],
  })

  const getSampleDirections = (): DirectionForScoring[] => [
    { id: '1', name: 'Digital Transformation Initiative', description: 'Modernize IT infrastructure', category: 'Integration' },
    { id: '2', name: 'Market Expansion', description: 'Expand to new markets', category: 'Growth' },
  ]

  const handleDownloadTemplate = async (templateType: string) => {
    setIsDownloading(templateType)
    try {
      const projectName = project?.name || 'Sample Project'

      switch (templateType) {
        case 'swot-individual':
          await generateIndividualSwotTemplate(getSampleSwotData(), projectName)
          break
        case 'swot-collective':
          if (settings.committeeMembers.length === 0) {
            setError('Please add committee members first')
            break
          }
          await generateCollectiveSwotTemplate(getSampleSwotData(), settings.committeeMembers, projectName)
          break
        case 'competitive-individual':
          const factors = getSampleCompetitiveFactors()
          await generateIndividualCompetitiveTemplate(factors.external, factors.internal, projectName)
          break
        case 'competitive-collective':
          if (settings.committeeMembers.length === 0) {
            setError('Please add committee members first')
            break
          }
          const factors2 = getSampleCompetitiveFactors()
          await generateCollectiveCompetitiveTemplate(factors2.external, factors2.internal, settings.committeeMembers, projectName)
          break
        case 'directional-individual':
          await generateIndividualDirectionalTemplate(getSampleDirections(), projectName)
          break
        case 'directional-collective':
          if (settings.committeeMembers.length === 0) {
            setError('Please add committee members first')
            break
          }
          await generateCollectiveDirectionalTemplate(getSampleDirections(), settings.committeeMembers, projectName)
          break
      }
    } catch {
      setError('Failed to download template')
    } finally {
      setIsDownloading(null)
    }
  }

  const handleExportExcel = async () => {
    setIsDownloading('excel')
    try {
      const response = await fetch(`/api/projects/${projectId}/export/excel`)
      if (!response.ok) {
        throw new Error('Failed to export')
      }
      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${project?.name || 'project'}-strategy-export.xlsx`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
      setSuccess('Excel export downloaded successfully')
      setTimeout(() => setSuccess(null), 3000)
    } catch {
      setError('Failed to export Excel file')
    } finally {
      setIsDownloading(null)
    }
  }

  if (isLoading) {
    return (
      <ProjectLayout projectId={projectId} projectName="Loading...">
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </ProjectLayout>
    )
  }

  return (
    <ProjectLayout projectId={projectId} projectName={project?.name || 'Project'}>
      <div className="min-h-screen bg-white">
        {/* Alerts */}
        <div className="max-w-4xl mx-auto px-6 pt-4">
          {error && <Alert type="error" message={error} onClose={() => setError(null)} />}
          {success && <Alert type="success" message={success} onClose={() => setSuccess(null)} />}
        </div>

        {/* Main Content with Sidebar */}
        <div className="max-w-4xl mx-auto px-6 py-8">
          <div className="flex gap-12">
            {/* Sidebar Navigation */}
            <aside className="hidden lg:block flex-shrink-0">
              <nav className="sticky top-20 w-40">
                <ul className="space-y-0.5">
                  {settingsTabs.map((tab) => {
                    const isActive = activeTab === tab.id
                    return (
                      <li key={tab.id}>
                        <button
                          onClick={() => setActiveTab(tab.id)}
                          className={`w-full text-left px-3 py-2 text-sm transition-colors ${
                            isActive
                              ? 'bg-slate-100 text-slate-900 font-medium'
                              : 'text-slate-500 hover:text-slate-900'
                          }`}
                        >
                          {tab.label}
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </nav>
            </aside>

            {/* Content */}
            <div className="flex-1 min-w-0">
              {/* Company Info Section */}
              {activeTab === 'company-info' && (
                <SettingsSection title="Company Info" description="Company details and organization identity" onSave={saveSettings} isSaving={isSaving}>
                  <div className="space-y-6">
                    {/* Project Name */}
                    <SettingsCard title="Project Name" description="The name of this strategic planning project">
                      <div className="flex items-end gap-3">
                        <div className="flex-1">
                          <input
                            type="text"
                            value={projectName}
                            onChange={(e) => setProjectName(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' && projectName.trim() && !isSavingProjectName) {
                                saveProjectName()
                              }
                            }}
                            placeholder="e.g., Strategic Plan 2026"
                            className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                          />
                        </div>
                        <Button
                          onClick={saveProjectName}
                          isLoading={isSavingProjectName}
                          disabled={!projectName.trim() || projectName.trim() === project?.name}
                          size="sm"
                        >
                          Update
                        </Button>
                      </div>
                    </SettingsCard>

                    {/* Basic Company Info */}
                    <SettingsCard title="Basic Information" description="Core company details">
                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-slate-700 mb-1">
                            Company Name
                          </label>
                          <input
                            type="text"
                            value={settings.companyName || ''}
                            onChange={(e) => updateSetting('companyName', e.target.value)}
                            placeholder="e.g., Acme Corporation"
                            className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <SearchableSelect
                            label="Industry"
                            options={INDUSTRIES}
                            value={settings.industry || ''}
                            onChange={(value) => updateSetting('industry', value)}
                            placeholder="Search or select industry..."
                          />
                          <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">
                              Company Size
                            </label>
                            <select
                              value={settings.companySize || ''}
                              onChange={(e) => updateSetting('companySize', e.target.value)}
                              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                            >
                              <option value="">Select size...</option>
                              {COMPANY_SIZES.map(size => (
                                <option key={size.value} value={size.value}>{size.label}</option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </div>
                    </SettingsCard>

                  </div>
                </SettingsSection>
              )}

              {/* Branding Section */}
              {activeTab === 'branding' && (
                <SettingsSection title="Branding" description="Customize export appearance with your brand" onSave={saveSettings} isSaving={isSaving}>
                  <div className="space-y-6">
                    <div className="text-sm text-slate-600 pb-4 border-b border-slate-100">
                      Brand settings are applied to PDF and PowerPoint exports. Upload your logo and set your colors for professional, branded output.
                    </div>

                    {/* Logo Upload */}
                    <SettingsCard title="Logo" description="Upload logos for light and dark backgrounds">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs text-slate-500 mb-2">Dark Background</label>
                          <div className="border border-slate-200 rounded-lg p-6 text-center hover:border-slate-300 transition-colors cursor-pointer">
                            <svg className="w-6 h-6 mx-auto text-slate-400 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                            <p className="text-xs text-slate-400">Coming Soon</p>
                          </div>
                        </div>
                        <div>
                          <label className="block text-xs text-slate-500 mb-2">Light Background</label>
                          <div className="border border-slate-200 rounded-lg p-6 text-center hover:border-slate-300 transition-colors cursor-pointer">
                            <svg className="w-6 h-6 mx-auto text-slate-400 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                            <p className="text-xs text-slate-400">Coming Soon</p>
                          </div>
                        </div>
                      </div>
                    </SettingsCard>

                    {/* Colors */}
                    <SettingsCard title="Brand Colors" description="Set your primary brand colors for exports">
                      <div className="grid grid-cols-3 gap-4">
                        <div>
                          <label className="block text-xs text-slate-500 mb-2">Primary</label>
                          <div className="flex items-center gap-2">
                            <input
                              type="color"
                              value={settings.branding.primaryColor}
                              onChange={(e) => updateBranding('primaryColor', e.target.value)}
                              className="w-8 h-8 rounded border border-slate-200 cursor-pointer"
                            />
                            <input
                              type="text"
                              value={settings.branding.primaryColor}
                              onChange={(e) => updateBranding('primaryColor', e.target.value)}
                              className="flex-1 px-2 py-1.5 border border-slate-200 rounded text-sm uppercase"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block text-xs text-slate-500 mb-2">Secondary</label>
                          <div className="flex items-center gap-2">
                            <input
                              type="color"
                              value={settings.branding.secondaryColor}
                              onChange={(e) => updateBranding('secondaryColor', e.target.value)}
                              className="w-8 h-8 rounded border border-slate-200 cursor-pointer"
                            />
                            <input
                              type="text"
                              value={settings.branding.secondaryColor}
                              onChange={(e) => updateBranding('secondaryColor', e.target.value)}
                              className="flex-1 px-2 py-1.5 border border-slate-200 rounded text-sm uppercase"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block text-xs text-slate-500 mb-2">Accent</label>
                          <div className="flex items-center gap-2">
                            <input
                              type="color"
                              value={settings.branding.accentColor}
                              onChange={(e) => updateBranding('accentColor', e.target.value)}
                              className="w-8 h-8 rounded border border-slate-200 cursor-pointer"
                            />
                            <input
                              type="text"
                              value={settings.branding.accentColor}
                              onChange={(e) => updateBranding('accentColor', e.target.value)}
                              className="flex-1 px-2 py-1.5 border border-slate-200 rounded text-sm uppercase"
                            />
                          </div>
                        </div>
                      </div>
                    </SettingsCard>

                    {/* Font & Logo Position */}
                    <SettingsCard title="Typography & Layout" description="Font and logo placement preferences">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs text-slate-500 mb-2">Font Family</label>
                          <select
                            value={settings.branding.fontFamily}
                            onChange={(e) => updateBranding('fontFamily', e.target.value)}
                            className="w-full px-3 py-2 border border-slate-200 rounded text-sm"
                          >
                            <option value="Inter">Inter (Modern)</option>
                            <option value="Roboto">Roboto (Clean)</option>
                            <option value="Merriweather">Merriweather (Classic)</option>
                            <option value="Arial">Arial (Universal)</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs text-slate-500 mb-2">Logo Position</label>
                          <select
                            value={settings.branding.logoPosition}
                            onChange={(e) => updateBranding('logoPosition', e.target.value as 'top-left' | 'top-right')}
                            className="w-full px-3 py-2 border border-slate-200 rounded text-sm"
                          >
                            <option value="top-left">Top Left</option>
                            <option value="top-right">Top Right</option>
                          </select>
                        </div>
                      </div>
                    </SettingsCard>
                  </div>
                </SettingsSection>
              )}

              {/* Departments Section */}
              {activeTab === 'departments' && (
                <SettingsSection title="Departments" description="Configure departments for SWOT analysis" onSave={saveSettings} isSaving={isSaving}>
                  <div className="space-y-6">
                    <SettingsCard title="Quick Add" description="Add common departments to your project">
                      <div className="flex flex-wrap gap-2">
                        {COMMON_DEPARTMENTS.map((dept) => {
                          const isAdded = isDepartmentAdded(dept.name)
                          return (
                            <button
                              key={dept.name}
                              onClick={() => !isAdded && addCommonDepartment(dept)}
                              disabled={isAdded}
                              className={`px-3 py-1.5 text-xs rounded-full border transition-colors ${
                                isAdded
                                  ? 'bg-slate-100 border-slate-200 text-slate-500'
                                  : 'bg-white border-slate-200 text-slate-700 hover:border-slate-400'
                              }`}
                            >
                              {isAdded && '✓ '}{dept.name}
                            </button>
                          )
                        })}
                      </div>
                    </SettingsCard>

                    <SettingsCard
                      title={`Added Departments (${settings.departments.length})`}
                      description="Manage your project departments"
                      action={
                        <button
                          onClick={addCustomDepartment}
                          className="text-xs text-blue-600 hover:text-blue-700"
                        >
                          + Add Custom
                        </button>
                      }
                    >
                      {settings.departments.length === 0 ? (
                        <p className="text-sm text-slate-400 italic text-center py-4">No departments added</p>
                      ) : (
                        <div className="space-y-3">
                          {settings.departments.map((dept) => (
                            <div key={dept.id} className="border border-slate-200 rounded-lg p-3">
                              <div className="flex items-start gap-3">
                                <div className="flex-1 space-y-2">
                                  <input
                                    type="text"
                                    value={dept.name}
                                    onChange={(e) => updateDepartment(dept.id, { name: e.target.value })}
                                    placeholder="Department name"
                                    className="w-full px-2 py-1.5 border border-slate-200 rounded text-sm font-medium"
                                  />
                                  <textarea
                                    value={dept.description}
                                    onChange={(e) => updateDepartment(dept.id, { description: e.target.value })}
                                    placeholder="Description..."
                                    className="w-full px-2 py-1.5 border border-slate-200 rounded text-sm resize-none"
                                    rows={2}
                                  />
                                </div>
                                <button
                                  onClick={() => removeDepartment(dept.id)}
                                  className="text-slate-400 hover:text-red-500"
                                >
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                  </svg>
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </SettingsCard>
                  </div>
                </SettingsSection>
              )}

              {/* Committee Section */}
              {activeTab === 'committee' && (
                <SettingsSection title="Scoring Committee" description="Configure committee members for scoring sessions" onSave={saveSettings} isSaving={isSaving}>
                  <div className="space-y-6">
                    <div className="text-sm text-slate-600 pb-4 border-b border-slate-100">
                      Committee members appear in downloadable scoring templates for Corporate Strategy, Competitive Strategy, and Directional Strategy.
                    </div>

                    <SettingsCard
                      title={`Members (${settings.committeeMembers.length})`}
                      description="Add people who will score strategic options"
                      action={
                        <button
                          onClick={addCommitteeMember}
                          className="text-xs text-blue-600 hover:text-blue-700"
                        >
                          + Add Member
                        </button>
                      }
                    >
                      {settings.committeeMembers.length === 0 ? (
                        <p className="text-sm text-slate-400 italic text-center py-4">No committee members added</p>
                      ) : (
                        <div className="space-y-3">
                          {settings.committeeMembers.map((member, index) => (
                            <div key={member.id} className="border border-slate-200 rounded-lg p-3">
                              <div className="flex items-center gap-3">
                                <div className="w-7 h-7 bg-slate-100 text-slate-600 rounded-full flex items-center justify-center text-xs font-medium">
                                  {index + 1}
                                </div>
                                <div className="flex-1 grid grid-cols-2 gap-3">
                                  <input
                                    type="text"
                                    value={member.name}
                                    onChange={(e) => updateCommitteeMember(member.id, { name: e.target.value })}
                                    placeholder="Name"
                                    className="px-2 py-1.5 border border-slate-200 rounded text-sm"
                                  />
                                  <input
                                    type="text"
                                    value={member.title}
                                    onChange={(e) => updateCommitteeMember(member.id, { title: e.target.value })}
                                    placeholder="Title/Role"
                                    className="px-2 py-1.5 border border-slate-200 rounded text-sm"
                                  />
                                </div>
                                <button
                                  onClick={() => removeCommitteeMember(member.id)}
                                  className="text-slate-400 hover:text-red-500"
                                >
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                  </svg>
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </SettingsCard>
                  </div>
                </SettingsSection>
              )}

              {/* Exports Section */}
              {activeTab === 'exports' && (
                <SettingsSection title="Exports" description="Download project data and scoring templates">
                  <div className="space-y-6">
                    <SettingsCard title="Full Project Export" description="Download your complete strategic plan in different formats">
                      <div className="flex flex-wrap gap-3">
                        <button disabled className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-400 cursor-not-allowed">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                          </svg>
                          PDF Document
                          <span className="text-xs">(Coming Soon)</span>
                        </button>
                        <button disabled className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-400 cursor-not-allowed">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                          </svg>
                          PowerPoint
                          <span className="text-xs">(Coming Soon)</span>
                        </button>
                        <button
                          onClick={handleExportExcel}
                          disabled={isDownloading === 'excel'}
                          className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-700 hover:border-slate-400 transition-colors disabled:opacity-50"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                          </svg>
                          {isDownloading === 'excel' ? 'Exporting...' : 'Excel Data'}
                        </button>
                      </div>
                    </SettingsCard>

                    {settings.committeeMembers.length > 0 && (
                      <SettingsCard title="Scoring Templates" description="Download templates for committee scoring sessions">
                        <div className="space-y-4">
                          {/* SWOT Templates */}
                          <div className="flex items-center justify-between py-3 border-b border-slate-100">
                            <div className="flex items-center gap-2">
                              <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                              <span className="text-sm text-slate-700">Corporate Strategy (SWOT)</span>
                            </div>
                            <div className="flex gap-2">
                              <button
                                onClick={() => handleDownloadTemplate('swot-individual')}
                                disabled={isDownloading === 'swot-individual'}
                                className="text-xs px-3 py-1.5 bg-white border border-slate-200 rounded hover:border-slate-400 disabled:opacity-50"
                              >
                                {isDownloading === 'swot-individual' ? '...' : 'Individual'}
                              </button>
                              <button
                                onClick={() => handleDownloadTemplate('swot-collective')}
                                disabled={isDownloading === 'swot-collective'}
                                className="text-xs px-3 py-1.5 bg-white border border-slate-200 rounded hover:border-slate-400 disabled:opacity-50"
                              >
                                {isDownloading === 'swot-collective' ? '...' : 'Collective'}
                              </button>
                            </div>
                          </div>

                          {/* Competitive Templates */}
                          <div className="flex items-center justify-between py-3 border-b border-slate-100">
                            <div className="flex items-center gap-2">
                              <span className="w-2 h-2 rounded-full bg-purple-500"></span>
                              <span className="text-sm text-slate-700">Competitive Strategy</span>
                            </div>
                            <div className="flex gap-2">
                              <button
                                onClick={() => handleDownloadTemplate('competitive-individual')}
                                disabled={isDownloading === 'competitive-individual'}
                                className="text-xs px-3 py-1.5 bg-white border border-slate-200 rounded hover:border-slate-400 disabled:opacity-50"
                              >
                                {isDownloading === 'competitive-individual' ? '...' : 'Individual'}
                              </button>
                              <button
                                onClick={() => handleDownloadTemplate('competitive-collective')}
                                disabled={isDownloading === 'competitive-collective'}
                                className="text-xs px-3 py-1.5 bg-white border border-slate-200 rounded hover:border-slate-400 disabled:opacity-50"
                              >
                                {isDownloading === 'competitive-collective' ? '...' : 'Collective'}
                              </button>
                            </div>
                          </div>

                          {/* Directional Templates */}
                          <div className="flex items-center justify-between py-3">
                            <div className="flex items-center gap-2">
                              <span className="w-2 h-2 rounded-full bg-green-500"></span>
                              <span className="text-sm text-slate-700">Directional Strategy</span>
                            </div>
                            <div className="flex gap-2">
                              <button
                                onClick={() => handleDownloadTemplate('directional-individual')}
                                disabled={isDownloading === 'directional-individual'}
                                className="text-xs px-3 py-1.5 bg-white border border-slate-200 rounded hover:border-slate-400 disabled:opacity-50"
                              >
                                {isDownloading === 'directional-individual' ? '...' : 'Individual'}
                              </button>
                              <button
                                onClick={() => handleDownloadTemplate('directional-collective')}
                                disabled={isDownloading === 'directional-collective'}
                                className="text-xs px-3 py-1.5 bg-white border border-slate-200 rounded hover:border-slate-400 disabled:opacity-50"
                              >
                                {isDownloading === 'directional-collective' ? '...' : 'Collective'}
                              </button>
                            </div>
                          </div>
                        </div>
                      </SettingsCard>
                    )}

                    {settings.committeeMembers.length === 0 && (
                      <div className="text-sm text-slate-500 bg-slate-50 rounded-lg p-4">
                        Add committee members in the Committee tab to enable scoring template downloads.
                      </div>
                    )}
                  </div>
                </SettingsSection>
              )}
            </div>
          </div>
        </div>
      </div>
    </ProjectLayout>
  )
}

// Settings Section Component - wraps content with title and optional save button
function SettingsSection({
  title,
  description,
  children,
  onSave,
  isSaving,
}: {
  title: string
  description: string
  children: React.ReactNode
  onSave?: () => void
  isSaving?: boolean
}) {
  return (
    <div>
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">{title}</h1>
          <p className="text-sm text-slate-500 mt-1">{description}</p>
        </div>
        {onSave && (
          <Button onClick={onSave} isLoading={isSaving} size="sm">
            Save
          </Button>
        )}
      </div>
      {children}
    </div>
  )
}

// Settings Card Component - individual setting groups
function SettingsCard({
  title,
  description,
  children,
  action,
}: {
  title: string
  description?: string
  children: React.ReactNode
  action?: React.ReactNode
}) {
  return (
    <div className="border border-slate-200 rounded-lg overflow-hidden">
      <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-medium text-slate-900">{title}</h3>
          {description && <p className="text-xs text-slate-500 mt-0.5">{description}</p>}
        </div>
        {action}
      </div>
      <div className="px-4 py-4">
        {children}
      </div>
    </div>
  )
}
