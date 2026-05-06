'use client'

import { useState, useEffect, useRef } from 'react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { SearchableSelect } from '@/components/ui/SearchableSelect'
import { INDUSTRIES } from '@/lib/constants/industries'

interface CreateProjectWizardProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: (project: any) => void
  workspaceId?: string
}

const COMPANY_SIZES = [
  { value: 'startup', label: 'Startup (1-10 employees)' },
  { value: 'small', label: 'Small (11-50 employees)' },
  { value: 'medium', label: 'Medium (51-200 employees)' },
  { value: 'large', label: 'Large (201-1000 employees)' },
  { value: 'enterprise', label: 'Enterprise (1000+ employees)' },
]

export function CreateProjectWizard({ isOpen, onClose, onSuccess, workspaceId }: CreateProjectWizardProps) {
  const [isCreating, setIsCreating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Basic project info
  const [basicInfo, setBasicInfo] = useState({
    companyName: '',
    name: '',
    companySize: '',
    industry: '',
  })

  // Auto-suggest project name when company name changes
  const suggestProjectName = (companyName: string) => {
    if (companyName.trim()) {
      const year = new Date().getFullYear()
      return `${companyName.trim()} Strategy ${year}`
    }
    return ''
  }

  const resetForm = () => {
    setBasicInfo({ companyName: '', name: '', companySize: '', industry: '' })
    setError(null)
  }

  const handleClose = () => {
    resetForm()
    onClose()
  }

  // Check if form is valid for submission
  const isFormValid = basicInfo.name.trim() && basicInfo.companySize && basicInfo.industry

  // Keep a ref to the createProject function to avoid stale closures
  const createProjectRef = useRef<(() => Promise<void>) | null>(null)

  // Handle keyboard shortcut (Cmd+Enter on Mac, Ctrl+Enter on Windows)
  useEffect(() => {
    if (!isOpen) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && isFormValid && !isCreating) {
        e.preventDefault()
        createProjectRef.current?.()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, isFormValid, isCreating])

  const createProject = async () => {
    if (!isFormValid) return

    try {
      setIsCreating(true)
      setError(null)

      const payload = {
        name: basicInfo.name,
        companyName: basicInfo.companyName || undefined,
        companySize: basicInfo.companySize || undefined,
        industry: basicInfo.industry || undefined,
        workspaceId: workspaceId || undefined,
      }

      const response = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      const data = await response.json()

      if (data.success) {
        const newProjectWithProgress = {
          ...data.data,
          progress: {
            overall: 0,
            phases: {
              foundation: { complete: 0, total: 5 },
              analysis: { complete: 0, total: 1 },
              strategy: { complete: 0, total: 4 },
              plans: { complete: 0, total: 2 },
            },
          },
        }
        onSuccess(newProjectWithProgress)
        handleClose()
      } else {
        setError(data.error || 'Failed to create project')
      }
    } catch (err) {
      setError('Failed to create project')
    } finally {
      setIsCreating(false)
    }
  }

  // Keep ref updated to avoid stale closure in keyboard handler
  createProjectRef.current = createProject

  const renderForm = () => (
    <div className="space-y-4">
      <div className="text-center mb-4">
        <h3 className="text-lg font-semibold text-gray-900">Project Details</h3>
        <p className="text-sm text-gray-600">Start by naming your strategic planning project</p>
      </div>

      <Input
        label="Company Name (optional)"
        placeholder="e.g., Acme Corporation"
        autoFocus
        value={basicInfo.companyName}
        onChange={(e) => {
          const newCompanyName = e.target.value
          const suggestedName = suggestProjectName(newCompanyName)
          setBasicInfo({
            ...basicInfo,
            companyName: newCompanyName,
            name: basicInfo.name === suggestProjectName(basicInfo.companyName) ? suggestedName : basicInfo.name
          })
        }}
      />

      <Input
        label="Project Name *"
        placeholder="e.g., Acme Corporation Strategy 2026"
        value={basicInfo.name}
        onChange={(e) => setBasicInfo({ ...basicInfo, name: e.target.value })}
        required
      />

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Company Size *
        </label>
        <select
          value={basicInfo.companySize}
          onChange={(e) => setBasicInfo({ ...basicInfo, companySize: e.target.value })}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          <option value="">Select company size...</option>
          {COMPANY_SIZES.map(size => (
            <option key={size.value} value={size.value}>{size.label}</option>
          ))}
        </select>
      </div>

      <SearchableSelect
        label="Industry"
        required
        options={INDUSTRIES}
        value={basicInfo.industry}
        onChange={(value) => setBasicInfo({ ...basicInfo, industry: value })}
        placeholder="Search or select industry..."
      />
    </div>
  )

  // Detect if user is on Mac for keyboard shortcut hint
  const isMac = typeof window !== 'undefined' && navigator.platform.toUpperCase().indexOf('MAC') >= 0

  const renderFooter = () => (
    <>
      <Button variant="outline" onClick={handleClose} disabled={isCreating}>
        Cancel
      </Button>
      <Button
        onClick={createProject}
        disabled={!isFormValid}
        isLoading={isCreating}
        title={`Create Project (${isMac ? '⌘' : 'Ctrl'}+Enter)`}
      >
        Create Project
        <span className="ml-2 text-xs opacity-70">
          {isMac ? '⌘' : 'Ctrl'}+↵
        </span>
      </Button>
    </>
  )

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Create New Project"
      size="lg"
      footer={renderFooter()}
    >
      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      {renderForm()}
    </Modal>
  )
}
