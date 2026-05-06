'use client'

import { useSession } from 'next-auth/react'
import type { PlanTier } from '@/lib/auth/auth'

/**
 * Plan-tier hook for client components.
 *
 * Returns the user's plan tier (SELF_SERVE | INTERNAL_CONSULTANT) plus
 * helpers for the unified chat shell to ask "is this user allowed to see
 * road X / feature Y in phase Z?".
 *
 * Plan tier is orthogonal to platformRole/projectRole — those control
 * access to the platform/projects; planTier controls which features
 * are visible inside a phase.
 *
 * Defaults to SELF_SERVE while loading or for unauthenticated users
 * (fail-closed for feature gating).
 */
export function usePlanTier() {
  const { data: session, status } = useSession()
  const tier: PlanTier = (session?.user?.planTier as PlanTier) || 'SELF_SERVE'
  const isConsultant = tier === 'INTERNAL_CONSULTANT'
  const isSelfServe = tier === 'SELF_SERVE'

  return {
    tier,
    isConsultant,
    isSelfServe,
    isLoading: status === 'loading',
  }
}
