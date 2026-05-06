import { Suspense } from 'react'
import { Header } from '@/components/layout/Header'
import { ProjectDashboard } from '@/components/projects/ProjectDashboard'

function ProjectDashboardLoading() {
  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
        <p className="mt-4 text-gray-600">Loading projects...</p>
      </div>
    </div>
  )
}

export default function Home() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <Suspense fallback={<ProjectDashboardLoading />}>
        <ProjectDashboard />
      </Suspense>
    </div>
  )
}
