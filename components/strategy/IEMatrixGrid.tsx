'use client'

import React from 'react'

interface IEMatrixGridProps {
  ifeScore?: number | null
  efeScore?: number | null
  selectedZone?: string | null
  selectedVariation?: string | null
  showLabels?: boolean
  size?: 'xs' | 'sm' | 'md' | 'lg'
}

// Matrix cell definitions matching the config
const matrixCells = [
  // Row 1 (Strong Internal - top row)
  { row: 0, col: 0, zone: 'hold_maintain', label: '1', variation: 'Hold or Defend' },
  { row: 0, col: 1, zone: 'grow_build', label: '2', variation: 'Grow Selectively' },
  { row: 0, col: 2, zone: 'grow_build', label: '3', variation: 'Invest, Scale, Innovate' },
  // Row 2 (Average Internal - middle row)
  { row: 1, col: 0, zone: 'harvest_divest', label: '4', variation: 'Harvest' },
  { row: 1, col: 1, zone: 'hold_maintain', label: '5', variation: 'Hold & Maintain' },
  { row: 1, col: 2, zone: 'grow_build', label: '6', variation: 'Grow with Caution' },
  // Row 3 (Weak Internal - bottom row)
  { row: 2, col: 0, zone: 'harvest_divest', label: '7', variation: 'Divest or Exit' },
  { row: 2, col: 1, zone: 'harvest_divest', label: '8', variation: 'Fix or Exit' },
  { row: 2, col: 2, zone: 'hold_maintain', label: '9', variation: 'Fix Before Growth' },
]

function getZoneColors(zone: string) {
  switch (zone) {
    case 'grow_build':
      return {
        bg: 'bg-green-100',
        bgSelected: 'bg-green-300',
        border: 'border-green-500',
        text: 'text-green-800',
      }
    case 'hold_maintain':
      return {
        bg: 'bg-yellow-100',
        bgSelected: 'bg-yellow-300',
        border: 'border-yellow-500',
        text: 'text-yellow-800',
      }
    case 'harvest_divest':
      return {
        bg: 'bg-red-100',
        bgSelected: 'bg-red-300',
        border: 'border-red-500',
        text: 'text-red-800',
      }
    default:
      return {
        bg: 'bg-gray-100',
        bgSelected: 'bg-gray-300',
        border: 'border-gray-500',
        text: 'text-gray-800',
      }
  }
}

function getCellFromScores(ife: number, efe: number): { row: number; col: number } | null {
  // Determine row based on IFE (internal)
  let row: number
  if (ife >= 3.0) row = 0 // Strong
  else if (ife >= 2.0) row = 1 // Average
  else row = 2 // Weak

  // Determine col based on EFE (external)
  let col: number
  if (efe >= 3.0) col = 2 // Favorable
  else if (efe >= 2.0) col = 1 // Neutral
  else col = 0 // Hostile

  return { row, col }
}

export function IEMatrixGrid({
  ifeScore,
  efeScore,
  selectedZone,
  selectedVariation,
  showLabels = true,
  size = 'md',
}: IEMatrixGridProps) {
  // Calculate which cell should be selected based on scores
  const selectedCell =
    ifeScore != null && efeScore != null ? getCellFromScores(ifeScore, efeScore) : null

  const sizeClasses = {
    xs: { cell: 'w-10 h-10', text: 'text-[10px]', label: 'text-sm' },
    sm: { cell: 'w-16 h-16', text: 'text-xs', label: 'text-lg' },
    md: { cell: 'w-20 h-20', text: 'text-sm', label: 'text-xl' },
    lg: { cell: 'w-24 h-24', text: 'text-sm', label: 'text-2xl' },
  }

  const sizes = sizeClasses[size]

  return (
    <div className="inline-block">
      {/* Y-axis label */}
      {showLabels && (
        <div className="flex items-center mb-2">
          <div className="w-8" />
          <div className="flex-1 text-center text-xs text-gray-500 font-medium uppercase tracking-wide">
            External Position (EFE)
          </div>
        </div>
      )}

      <div className="flex">
        {/* Y-axis */}
        {showLabels && (
          <div className="flex flex-col justify-around pr-2 w-8">
            <span className="text-xs text-gray-500 -rotate-90 origin-center whitespace-nowrap">
              Strong
            </span>
            <span className="text-xs text-gray-500 -rotate-90 origin-center whitespace-nowrap">
              Average
            </span>
            <span className="text-xs text-gray-500 -rotate-90 origin-center whitespace-nowrap">
              Weak
            </span>
          </div>
        )}

        {/* Grid */}
        <div className="grid grid-cols-3 gap-1">
          {matrixCells.map((cell) => {
            const colors = getZoneColors(cell.zone)
            const isSelected = selectedCell?.row === cell.row && selectedCell?.col === cell.col

            return (
              <div
                key={`${cell.row}-${cell.col}`}
                className={`
                  ${sizes.cell}
                  ${isSelected ? colors.bgSelected : colors.bg}
                  ${isSelected ? `ring-4 ${colors.border} ring-offset-2 shadow-lg` : 'border border-gray-200'}
                  rounded-lg flex flex-col items-center justify-center
                  transition-all duration-300
                  ${isSelected ? 'scale-105 z-10' : ''}
                `}
              >
                <span className={`${sizes.label} font-bold ${colors.text}`}>{cell.label}</span>
                {isSelected && size !== 'xs' && (
                  <svg
                    className={`w-4 h-4 ${colors.text} mt-1`}
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                      clipRule="evenodd"
                    />
                  </svg>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* X-axis labels */}
      {showLabels && (
        <div className="flex mt-2">
          <div className="w-8" />
          <div className="flex-1 grid grid-cols-3 gap-1">
            <div className="text-center text-xs text-gray-500">Hostile</div>
            <div className="text-center text-xs text-gray-500">Neutral</div>
            <div className="text-center text-xs text-gray-500">Favorable</div>
          </div>
        </div>
      )}

      {/* Internal Factors label */}
      {showLabels && (
        <div className="flex items-center mt-1">
          <div className="w-8" />
          <div className="flex-1 text-center text-xs text-gray-500 font-medium uppercase tracking-wide">
            Internal Position (IFE)
          </div>
        </div>
      )}
    </div>
  )
}

// Also export a legend component
export function IEMatrixLegend() {
  return (
    <div className="flex flex-wrap gap-4 text-sm">
      <div className="flex items-center gap-2">
        <div className="w-4 h-4 rounded bg-green-200 border border-green-400" />
        <span className="text-gray-600">Grow & Build</span>
      </div>
      <div className="flex items-center gap-2">
        <div className="w-4 h-4 rounded bg-yellow-200 border border-yellow-400" />
        <span className="text-gray-600">Hold & Maintain</span>
      </div>
      <div className="flex items-center gap-2">
        <div className="w-4 h-4 rounded bg-red-200 border border-red-400" />
        <span className="text-gray-600">Harvest or Divest</span>
      </div>
    </div>
  )
}
