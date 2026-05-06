'use client'

import { useState, useRef, useCallback } from 'react'

interface InterviewAnswer {
  interviewTitle: string
  answer: string
}

interface ComponentDataItem {
  component: string
  answers: InterviewAnswer[]
  answeredCount: number
  totalInterviewees: number
}

interface ComponentSummary {
  component: string
  answeredCount: number
  totalInterviewees: number
  fillRate: number
}

export interface ParsedExpertData {
  componentData: ComponentDataItem[]
  groupedAnswers: Record<string, InterviewAnswer[]>
  interviewTitles: string[]
  componentSummary: ComponentSummary[]
  stats: {
    totalComponents: number
    totalInterviewees: number
    totalAnswers: number
    fillRate: number
  }
}

interface ExpertModeUploadProps {
  onUploadComplete: (data: ParsedExpertData) => void
  onBack: () => void
  onSwitchToCopilot: () => void
}

export function ExpertModeUpload({
  onUploadComplete,
  onBack,
  onSwitchToCopilot,
}: ExpertModeUploadProps) {
  const [isDragging, setIsDragging] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [parsedData, setParsedData] = useState<ParsedExpertData | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)

    const files = e.dataTransfer.files
    if (files.length > 0) {
      handleFile(files[0])
    }
  }, [])

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files && files.length > 0) {
      handleFile(files[0])
    }
  }, [])

  const handleFile = async (file: File) => {
    // Validate file type
    if (!file.name.endsWith('.xlsx') && !file.name.endsWith('.xls')) {
      setUploadError('Please upload an Excel file (.xlsx or .xls)')
      return
    }

    setIsUploading(true)
    setUploadError(null)
    setParsedData(null)

    try {
      const formData = new FormData()
      formData.append('file', file)

      const response = await fetch('/api/foundation/template/parse', {
        method: 'POST',
        body: formData,
      })

      const data = await response.json()

      if (!data.success) {
        setUploadError(data.error || 'Failed to parse the file')
        return
      }

      setParsedData(data.data)
    } catch (error) {
      console.error('Upload error:', error)
      setUploadError('Failed to upload and parse the file. Please try again.')
    } finally {
      setIsUploading(false)
    }
  }

  const handleContinue = () => {
    if (parsedData) {
      onUploadComplete(parsedData)
    }
  }

  const handleReset = () => {
    setParsedData(null)
    setUploadError(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleDownloadTemplate = () => {
    window.location.href = '/api/foundation/template'
  }

  return (
    <>
      {/* Step 1: Download Template */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 mb-6">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-xl bg-indigo-100 flex items-center justify-center flex-shrink-0">
            <span className="text-xl font-bold text-indigo-600">1</span>
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-bold text-slate-800 mb-2">Download & Fill Template</h3>
            <p className="text-slate-500 text-sm mb-4">
              Download our Excel template, paste your client interview answers,
              and upload it back for AI synthesis.
            </p>

            <div className="bg-slate-50 rounded-xl p-4 mb-4">
              <p className="text-sm text-slate-600 mb-3">Template includes:</p>
              <ul className="text-sm text-slate-500 space-y-1 ml-4 list-disc">
                <li>5 components (Who We Are, Purpose, Winning Aspiration, North Star, Core Values)</li>
                <li>20 answer columns per component</li>
                <li>Role-based headers (CEO, CFO, COO, etc.)</li>
                <li>Instructions sheet</li>
              </ul>
            </div>

            <button
              onClick={handleDownloadTemplate}
              className="px-5 py-2.5 bg-indigo-600 text-white font-medium rounded-xl hover:bg-indigo-700 transition-colors flex items-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              Download Template
            </button>
          </div>
        </div>
      </div>

      {/* Step 2: Upload Completed Template */}
      <div className={`bg-white rounded-2xl border p-6 mb-6 transition-all ${
        parsedData ? 'border-emerald-200 bg-emerald-50/30' : 'border-slate-200'
      }`}>
        <div className="flex items-start gap-4">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
            parsedData ? 'bg-emerald-100' : 'bg-blue-100'
          }`}>
            <span className={`text-xl font-bold ${parsedData ? 'text-emerald-600' : 'text-blue-600'}`}>
              {parsedData ? '✓' : '2'}
            </span>
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-bold text-slate-800 mb-2">Upload Completed Template</h3>
            <p className="text-slate-500 text-sm mb-4">
              Once you've filled in your interview answers, upload the completed Excel file here.
              The AI will synthesize all perspectives into cohesive Foundation content.
            </p>

            {!parsedData ? (
              <>
                {/* Upload Zone */}
                <div
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${
                    isDragging
                      ? 'border-blue-400 bg-blue-50'
                      : isUploading
                      ? 'border-slate-200 bg-slate-50'
                      : 'border-slate-200 hover:border-blue-300 hover:bg-blue-50/50'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".xlsx,.xls"
                    onChange={handleFileSelect}
                    className="hidden"
                  />

                  {isUploading ? (
                    <div className="py-4">
                      <svg className="w-10 h-10 text-blue-500 mx-auto mb-3 animate-spin" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      <p className="text-slate-600 font-medium">Parsing your file...</p>
                    </div>
                  ) : (
                    <>
                      <svg className="w-10 h-10 text-slate-300 mx-auto mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                      </svg>
                      <p className="text-slate-600 font-medium mb-1">Drop your Excel file here</p>
                      <p className="text-slate-400 text-sm">or click to browse</p>
                    </>
                  )}
                </div>

                {/* Error Message */}
                {uploadError && (
                  <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2">
                    <svg className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <p className="text-red-600 text-sm">{uploadError}</p>
                  </div>
                )}
              </>
            ) : (
              <>
                {/* Parsed Results Summary */}
                <div className="bg-white rounded-xl border border-emerald-200 p-4 mb-4">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <svg className="w-6 h-6 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <span className="font-bold text-slate-800">File parsed successfully!</span>
                    </div>
                    <button
                      onClick={handleReset}
                      className="text-sm text-slate-500 hover:text-slate-700 underline"
                    >
                      Upload different file
                    </button>
                  </div>

                  {/* Overall Stats */}
                  <div className="grid grid-cols-4 gap-3 mb-4">
                    <div className="text-center p-3 bg-slate-50 rounded-lg">
                      <p className="text-2xl font-bold text-slate-800">{parsedData.stats.totalComponents}</p>
                      <p className="text-xs text-slate-500">Components</p>
                    </div>
                    <div className="text-center p-3 bg-slate-50 rounded-lg">
                      <p className="text-2xl font-bold text-slate-800">{parsedData.stats.totalInterviewees}</p>
                      <p className="text-xs text-slate-500">Interviewees</p>
                    </div>
                    <div className="text-center p-3 bg-emerald-50 rounded-lg">
                      <p className="text-2xl font-bold text-emerald-600">{parsedData.stats.totalAnswers}</p>
                      <p className="text-xs text-slate-500">Answers</p>
                    </div>
                    <div className="text-center p-3 bg-blue-50 rounded-lg">
                      <p className="text-2xl font-bold text-blue-600">{parsedData.stats.fillRate}%</p>
                      <p className="text-xs text-slate-500">Fill Rate</p>
                    </div>
                  </div>

                  {/* Component Breakdown */}
                  <div className="space-y-2">
                    <p className="text-sm font-medium text-slate-700 mb-2">Answers by Component:</p>
                    {parsedData.componentSummary.map((item) => (
                      <div key={item.component} className="flex items-center gap-3">
                        <span className="text-sm text-slate-600 w-36 flex-shrink-0">{item.component}</span>
                        <div className="flex-1 bg-slate-100 rounded-full h-2 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${
                              item.fillRate === 100
                                ? 'bg-emerald-500'
                                : item.fillRate > 50
                                ? 'bg-blue-500'
                                : item.fillRate > 0
                                ? 'bg-amber-500'
                                : 'bg-slate-300'
                            }`}
                            style={{ width: `${item.fillRate}%` }}
                          />
                        </div>
                        <span className="text-xs text-slate-500 w-20 text-right">
                          {item.answeredCount} answers
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Interview Titles Used */}
                  {parsedData.interviewTitles.length > 0 && (
                    <div className="mt-4 pt-4 border-t border-slate-100">
                      <p className="text-sm font-medium text-slate-700 mb-2">Interviewees detected:</p>
                      <div className="flex flex-wrap gap-2">
                        {parsedData.interviewTitles.slice(0, 10).map((title, index) => {
                          // Check if this interviewee has any answers
                          const hasAnswers = parsedData.componentData.some(
                            cd => cd.answers[index]?.answer?.trim()
                          )
                          return (
                            <span
                              key={title}
                              className={`text-xs px-2 py-1 rounded-full ${
                                hasAnswers
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : 'bg-slate-100 text-slate-400'
                              }`}
                            >
                              {title}
                            </span>
                          )
                        })}
                        {parsedData.interviewTitles.length > 10 && (
                          <span className="text-xs text-slate-400">
                            +{parsedData.interviewTitles.length - 10} more
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Warning if low fill rate */}
                {parsedData.stats.fillRate < 20 && (
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-2 mb-4">
                    <svg className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                    <p className="text-amber-700 text-sm">
                      The template has very few answers filled in. For better AI-generated content,
                      consider adding more interview data before continuing.
                    </p>
                  </div>
                )}

                {/* Continue Button */}
                <button
                  onClick={handleContinue}
                  className="w-full px-6 py-3.5 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 transition-colors flex items-center justify-center gap-2 shadow-lg shadow-indigo-200/50"
                >
                  Continue to Generate
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Step 3: Review & Generate (shown as preview) */}
      <div className={`bg-white rounded-2xl border border-slate-200 p-6 ${!parsedData ? 'opacity-40' : ''}`}>
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center flex-shrink-0">
            <span className="text-xl font-bold text-slate-400">3</span>
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-bold text-slate-800 mb-2">Review & Generate</h3>
            <p className="text-slate-500 text-sm">
              AI will synthesize all interview answers into cohesive Foundation content.
              You can review and refine each component using the chat panel.
            </p>
          </div>
        </div>
      </div>

      {/* Alternative Option */}
      <div className="mt-8 text-center">
        <p className="text-slate-400 text-sm mb-3">Prefer guided questions instead?</p>
        <button
          onClick={onSwitchToCopilot}
          className="text-indigo-600 font-medium hover:text-indigo-700 hover:underline"
        >
          Switch to Copilot Mode
        </button>
      </div>
    </>
  )
}

export default ExpertModeUpload
