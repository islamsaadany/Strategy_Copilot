'use client'

import React, { useEffect, useCallback } from 'react'
import { Modal } from './Modal'
import { Button } from './Button'

interface DeleteConfirmationModalProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: () => void
  title?: string
  itemName: string
  itemType?: string
  isDeleting?: boolean
  actionLabel?: string
  description?: string
}

export function DeleteConfirmationModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  itemName,
  itemType = 'item',
  isDeleting = false,
  actionLabel = 'Delete',
  description,
}: DeleteConfirmationModalProps) {
  const isArchive = actionLabel === 'Archive'
  const iconBgColor = isArchive ? 'bg-amber-100' : 'bg-red-100'
  const iconColor = isArchive ? 'text-amber-600' : 'text-red-600'

  // Handle Enter key press to confirm action
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.key === 'Enter' && !isDeleting) {
      e.preventDefault()
      onConfirm()
    }
  }, [isDeleting, onConfirm])

  useEffect(() => {
    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown)
    }
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen, handleKeyDown])

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title || `${actionLabel} ${itemType}`}
      size="sm"
      footer={
        <div className="flex flex-col items-end gap-2">
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={onClose}
              disabled={isDeleting}
            >
              Cancel
            </Button>
            <Button
              variant={isArchive ? 'primary' : 'danger'}
              onClick={onConfirm}
              isLoading={isDeleting}
            >
              {actionLabel}
            </Button>
          </div>
          <span className="text-xs text-gray-400 flex items-center gap-1">
            Press <kbd className="px-1.5 py-0.5 bg-gray-100 border border-gray-200 rounded text-[10px] font-medium">Enter</kbd> to {actionLabel.toLowerCase()}
          </span>
        </div>
      }
    >
      <div className="flex flex-col items-center text-center py-2">
        {/* Warning Icon */}
        <div className={`w-12 h-12 rounded-full ${iconBgColor} flex items-center justify-center mb-4`}>
          {isArchive ? (
            <svg
              className={`w-6 h-6 ${iconColor}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4"
              />
            </svg>
          ) : (
            <svg
              className={`w-6 h-6 ${iconColor}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
          )}
        </div>

        {/* Message */}
        <p className="text-gray-900 font-medium mb-2">
          {actionLabel} "{itemName}"?
        </p>
        <p className="text-sm text-gray-500">
          {description || (isArchive
            ? `This ${itemType} will be archived and can be restored later.`
            : `This action cannot be undone. All data associated with this ${itemType} will be permanently deleted.`
          )}
        </p>
      </div>
    </Modal>
  )
}
