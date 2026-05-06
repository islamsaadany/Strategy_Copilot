'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'

interface InvitationDetails {
  id: string
  email: string
  project: {
    id: string
    name: string
    description: string | null
  }
  sender: {
    name: string | null
    email: string
  }
  expiresAt: string
}

export default function InvitationPage() {
  const params = useParams()
  const router = useRouter()
  const token = params.token as string

  const [invitation, setInvitation] = useState<InvitationDetails | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const fetchInvitation = async () => {
      try {
        const response = await fetch(`/api/invitations/${token}`)
        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.error || 'Failed to load invitation')
        }

        setInvitation(data.invitation)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load invitation')
      } finally {
        setIsLoading(false)
      }
    }

    fetchInvitation()
  }, [token])

  if (isLoading) {
    return (
      <div className="bg-white rounded-xl shadow-lg p-8 text-center">
        <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg
            className="w-8 h-8 text-blue-600 animate-spin"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
            />
          </svg>
        </div>
        <p className="text-slate-600">Loading invitation...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-white rounded-xl shadow-lg p-8 text-center">
        <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </div>
        <h2 className="text-xl font-bold text-slate-900 mb-2">Invalid Invitation</h2>
        <p className="text-slate-600 mb-6">{error}</p>
        <Link
          href="/login"
          className="inline-block bg-blue-600 hover:bg-blue-700 text-white font-medium py-2.5 px-6 rounded-lg transition-colors"
        >
          Go to Login
        </Link>
      </div>
    )
  }

  if (!invitation) {
    return null
  }

  return (
    <div className="bg-white rounded-xl shadow-lg p-8">
      <div className="text-center mb-6">
        <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
            />
          </svg>
        </div>
        <h2 className="text-xl font-bold text-slate-900">Project Invitation</h2>
      </div>

      <div className="bg-slate-50 rounded-lg p-4 mb-6">
        <p className="text-sm text-slate-600 mb-2">
          <strong>{invitation.sender.name || invitation.sender.email}</strong> has invited you to collaborate on:
        </p>
        <p className="text-lg font-semibold text-slate-900">{invitation.project.name}</p>
        {invitation.project.description && (
          <p className="text-sm text-slate-500 mt-1">{invitation.project.description}</p>
        )}
      </div>

      <div className="bg-blue-50 rounded-lg p-4 mb-6">
        <p className="text-sm text-blue-700">
          This invitation was sent to <strong>{invitation.email}</strong>
        </p>
        <p className="text-xs text-blue-600 mt-1">
          Expires: {new Date(invitation.expiresAt).toLocaleDateString()}
        </p>
      </div>

      <div className="space-y-3">
        <Link
          href={`/register?invitation=${token}`}
          className="block w-full bg-blue-600 hover:bg-blue-700 text-white text-center font-medium py-2.5 px-4 rounded-lg transition-colors"
        >
          Create Account & Accept
        </Link>
        <Link
          href="/login"
          className="block w-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-center font-medium py-2.5 px-4 rounded-lg transition-colors"
        >
          Already have an account? Sign In
        </Link>
      </div>

      <p className="text-center text-xs text-slate-500 mt-4">
        After registering, your account will need admin approval before you can access the project.
      </p>
    </div>
  )
}
