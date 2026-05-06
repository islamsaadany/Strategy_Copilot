'use client'

import Link from 'next/link'

interface StickyLogoProps {
  position?: 'fixed' | 'absolute'
}

/**
 * StickyLogo - Consistent F logo that appears on standalone pages
 *
 * Used on pages that don't have the ProjectLayout sidebar:
 * - Knowledge Hub pages
 * - AI Instructions page
 * - Features Log page
 *
 * Position is fixed at top-left corner to match the ProjectLayout sidebar logo position
 */
export function StickyLogo({ position = 'fixed' }: StickyLogoProps) {
  return (
    <Link
      href="/"
      className={`${position} top-4 left-4 z-50 group`}
      title="Back to Home"
    >
      <div className="w-10 h-10 bg-[#0F2C69] rounded-xl flex items-center justify-center shadow-lg hover:shadow-xl transition-all group-hover:scale-105">
        <svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="currentColor">
          <path d="M6 4h12v3.5H10v3h6v3.5h-6v6H6V4z"/>
        </svg>
      </div>
    </Link>
  )
}
