'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { createPortal } from 'react-dom'

interface SearchableSelectProps {
  options: readonly string[] | string[]
  value: string
  onChange: (value: string) => void
  placeholder?: string
  label?: string
  required?: boolean
  className?: string
}

interface DropdownPosition {
  top: number | 'auto'
  bottom: number | 'auto'
  left: number
  width: number
  openUpward: boolean
  maxHeight: number
}

export function SearchableSelect({
  options,
  value,
  onChange,
  placeholder = 'Select an option...',
  label,
  required = false,
  className = '',
}: SearchableSelectProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [highlightedIndex, setHighlightedIndex] = useState(0)
  const [dropdownPosition, setDropdownPosition] = useState<DropdownPosition | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const optionsRef = useRef<HTMLDivElement>(null)

  // Filter options based on search term
  const filteredOptions = options.filter((option) =>
    option.toLowerCase().includes(searchTerm.toLowerCase())
  )

  // Calculate dropdown position based on trigger button location and available space
  const calculatePosition = useCallback((): DropdownPosition | null => {
    if (!triggerRef.current) return null

    const triggerRect = triggerRef.current.getBoundingClientRect()
    const viewportHeight = window.innerHeight
    const dropdownMaxHeight = 240 // Max height for options list + search
    const spaceBelow = viewportHeight - triggerRect.bottom - 8 // 8px margin from viewport edge
    const spaceAbove = triggerRect.top - 8
    const openUpward = spaceBelow < dropdownMaxHeight && spaceAbove > spaceBelow

    return {
      // For downward: position top edge just below trigger
      // For upward: position bottom edge just above trigger
      top: openUpward ? 'auto' as const : triggerRect.bottom + 4,
      bottom: openUpward ? viewportHeight - triggerRect.top + 4 : 'auto' as const,
      left: triggerRect.left,
      width: triggerRect.width,
      openUpward,
      maxHeight: openUpward ? Math.min(spaceAbove, dropdownMaxHeight) : Math.min(spaceBelow, dropdownMaxHeight),
    }
  }, [])

  // Update position when dropdown opens or window resizes/scrolls
  useEffect(() => {
    if (isOpen) {
      const updatePosition = () => {
        setDropdownPosition(calculatePosition())
      }
      updatePosition()
      window.addEventListener('resize', updatePosition)
      window.addEventListener('scroll', updatePosition, true)
      return () => {
        window.removeEventListener('resize', updatePosition)
        window.removeEventListener('scroll', updatePosition, true)
      }
    }
  }, [isOpen, calculatePosition])

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node
      if (
        containerRef.current &&
        !containerRef.current.contains(target) &&
        dropdownRef.current &&
        !dropdownRef.current.contains(target)
      ) {
        setIsOpen(false)
        setSearchTerm('')
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Focus search input when dropdown opens and is rendered
  useEffect(() => {
    if (isOpen && dropdownPosition && inputRef.current) {
      inputRef.current.focus()
    }
  }, [isOpen, dropdownPosition])

  // Reset highlighted index when search term changes
  useEffect(() => {
    setHighlightedIndex(0)
  }, [searchTerm])

  // Scroll highlighted option into view
  useEffect(() => {
    if (isOpen && optionsRef.current) {
      const highlightedElement = optionsRef.current.children[highlightedIndex] as HTMLElement
      if (highlightedElement) {
        highlightedElement.scrollIntoView({ block: 'nearest' })
      }
    }
  }, [highlightedIndex, isOpen])

  // Handle keyboard navigation on trigger button
  const handleTriggerKeyDown = (e: React.KeyboardEvent) => {
    // Ignore if Cmd/Ctrl is held - let global shortcuts (like Cmd+Enter) pass through
    if (e.metaKey || e.ctrlKey) return

    if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
      e.preventDefault()
      setIsOpen(true)
    }
  }

  // Handle keyboard navigation in search input
  const handleKeyDown = (e: React.KeyboardEvent) => {
    switch (e.key) {
      case 'Escape':
        setIsOpen(false)
        setSearchTerm('')
        setHighlightedIndex(0)
        triggerRef.current?.focus()
        break
      case 'ArrowDown':
        e.preventDefault()
        setHighlightedIndex((prev) =>
          prev < filteredOptions.length - 1 ? prev + 1 : prev
        )
        break
      case 'ArrowUp':
        e.preventDefault()
        setHighlightedIndex((prev) => (prev > 0 ? prev - 1 : 0))
        break
      case 'Enter':
        e.preventDefault()
        if (filteredOptions.length > 0) {
          onChange(filteredOptions[highlightedIndex])
          setIsOpen(false)
          setSearchTerm('')
          setHighlightedIndex(0)
          triggerRef.current?.focus()
        }
        break
      case 'Tab':
        // Allow tab to close dropdown and move to next field
        setIsOpen(false)
        setSearchTerm('')
        setHighlightedIndex(0)
        break
    }
  }

  const handleSelect = (option: string) => {
    onChange(option)
    setIsOpen(false)
    setSearchTerm('')
    setHighlightedIndex(0)
    triggerRef.current?.focus()
  }

  const toggleDropdown = () => {
    const willOpen = !isOpen
    setIsOpen(willOpen)
    if (willOpen) {
      setSearchTerm('')
      setHighlightedIndex(0)
    }
  }

  return (
    <div className={`relative ${className}`} ref={containerRef}>
      {label && (
        <label className="block text-sm font-medium text-gray-700 mb-1">
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
      )}

      {/* Select-like trigger button */}
      <button
        ref={triggerRef}
        type="button"
        onClick={toggleDropdown}
        onKeyDown={handleTriggerKeyDown}
        className={`w-full px-3 py-2 border rounded-lg cursor-pointer transition-colors text-left flex items-center justify-between ${
          isOpen
            ? 'border-blue-500 ring-2 ring-blue-500 ring-opacity-20'
            : 'border-gray-300 hover:border-gray-400'
        }`}
      >
        <span className={`text-sm ${value ? 'text-gray-900' : 'text-gray-500'}`}>
          {value || placeholder}
        </span>
        <svg
          className={`w-4 h-4 text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Dropdown - rendered via portal to escape modal overflow */}
      {isOpen && dropdownPosition && typeof document !== 'undefined' && createPortal(
        <div
          ref={dropdownRef}
          style={{
            position: 'fixed',
            top: dropdownPosition.top === 'auto' ? undefined : dropdownPosition.top,
            bottom: dropdownPosition.bottom === 'auto' ? undefined : dropdownPosition.bottom,
            left: dropdownPosition.left,
            width: dropdownPosition.width,
            maxHeight: dropdownPosition.maxHeight,
            zIndex: 9999,
          }}
          className="bg-white border border-gray-300 rounded-lg shadow-xl overflow-hidden flex flex-col"
        >
          {/* Search input inside dropdown */}
          <div className="p-2 border-b border-gray-200 bg-gray-50 flex-shrink-0">
            <div className="relative">
              <svg
                className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
              <input
                ref={inputRef}
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Search..."
                className="w-full pl-8 pr-3 py-1.5 text-sm border border-gray-200 rounded-md bg-white focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>

          {/* Options list */}
          <div ref={optionsRef} className="overflow-y-auto flex-1">
            {filteredOptions.length === 0 ? (
              <div className="px-3 py-3 text-sm text-gray-500 text-center">
                No options found
              </div>
            ) : (
              filteredOptions.map((option, index) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => handleSelect(option)}
                  onMouseEnter={() => setHighlightedIndex(index)}
                  className={`w-full text-left px-3 py-2 text-sm transition-colors ${
                    index === highlightedIndex
                      ? 'bg-blue-100 text-blue-700'
                      : option === value
                        ? 'bg-blue-50 text-blue-700 font-medium'
                        : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  {option}
                </button>
              ))
            )}
          </div>
        </div>,
        document.body
      )}
    </div>
  )
}
