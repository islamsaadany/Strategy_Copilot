/**
 * Shared types for the unified chat shell.
 *
 * The chat shell is phase-agnostic — Foundation, Analysis, Strategy, and
 * Plans all use the same primitives. Phase-specific behavior is injected
 * via configs and message renderers.
 */

import type { PlanTier } from '@/lib/auth/auth'

export type PhaseKey = 'FOUNDATION' | 'ANALYSIS' | 'STRATEGY' | 'PLANS'

/**
 * The four input roads a user can take inside a phase chat.
 *
 * Not every road is available in every phase or to every tier — see
 * `roadConfig` per phase. Self-serve users typically see only
 * `answer_questions`.
 */
export type RoadId =
  | 'answer_questions' // turn-by-turn guided dialogue
  | 'upload_raw' // drop interviews/decks/sheets — AI extracts → v1
  | 'template' // download Excel template, fill offline, upload back
  | 'import_finished' // upload an already-finalized phase artifact → ratify as v1

export interface RoadDefinition {
  id: RoadId
  label: string
  description: string
  /** Lucide icon name (resolved by the picker) */
  icon: 'MessageCircle' | 'Upload' | 'FileDown' | 'FileCheck'
}

export const ROAD_CATALOG: Record<RoadId, RoadDefinition> = {
  answer_questions: {
    id: 'answer_questions',
    label: 'Answer questions',
    description: 'Walk through guided questions one by one with AI.',
    icon: 'MessageCircle',
  },
  upload_raw: {
    id: 'upload_raw',
    label: 'Upload my data',
    description: 'Drop interviews, decks, or strategy docs — AI extracts the foundation.',
    icon: 'Upload',
  },
  template: {
    id: 'template',
    label: 'Download template',
    description: 'Download an Excel template, fill it offline, then upload it back.',
    icon: 'FileDown',
  },
  import_finished: {
    id: 'import_finished',
    label: 'Import finished work',
    description: 'Already have a finalized version? Upload it and approve as v1.',
    icon: 'FileCheck',
  },
}

/**
 * Message persisted in PhaseChatMessage table.
 *
 * `kind` discriminates how `content` should be rendered and what (if any)
 * action triggered the message.
 */
export type ChatMessageKind =
  | 'text' // plain text from user or assistant
  | 'road_pick' // user selected a road
  | 'proposal' // assistant proposed content (transient until approved)
  | 'approval' // user approved a proposal — triggered commit-version
  | 'version_apply' // user applied an existing version
  | 'system' // system info (welcome, existing-iteration notice, etc.)

export interface ChatMessage {
  id: string
  projectId: string
  phase: PhaseKey
  role: 'user' | 'assistant' | 'system'
  kind: ChatMessageKind
  content: ChatMessageContent
  versionRef: number | null
  createdAt: string
}

/**
 * Discriminated content payload for each `kind`. Stored as JSON in DB;
 * the chat shell reads `kind` to choose the right renderer.
 */
export type ChatMessageContent =
  | { kind: 'text'; text: string }
  | { kind: 'road_pick'; road: RoadId }
  | {
      kind: 'proposal'
      // Phase-shaped proposal payload; Foundation uses 5 elements,
      // Analysis uses SWOT structure, etc. Renderer is phase-specific.
      payload: Record<string, unknown>
      proposalId: string
      // True if this proposal is the "single-package" approval mode
      // (upload_raw / template / import_finished); false for per-element
      // (answer_questions, where each element is approved individually).
      singlePackage: boolean
    }
  | { kind: 'approval'; proposalId: string; appliedVersion: number }
  | { kind: 'version_apply'; appliedVersion: number }
  | { kind: 'system'; text: string; tone?: 'info' | 'success' | 'warning' }

/**
 * What the chat shell renders. Phase configs specify which roads are
 * visible to each tier and any tier-specific copy adjustments.
 */
export interface PhaseChatConfig {
  phase: PhaseKey
  /** Roads visible per tier — order matters; first is the recommended/default. */
  roadsByTier: Record<PlanTier, RoadId[]>
  /** Greeting bubble used when chat history is empty. */
  greeting: (tier: PlanTier) => string
}
