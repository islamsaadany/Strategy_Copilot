'use client'

import { useState, Suspense } from 'react'
import { signIn } from 'next-auth/react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { AlertTriangle, Mail, KeyRound } from 'lucide-react'

// Action types for error handling
type ErrorAction = 'resend_verification' | 'forgot_password' | 'report_issue' | 'none'

// Error info structure
interface ErrorInfo {
  code: string
  message: string
  action: ErrorAction
}

// Error code mapping with user-friendly messages and actions
const ERROR_CODES: Record<string, ErrorInfo> = {
  'Configuration': {
    code: 'AUTH_001',
    message: "We're having trouble signing you in right now. Please try again.",
    action: 'report_issue',
  },
  'CredentialsSignin': {
    code: 'AUTH_002',
    message: 'The email or password you entered is incorrect.',
    action: 'forgot_password',
  },
  'SessionRequired': {
    code: 'AUTH_003',
    message: 'Please sign in to continue.',
    action: 'none',
  },
  'missing_token': {
    code: 'AUTH_004',
    message: 'The verification link appears to be incomplete. Please check your email for the correct link, or request a new one.',
    action: 'resend_verification',
  },
  'invalid_token': {
    code: 'AUTH_005',
    message: 'This verification link is no longer valid. It may have already been used.',
    action: 'resend_verification',
  },
  'token_expired': {
    code: 'AUTH_006',
    message: 'This verification link has expired. Please request a new one.',
    action: 'resend_verification',
  },
  'user_not_found': {
    code: 'AUTH_007',
    message: "We couldn't find an account with this email address.",
    action: 'none',
  },
  'unknown': {
    code: 'AUTH_999',
    message: 'Something went wrong. Please try again.',
    action: 'report_issue',
  },
}

function LoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(false)
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isResendingVerification, setIsResendingVerification] = useState(false)
  const [resendSuccess, setResendSuccess] = useState(false)
  const [isReportingError, setIsReportingError] = useState(false)
  const [reportSent, setReportSent] = useState(false)

  const verified = searchParams.get('verified') === 'true'
  const errorParam = searchParams.get('error')

  const handleResendVerification = async () => {
    if (!email) {
      setError('Please enter your email address first')
      return
    }

    setIsResendingVerification(true)
    setResendSuccess(false)

    try {
      const response = await fetch('/api/auth/resend-verification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })

      const data = await response.json()

      if (response.ok) {
        setResendSuccess(true)
        setError('')
      } else {
        setError(data.error || 'Failed to resend verification email')
      }
    } catch {
      setError('Failed to resend verification email. Please try again.')
    } finally {
      setIsResendingVerification(false)
    }
  }

  const getErrorInfo = (errorCode: string | null): ErrorInfo | null => {
    if (!errorCode) return null

    // Handle custom error messages from auth.ts (they come through as the error string)
    if (errorCode.includes('verify your email')) {
      return {
        code: 'AUTH_010',
        message: 'Please verify your email before signing in.',
        action: 'resend_verification',
      }
    }
    if (errorCode.includes('pending approval')) {
      return {
        code: 'AUTH_011',
        message: 'Your account is awaiting approval. This usually takes 1 business day. You will receive an email once approved.',
        action: 'report_issue',
      }
    }
    if (errorCode.includes('suspended')) {
      return {
        code: 'AUTH_012',
        message: 'Your account has been suspended.',
        action: 'report_issue',
      }
    }
    if (errorCode.includes('deactivated')) {
      return {
        code: 'AUTH_013',
        message: 'Your account has been deactivated.',
        action: 'report_issue',
      }
    }

    // Handle detailed error messages for debugging
    if (errorCode.includes('An error occurred:')) {
      return {
        code: 'AUTH_998',
        message: errorCode,
        action: 'report_issue',
      }
    }

    // Handle standard NextAuth error codes
    if (ERROR_CODES[errorCode]) {
      return ERROR_CODES[errorCode]
    }

    // If it looks like a custom message, display it directly
    if (errorCode.length > 20 && !errorCode.includes('Error')) {
      return {
        code: 'AUTH_997',
        message: errorCode,
        action: 'report_issue',
      }
    }

    return ERROR_CODES['unknown']
  }

  const handleReportError = async (errorCode: string, errorMessage: string) => {
    if (reportSent) return

    setIsReportingError(true)

    try {
      const response = await fetch('/api/feedback/report-error', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          errorCode,
          errorMessage,
          userEmail: email || undefined,
          page: '/login',
          action: 'sign_in',
        }),
      })

      if (response.ok) {
        setReportSent(true)
      }
    } catch {
      // Silent fail - we don't want to show another error
      console.error('Failed to report error')
    } finally {
      setIsReportingError(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setReportSent(false)
    setIsLoading(true)

    // Track if we're redirecting to avoid resetting loading state
    let isRedirecting = false

    try {
      // First, check if 2FA is required (also validates credentials)
      console.log('[LOGIN] Checking 2FA...')
      const check2faResponse = await fetch('/api/auth/check-2fa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })

      const check2faData = await check2faResponse.json()
      console.log('[LOGIN] check-2fa response:', check2faResponse.status, check2faData)

      if (!check2faResponse.ok) {
        console.log('[LOGIN] check-2fa failed:', check2faData.error)
        setError(check2faData.error || 'Invalid credentials')
        setIsLoading(false)
        return
      }

      // If 2FA is required, redirect to OTP verification page
      if (check2faData.twoFactorRequired) {
        console.log('[LOGIN] 2FA required, redirecting to verify-otp...')
        isRedirecting = true
        const params = new URLSearchParams({
          email: email,
          masked: check2faData.maskedEmail,
          remember: rememberMe.toString(),
        })
        // Use window.location for more reliable navigation
        window.location.href = `/verify-otp?${params.toString()}`
        return
      }

      // No 2FA required (either disabled or trusted device), proceed with normal sign-in
      console.log('[LOGIN] Proceeding with signIn...')
      const result = await signIn('credentials', {
        email,
        password,
        rememberMe: rememberMe.toString(),
        redirect: false,
      })
      console.log('[LOGIN] signIn result:', result)

      if (result?.error) {
        console.log('[LOGIN] signIn error:', result.error)
        setError(result.error)
      } else {
        console.log('[LOGIN] signIn success, redirecting...')
        isRedirecting = true
        router.push('/')
        router.refresh()
      }
    } catch (err) {
      console.error('[LOGIN] Unexpected error:', err)
      setError('An unexpected error occurred: ' + (err instanceof Error ? err.message : String(err)))
    } finally {
      // Only reset loading if we're not redirecting
      if (!isRedirecting) {
        setIsLoading(false)
      }
    }
  }

  // Render action buttons based on error type
  const renderErrorActions = (errorInfo: ErrorInfo) => {
    switch (errorInfo.action) {
      case 'resend_verification':
        return (
          <div className="mt-3 pt-3 border-t border-red-200">
            <button
              type="button"
              onClick={handleResendVerification}
              disabled={isResendingVerification || !email}
              className="flex items-center gap-1.5 text-blue-600 hover:text-blue-700 font-medium disabled:opacity-50"
            >
              <Mail className="w-4 h-4" />
              {isResendingVerification ? 'Sending...' : 'Resend verification email'}
            </button>
            {!email && (
              <p className="text-xs text-slate-500 mt-1">Enter your email below first</p>
            )}
          </div>
        )

      case 'forgot_password':
        return (
          <div className="mt-3 pt-3 border-t border-red-200">
            <Link
              href="/forgot-password"
              className="flex items-center gap-1.5 text-blue-600 hover:text-blue-700 font-medium"
            >
              <KeyRound className="w-4 h-4" />
              Reset your password
            </Link>
          </div>
        )

      case 'report_issue':
        return (
          <div className="mt-3 pt-3 border-t border-red-200">
            {reportSent ? (
              <p className="text-green-600 flex items-center gap-1">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                Report sent. Our team has been notified.
              </p>
            ) : (
              <button
                type="button"
                onClick={() => handleReportError(errorInfo.code, errorInfo.message)}
                disabled={isReportingError}
                className="flex items-center gap-1.5 text-red-600 hover:text-red-700 font-medium disabled:opacity-50"
              >
                <AlertTriangle className="w-4 h-4" />
                {isReportingError ? 'Sending report...' : 'Report Issue to Platform Admin'}
              </button>
            )}
          </div>
        )

      default:
        return null
    }
  }

  // Render error box
  const renderError = (errorCode: string) => {
    const errorInfo = getErrorInfo(errorCode)
    if (!errorInfo) return null

    return (
      <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4 text-sm">
        <p>{errorInfo.message}</p>
        <p className="text-red-400 text-xs mt-1">[Error: {errorInfo.code}]</p>
        {renderErrorActions(errorInfo)}
      </div>
    )
  }

  return (
    <div
      style={{
        background: 'rgba(255, 255, 255, 0.82)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        border: '1px solid rgba(255,255,255,0.9)',
        borderRadius: '20px',
        padding: '40px 36px',
        boxShadow: '0 1px 3px rgba(0,0,0,0.04), 0 8px 24px rgba(0,0,0,0.06), 0 20px 48px rgba(0,0,0,0.04)',
        animation: 'fadeInUp 0.5s ease-out 0.1s both',
      }}
    >
      {/* Header */}
      <div className="text-center mb-8">
        <h2 className="text-2xl font-bold" style={{ color: '#0f172a' }}>Welcome Back</h2>
        <p className="text-sm mt-1.5" style={{ color: '#64748b' }}>Sign in to your account</p>
      </div>

      {verified && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg mb-4 text-sm">
          Email verified successfully! You can now sign in.
        </div>
      )}

      {resendSuccess && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg mb-4 text-sm">
          Verification email sent! Please check your inbox and spam folder.
        </div>
      )}

      {errorParam && renderError(errorParam)}
      {error && !errorParam && renderError(error)}

      <form onSubmit={handleSubmit}>
        {/* Email Input */}
        <div className="mb-5">
          <label
            htmlFor="email"
            className="block text-xs font-semibold mb-2"
            style={{ color: '#334155' }}
          >
            Email
          </label>
          <div className="relative">
            <svg
              className="absolute pointer-events-none"
              style={{ left: '14px', top: '50%', transform: 'translateY(-50%)', width: '18px', height: '18px', color: '#94a3b8' }}
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
              disabled={isLoading}
              className="w-full bg-white outline-none transition-all"
              style={{
                padding: '13px 14px 13px 44px',
                border: '1.5px solid #e2e8f0',
                borderRadius: '12px',
                fontSize: '14px',
                color: '#0f172a',
              }}
              onFocus={(e) => {
                e.target.style.borderColor = '#3b82f6'
                e.target.style.boxShadow = '0 0 0 3px rgba(59, 130, 246, 0.12)'
              }}
              onBlur={(e) => {
                e.target.style.borderColor = '#e2e8f0'
                e.target.style.boxShadow = 'none'
              }}
            />
          </div>
        </div>

        {/* Password Input */}
        <div className="mb-5">
          <label
            htmlFor="password"
            className="block text-xs font-semibold mb-2"
            style={{ color: '#334155' }}
          >
            Password
          </label>
          <div className="relative">
            <svg
              className="absolute pointer-events-none"
              style={{ left: '14px', top: '50%', transform: 'translateY(-50%)', width: '18px', height: '18px', color: '#94a3b8' }}
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
            <input
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
              disabled={isLoading}
              className="w-full bg-white outline-none transition-all"
              style={{
                padding: '13px 44px 13px 44px',
                border: '1.5px solid #e2e8f0',
                borderRadius: '12px',
                fontSize: '14px',
                color: '#0f172a',
              }}
              onFocus={(e) => {
                e.target.style.borderColor = '#3b82f6'
                e.target.style.boxShadow = '0 0 0 3px rgba(59, 130, 246, 0.12)'
              }}
              onBlur={(e) => {
                e.target.style.borderColor = '#e2e8f0'
                e.target.style.boxShadow = 'none'
              }}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute flex items-center transition-colors"
              style={{
                right: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                color: '#94a3b8',
                padding: '4px',
              }}
              tabIndex={-1}
            >
              {showPassword ? (
                <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                </svg>
              ) : (
                <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
              )}
            </button>
          </div>
        </div>

        {/* Remember Me & Forgot Password */}
        <div className="flex items-center justify-between mb-6">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="w-4 h-4 cursor-pointer"
              style={{ accentColor: '#3b82f6' }}
              disabled={isLoading}
            />
            <span className="text-xs" style={{ color: '#475569' }}>Remember me</span>
          </label>
          <Link
            href="/forgot-password"
            className="text-xs font-semibold"
            style={{ color: '#3b82f6' }}
          >
            Forgot password?
          </Link>
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={isLoading}
          className="w-full text-white font-semibold cursor-pointer transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          style={{
            padding: '14px',
            border: 'none',
            borderRadius: '12px',
            fontSize: '15px',
            background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
            boxShadow: '0 4px 12px rgba(37, 99, 235, 0.3)',
          }}
          onMouseEnter={(e) => {
            if (!isLoading) {
              e.currentTarget.style.transform = 'translateY(-1px)'
              e.currentTarget.style.boxShadow = '0 6px 20px rgba(37, 99, 235, 0.35)'
            }
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)'
            e.currentTarget.style.boxShadow = '0 4px 12px rgba(37, 99, 235, 0.3)'
          }}
        >
          {isLoading ? (
            <span className="flex items-center justify-center gap-2">
              <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              Signing in...
            </span>
          ) : (
            'Sign In'
          )}
        </button>
      </form>

      {/* Divider */}
      <div className="flex items-center gap-4 my-7">
        <div className="flex-1 h-px" style={{ background: '#e2e8f0' }} />
        <span className="text-xs font-medium uppercase" style={{ color: '#94a3b8', letterSpacing: '0.5px' }}>
          New here?
        </span>
        <div className="flex-1 h-px" style={{ background: '#e2e8f0' }} />
      </div>

      {/* Register Link */}
      <p className="text-center text-sm" style={{ color: '#64748b' }}>
        <Link href="/register" className="font-semibold" style={{ color: '#2563eb' }}>
          Create an account
        </Link>{' '}
        to get started
      </p>
    </div>
  )
}

function LoginFormFallback() {
  return (
    <div
      style={{
        background: 'rgba(255, 255, 255, 0.82)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        border: '1px solid rgba(255,255,255,0.9)',
        borderRadius: '20px',
        padding: '40px 36px',
        boxShadow: '0 1px 3px rgba(0,0,0,0.04), 0 8px 24px rgba(0,0,0,0.06), 0 20px 48px rgba(0,0,0,0.04)',
      }}
    >
      <div className="text-center mb-8">
        <h2 className="text-2xl font-bold" style={{ color: '#0f172a' }}>Welcome Back</h2>
        <p className="text-sm mt-1.5" style={{ color: '#64748b' }}>Sign in to your account</p>
      </div>
      <div className="animate-pulse space-y-5">
        <div className="h-12 bg-slate-200 rounded-xl"></div>
        <div className="h-12 bg-slate-200 rounded-xl"></div>
        <div className="h-12 bg-blue-200 rounded-xl"></div>
      </div>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense fallback={<LoginFormFallback />}>
      <LoginForm />
    </Suspense>
  )
}
