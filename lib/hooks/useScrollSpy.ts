'use client'

import { useState, useEffect, useRef, useCallback } from 'react'

interface Section {
  id: string
  label: string
}

interface UseScrollSpyOptions {
  offset?: number // Offset from top to consider a section "active"
  throttleMs?: number // Throttle scroll events
}

export function useScrollSpy(
  sections: Section[],
  options: UseScrollSpyOptions = {}
) {
  const { offset = 120, throttleMs = 100 } = options
  const [activeId, setActiveId] = useState<string>(sections[0]?.id || '')
  const throttleRef = useRef<NodeJS.Timeout | null>(null)

  const scrollToSection = useCallback((id: string) => {
    const element = document.getElementById(id)
    if (element) {
      const top = element.offsetTop - offset + 20
      window.scrollTo({ top, behavior: 'smooth' })
    }
  }, [offset])

  useEffect(() => {
    const handleScroll = () => {
      if (throttleRef.current) return

      throttleRef.current = setTimeout(() => {
        throttleRef.current = null

        const scrollPosition = window.scrollY + offset

        // Find the section that is currently in view
        let currentSection = sections[0]?.id || ''

        for (const section of sections) {
          const element = document.getElementById(section.id)
          if (element) {
            const { offsetTop, offsetHeight } = element
            if (scrollPosition >= offsetTop && scrollPosition < offsetTop + offsetHeight) {
              currentSection = section.id
              break
            }
            // If we've scrolled past this section, keep it as current until we hit the next one
            if (scrollPosition >= offsetTop) {
              currentSection = section.id
            }
          }
        }

        setActiveId(currentSection)
      }, throttleMs)
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    handleScroll() // Initial check

    return () => {
      window.removeEventListener('scroll', handleScroll)
      if (throttleRef.current) {
        clearTimeout(throttleRef.current)
      }
    }
  }, [sections, offset, throttleMs])

  return { activeId, scrollToSection }
}
