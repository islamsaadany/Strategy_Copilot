import { auth } from '@/lib/auth/auth'
import { isSuperUser, getRoleDisplayName } from '@/lib/auth/permissions'
import SuperUserHeader from '@/components/admin/SuperUserHeader'

export default async function KnowledgeLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await auth()

  // Check if user is a super user to show admin header
  const isSuper = session?.user && isSuperUser(session.user.role as any)

  if (isSuper) {
    const roleDisplay = getRoleDisplayName(session.user.role as any)
    const userName = session.user.name || session.user.email || 'User'

    return (
      <div className="min-h-screen bg-slate-50">
        <SuperUserHeader
          userName={userName}
          userRole={roleDisplay.toUpperCase()}
        />
        {children}
      </div>
    )
  }

  // For non-super users, just render children (they'll see the regular page with StickyLogo)
  return <>{children}</>
}
