import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { auth } from '@/lib/auth/auth'

// Routes that don't require authentication
const publicRoutes = [
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/verify-email',
  '/verify-otp',  // 2FA OTP verification page
  '/pending-approval',
  '/invite',
  '/change-password',
]

// Routes that require authentication
const protectedRoutes = [
  '/',
  '/project',
  '/settings',
  '/profile',
]

// Routes that require admin role
const adminRoutes = [
  '/admin',
]

// Auth.js v5 cookie names (the actual cookie names used by next-auth 5.x / @auth/core)
// In production (HTTPS): __Secure- prefix
// In development (HTTP): no prefix
const SESSION_COOKIE_NAMES = [
  'authjs.session-token',
  '__Secure-authjs.session-token',
  // Legacy names for safety
  'next-auth.session-token',
  '__Secure-next-auth.session-token',
]

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Allow API routes to handle their own auth
  if (pathname.startsWith('/api/')) {
    return NextResponse.next()
  }

  // Allow static files
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/favicon') ||
    pathname.includes('.')
  ) {
    return NextResponse.next()
  }

  // Check if route is public
  const isPublicRoute = publicRoutes.some(route => pathname.startsWith(route))

  // Get session - wrap in try-catch to handle configuration errors gracefully
  let session = null
  try {
    session = await auth()
  } catch (error) {
    console.error('Auth error in middleware:', error)
    // If auth fails and we're on a public route, allow access
    if (isPublicRoute) {
      return NextResponse.next()
    }
    // For protected routes, redirect to login without error param to avoid loop
    return NextResponse.redirect(new URL('/login', request.url))
  }

  // If public route and user is authenticated, redirect based on status
  if (isPublicRoute && session?.user) {
    // IMPORTANT: Allow /login access when session cookie is being cleared
    // (e.g., after logout redirect). Check if the session cookie is actually
    // present in the request - if auth() returns a session from a cached/stale
    // state but the cookie is about to be cleared, allow access.
    if (pathname.startsWith('/login')) {
      // If the request has a message param (e.g., from password change), allow through
      const hasMessage = request.nextUrl.searchParams.has('message')
      const hasError = request.nextUrl.searchParams.has('error')
      if (hasMessage || hasError) {
        return NextResponse.next()
      }
    }

    // If user must change password, allow access to change-password page
    if (session.user.mustChangePassword && pathname !== '/change-password') {
      return NextResponse.redirect(new URL('/change-password', request.url))
    }

    // If user is registered or verified (pending approval), keep on pending-approval page
    if (session.user.status === 'REGISTERED' || session.user.status === 'VERIFIED') {
      if (pathname !== '/pending-approval') {
        return NextResponse.redirect(new URL('/pending-approval', request.url))
      }
      return NextResponse.next()
    }

    // If user is active and trying to access auth pages, redirect to home
    // But allow access to change-password if they need to change password
    if (session.user.status === 'ACTIVE' && !session.user.mustChangePassword) {
      return NextResponse.redirect(new URL('/', request.url))
    }
  }

  // If protected route and user is not authenticated
  if (!isPublicRoute && !session?.user) {
    const loginUrl = new URL('/login', request.url)
    loginUrl.searchParams.set('callbackUrl', pathname)
    return NextResponse.redirect(loginUrl)
  }

  // If authenticated user on protected routes
  if (session?.user) {
    // Check if suspended or deactivated
    if (session.user.status === 'SUSPENDED' || session.user.status === 'DEACTIVATED') {
      // Sign out and redirect to login
      const response = NextResponse.redirect(new URL('/login?error=account_disabled', request.url))
      // Clear ALL possible session cookie names (Auth.js v5 uses authjs.* prefix)
      for (const cookieName of SESSION_COOKIE_NAMES) {
        response.cookies.set(cookieName, '', {
          expires: new Date(0),
          maxAge: 0,
          path: '/',
        })
      }
      return response
    }

    // Check if user needs to change password
    if (session.user.mustChangePassword && pathname !== '/change-password') {
      return NextResponse.redirect(new URL('/change-password', request.url))
    }

    // Check admin routes
    if (adminRoutes.some(route => pathname.startsWith(route))) {
      if (session.user.role !== 'SUPER_USER') {
        return NextResponse.redirect(new URL('/', request.url))
      }
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     */
    '/((?!_next/static|_next/image|favicon.ico|public).*)',
  ],
}
