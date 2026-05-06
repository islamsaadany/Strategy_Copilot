'use client'

import { MessageCircle, Upload, FileDown, FileCheck } from 'lucide-react'
import type { RoadId } from '@/lib/chat/types'
import { ROAD_CATALOG } from '@/lib/chat/types'

const ICON_MAP = {
  MessageCircle,
  Upload,
  FileDown,
  FileCheck,
} as const

interface RoadPickerProps {
  /** Roads to show, in display order. First is treated as recommended. */
  roads: RoadId[]
  onPick: (road: RoadId) => void
  /** Disable buttons (e.g., while a pick is being persisted). */
  disabled?: boolean
}

/**
 * Renders the chip-style road picker shown inside an assistant message bubble.
 *
 * Per the locked alignment, this only renders when there are 2+ roads.
 * Self-serve users with a single road never see this — the chat shell
 * skips the picker and goes straight into the only road available.
 */
export function RoadPicker({ roads, onPick, disabled = false }: RoadPickerProps) {
  if (roads.length < 2) return null

  return (
    <div className="mt-3 grid gap-2 sm:grid-cols-2">
      {roads.map((roadId, index) => {
        const def = ROAD_CATALOG[roadId]
        const Icon = ICON_MAP[def.icon]
        const isRecommended = index === 0

        return (
          <button
            key={roadId}
            type="button"
            onClick={() => onPick(roadId)}
            disabled={disabled}
            className={`group flex items-start gap-3 rounded-lg border p-3 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
              isRecommended
                ? 'border-blue-300 bg-blue-50 hover:border-blue-400 hover:bg-blue-100'
                : 'border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50'
            }`}
          >
            <Icon
              className={`mt-0.5 h-5 w-5 flex-shrink-0 ${
                isRecommended ? 'text-blue-600' : 'text-gray-500'
              }`}
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-gray-900">{def.label}</span>
                {isRecommended && (
                  <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-blue-700">
                    Recommended
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-gray-600">{def.description}</p>
            </div>
          </button>
        )
      })}
    </div>
  )
}
