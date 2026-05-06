import { auth } from '@/lib/auth/auth'
import { redirect } from 'next/navigation'
import { isSuperUser, getRoleDisplayName } from '@/lib/auth/permissions'
import SuperUserHeader from '@/components/admin/SuperUserHeader'

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await auth()

  // Redirect if not authenticated
  if (!session?.user) {
    redirect('/login')
  }

  // Redirect if not Super User (only Super User can access admin)
  if (!isSuperUser(session.user.role as any)) {
    redirect('/')
  }

  const roleDisplay = getRoleDisplayName(session.user.role as any)
  const userName = session.user.name || session.user.email || 'User'

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Super User Header */}
      <SuperUserHeader
        userName={userName}
        userRole={roleDisplay.toUpperCase()}
      />

      {/* Admin Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>
    </div>
  )
}
