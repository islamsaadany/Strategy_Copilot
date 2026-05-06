import type { PhaseChatConfig } from './types'

/**
 * Foundation phase chat configuration.
 *
 * Tier gating (per locked alignment):
 * - SELF_SERVE: only "Answer questions". No road picker shown.
 * - INTERNAL_CONSULTANT: all four roads — answer questions, upload raw,
 *   template, import finished.
 *
 * Coherence Review is rendered separately by FoundationPage and is
 * available to both tiers.
 */
export const foundationChatConfig: PhaseChatConfig = {
  phase: 'FOUNDATION',
  roadsByTier: {
    SELF_SERVE: ['answer_questions'],
    INTERNAL_CONSULTANT: ['answer_questions', 'upload_raw', 'template', 'import_finished'],
  },
  greeting: (tier) =>
    tier === 'INTERNAL_CONSULTANT'
      ? "Welcome to Foundation. We'll define five elements together: Who We Are, Purpose, Winning Aspiration, North Star, and Core Values. Pick how you'd like to start."
      : "Welcome to Foundation. We'll work through five elements together — Who We Are, Purpose, Winning Aspiration, North Star, and Core Values — one question at a time.",
}
