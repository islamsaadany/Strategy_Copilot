'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'

/**
 * Hook to check if the current user can access a specific phase in a project.
 * Redirects to the phase-locked page if the phase is not allowed.
 */
export function usePhaseAccess(projectId: string, phaseKey: string) {
  const router = useRouter()
  const [checked, setChecked] = useState(false)

  useEffect(() => {
    const checkAccess = async () => {
      try {
        const res = await fetch(`/api/projects/${projectId}`)
        if (res.ok) {
          const data = await res.json()
          const workspace = data.data?.workspace || data.workspace
          const allowedPhases: string[] = workspace?.allowedPhases || ['foundation', 'analysis', 'strategy', 'plans']

          if (!allowedPhases.includes(phaseKey)) {
            router.replace(`/projects/${projectId}/phase-locked?phase=${phaseKey}`)
            return
          }
        }
      } catch {
        // On error, allow access (fail open for better UX)
      }
      setChecked(true)
    }

    checkAccess()
  }, [projectId, phaseKey, router])

  return { checked }
}
