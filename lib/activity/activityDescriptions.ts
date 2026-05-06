/**
 * Get activity description for display
 *
 * Separated from logActivity.ts to avoid pulling Prisma into client bundles.
 * This module is safe to import from 'use client' components.
 */
export function getActivityDescription(
  action: string,
  targetType: string,
  targetName?: string | null
): string {
  const actionVerbs: Record<string, string> = {
    created: 'created',
    updated: 'updated',
    deleted: 'deleted',
    generated: 'generated',
    confirmed: 'confirmed',
    uploaded: 'uploaded',
  }

  const targetLabels: Record<string, string> = {
    foundation: 'foundation',
    swot: 'SWOT analysis',
    strategy: 'strategy',
    file: 'file',
    comment: 'comment',
    project: 'project',
    objective: 'objective',
    plan: 'plan',
    settings: 'project settings',
    capabilities: 'capabilities',
    analysis: 'analysis',
  }

  const verb = actionVerbs[action] || action
  const target = targetLabels[targetType] || targetType
  const name = targetName ? ` "${targetName}"` : ''

  return `${verb} ${target}${name}`
}
