/**
 * API Response Types
 */

export interface ApiSuccessResponse<T> {
  success: true
  data: T
}

export interface ApiErrorResponse {
  success: false
  error: string
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse

/**
 * Project Types
 */

export interface Project {
  id: string
  name: string
  description: string | null
  status: 'active' | 'archived' | 'completed'
  createdAt: Date
  updatedAt: Date
}

export interface ProjectWithCounts extends Project {
  _count: {
    foundationIterations: number
    uploadedFiles: number
    swotIterations: number
    corporateStrategyIterations: number
    competitiveStrategyIterations: number
    directionalStrategyIterations: number
    coreCapabilitiesIterations: number
  }
}

/**
 * Foundation Types
 */

export interface FoundationIteration {
  id: string
  projectId: string
  version: number
  whoWeAre: string | null
  vision: string | null
  mission: string | null
  values: string | null
  strategicPriorities: string | null
  createdAt: Date
}

export interface FoundationActive {
  id: string
  projectId: string
  whoWeAreVersion: number
  visionVersion: number
  missionVersion: number
  valuesVersion: number
  prioritiesVersion: number
}

export interface FoundationCurrentContent {
  whoWeAre: string
  vision: string
  mission: string
  values: string
  strategicPriorities: string
}

export interface FoundationData {
  iterations: FoundationIteration[]
  active: FoundationActive
  currentContent: FoundationCurrentContent
}

/**
 * Settings Types
 */

export interface PhaseSettings {
  foundation?: {
    phase?: string
    whoWeAre?: string
    vision?: string
    mission?: string
    values?: string
    strategicPriorities?: string
  }
  situational_analysis?: {
    phase?: string
  }
  strategy_selection?: {
    phase?: string
    corporate?: string
    competitive?: string
    directional?: string
    capabilities?: string
  }
  objectives_plans?: {
    phase?: string
  }
}

export interface Settings {
  id: string
  projectId: string
  generalInstructions: string | null
  phaseSettings: PhaseSettings | null
  createdAt: Date
  updatedAt: Date
}

/**
 * SWOT Types
 */

export interface SwotItem {
  title: string
  description: string
  evidence?: string
}

export interface SwotIteration {
  id: string
  projectId: string
  version: number
  strengths: SwotItem[]
  weaknesses: SwotItem[]
  opportunities: SwotItem[]
  threats: SwotItem[]
  createdAt: Date
}

/**
 * File Upload Types
 */

export interface UploadedFile {
  id: string
  projectId: string
  fileName: string
  fileType: string | null
  fileSize: bigint | null
  blobUrl: string
  extractedText: string | null
  uploadDate: Date
}
