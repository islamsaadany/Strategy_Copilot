'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

interface SuperUserHeaderProps {
  userName: string
  userRole: string
}

const navItems = [
  { href: '/admin/platform', label: 'General Settings', exactMatch: true },
  { href: '/admin', label: 'Users', exactMatch: true },
  { href: '/knowledge/ai-instructions', label: 'AI Instructions' },
  { href: '/admin/features-log', label: 'Features Log' },
  { href: '/knowledge', label: 'Knowledge Hub', exactMatch: true },
]

export default function SuperUserHeader({ userName, userRole }: SuperUserHeaderProps) {
  const pathname = usePathname()

  const isActive = (href: string, exactMatch?: boolean) => {
    if (exactMatch) {
      return pathname === href || pathname === '/admin/users'
    }
    return pathname.startsWith(href)
  }

  return (
    <header className="sticky top-0 z-50 bg-slate-900 text-white shadow-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Left side: Logo + Branding + Navigation */}
          <div className="flex items-center gap-8">
            {/* F Logo with Branding */}
            <Link href="/" className="flex items-center gap-3 group" title="Back to Home">
              <div className="w-10 h-10 bg-[#0F2C69] rounded-lg flex items-center justify-center shadow-md group-hover:shadow-lg transition-all group-hover:scale-105 border border-slate-700">
                <svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M6 4h12v3.5H10v3h6v3.5h-6v6H6V4z"/>
                </svg>
              </div>
              <div className="hidden sm:block">
                <div className="text-sm font-bold tracking-wide text-white">FOREFRONT</div>
                <div className="text-[10px] text-slate-400 -mt-0.5">Strategy Copilot</div>
              </div>
            </Link>

            {/* Separator */}
            <div className="h-8 w-px bg-slate-700 hidden sm:block" />

            {/* Navigation */}
            <nav className="flex items-center gap-1">
              {navItems.map((item) => {
                const active = isActive(item.href, item.exactMatch)
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`relative px-4 py-2 text-sm font-medium transition-colors ${
                      active
                        ? 'text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {item.label}
                    {/* Active underline */}
                    {active && (
                      <span className="absolute bottom-0 left-4 right-4 h-0.5 bg-white rounded-full" />
                    )}
                  </Link>
                )
              })}
            </nav>
          </div>

          {/* Right side: User info */}
          <div className="flex items-center gap-3">
            <span className="text-sm text-slate-300 hidden sm:block">
              {userName}
            </span>
            <span className="bg-purple-500/20 text-purple-300 text-xs px-2.5 py-1 rounded-full font-medium border border-purple-500/30">
              {userRole}
            </span>
          </div>
        </div>
      </div>
    </header>
  )
}
